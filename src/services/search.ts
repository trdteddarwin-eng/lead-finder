/**
 * 3-tier cache flow:
 *
 *   Tier 1 (query cache hit):
 *     A search with the same normalized {industry, location} ran recently
 *     and returned >= SEARCH_TARGET_LEADS leads. Reuse the same lead set.
 *
 *   Tier 2 (corpus hit):
 *     We've never seen THIS query, but the `leads` table already contains
 *     enough fresh (last_scraped_at < TTL) leads matching this category +
 *     city. Stitch a result without scraping.
 *
 *   Tier 3 (cold scrape):
 *     Run Apify -> AnyMailFinder -> upsert leads -> assemble result.
 *     Most expensive path; only run when 1 + 2 miss.
 *
 * In all cases we record one row in `searches` and N rows in `search_leads`.
 */
import { scrapeGoogleMaps, type ApifyPlace } from "@/integrations/apify";
import { findCompanyEmail } from "@/integrations/anymailfinder";
import { supabase } from "@/lib/supabase";
import { withRequestId } from "@/lib/logger";
import {
  LEAD_TTL_DAYS,
  SEARCH_TARGET_LEADS,
  SEARCH_MAX_AMF_CALLS,
  COST_APIFY_PER_PLACE,
  COST_AMF_PER_CALL,
} from "@/lib/constants";
import {
  normalizeIndustry,
  normalizeLocation,
  normalizeDomain,
} from "@/lib/normalize";
import { type Result, ok, err } from "@/lib/result";
import type { LeadCard } from "@/lib/types";

export type SearchError =
  | { kind: "no_results"; message: string }
  | { kind: "upstream"; message: string; service: string }
  | { kind: "db"; message: string };

export interface SearchInput {
  email: string;
  ip: string | null;
  industry: string;
  location: string;
  requestId: string;
  /**
   * When the request comes from an authenticated session, the caller
   * passes the auth.users id so we can scope the row in `searches`.
   * Anonymous demo flow leaves this undefined and the column is null.
   */
  userId?: string | null;
}

export interface SearchOutput {
  searchId: string;
  leads: LeadCard[];
  cacheTier: 1 | 2 | 3;
  cachePartialCount: number;
  totalScraped: number;
  durationMs: number;
}

const TTL_MS = LEAD_TTL_DAYS * 24 * 60 * 60 * 1000;

interface DbLead {
  id: string;
  google_place_id: string;
  business_name: string;
  domain: string | null;
  city: string | null;
  state: string | null;
  formatted_address: string | null;
  primary_category: string | null;
  phone: string | null;
  website: string | null;
  google_rating: number | null;
  google_review_count: number | null;
  owner_name: string | null;
  owner_email: string | null;
  owner_email_status: "verified" | "guess" | "failed" | null;
  last_scraped_at: string | null;
}

function leadToCard(l: DbLead): LeadCard {
  return {
    id: l.id,
    business_name: l.business_name,
    domain: l.domain,
    city: l.city,
    state: l.state,
    phone: l.phone,
    website: l.website,
    google_rating: l.google_rating,
    google_review_count: l.google_review_count,
    owner_name: l.owner_name,
    owner_email: l.owner_email,
    owner_email_status: l.owner_email_status,
    primary_category: l.primary_category,
    formatted_address: l.formatted_address,
  };
}

function placeCity(place: ApifyPlace): string | null {
  if (place.city) return place.city;
  // Fallback: parse "City, ST 12345" out of address.
  const a = place.address;
  if (!a) return null;
  const parts = a.split(",").map((p) => p.trim());
  if (parts.length >= 2) return parts[parts.length - 2] ?? null;
  return null;
}

function placeState(place: ApifyPlace): string | null {
  if (place.state) return place.state;
  const a = place.address;
  if (!a) return null;
  // Look for a 2-letter state code near end of string.
  const m = a.match(/\b([A-Z]{2})\b\s*\d{5}?/);
  return m && m[1] ? m[1] : null;
}

export async function runSearch(
  input: SearchInput,
): Promise<Result<SearchOutput, SearchError>> {
  const log = withRequestId(input.requestId);
  const t0 = Date.now();

  const industryNorm = normalizeIndustry(input.industry);
  const locationNorm = normalizeLocation(input.location);
  const sb = supabase();

  // -------- Tier 1: query cache hit ---------------------------------------
  const cutoff = new Date(Date.now() - TTL_MS).toISOString();
  const { data: prior, error: priorErr } = await sb
    .from("searches")
    .select("id, created_at")
    .eq("industry_normalized", industryNorm)
    .eq("location_normalized", locationNorm)
    .gte("created_at", cutoff)
    .order("created_at", { ascending: false })
    .limit(1);

  if (!priorErr && prior && prior.length > 0) {
    const priorId = prior[0]?.id;
    if (priorId) {
      const { data: priorLeads } = await sb
        .from("search_leads")
        .select(
          "rank, leads!inner(id, google_place_id, business_name, domain, city, state, formatted_address, primary_category, phone, website, google_rating, google_review_count, owner_name, owner_email, owner_email_status, last_scraped_at)",
        )
        .eq("search_id", priorId)
        .order("rank", { ascending: true });

      if (Array.isArray(priorLeads) && priorLeads.length >= SEARCH_TARGET_LEADS) {
        const cards: LeadCard[] = [];
        for (const row of priorLeads as Array<{
          rank: number;
          leads: DbLead | DbLead[];
        }>) {
          const lead = Array.isArray(row.leads) ? row.leads[0] : row.leads;
          if (lead) cards.push(leadToCard(lead));
          if (cards.length >= SEARCH_TARGET_LEADS) break;
        }
        if (cards.length >= SEARCH_TARGET_LEADS) {
          const out = await persistSearch({
            input,
            leads: cards,
            cacheTier: 1,
            cachePartialCount: 0,
            totalScraped: 0,
            apifyCost: 0,
            amfCost: 0,
            durationMs: Date.now() - t0,
          });
          if (out.isErr()) return err(out.error);
          log.info({ tier: 1, leads: cards.length }, "search: tier-1 hit");
          return ok(out.value);
        }
      }
    }
  }

  // -------- Tier 2: corpus hit -------------------------------------------
  // Look in `leads` for fresh rows matching this category + city.
  // Approximate match: case-insensitive ILIKE on primary_category and city.
  const { data: corpusLeads } = await sb
    .from("leads")
    .select(
      "id, google_place_id, business_name, domain, city, state, formatted_address, primary_category, phone, website, google_rating, google_review_count, owner_name, owner_email, owner_email_status, last_scraped_at",
    )
    .ilike("primary_category", `%${industryNorm}%`)
    .ilike("formatted_address", `%${locationNorm.split(" ").join("%")}%`)
    .gte("last_scraped_at", cutoff)
    .not("owner_email", "is", null)
    .limit(SEARCH_TARGET_LEADS);

  if (Array.isArray(corpusLeads) && corpusLeads.length >= SEARCH_TARGET_LEADS) {
    const cards = (corpusLeads as DbLead[]).map(leadToCard);
    const out = await persistSearch({
      input,
      leads: cards,
      cacheTier: 2,
      cachePartialCount: 0,
      totalScraped: 0,
      apifyCost: 0,
      amfCost: 0,
      durationMs: Date.now() - t0,
    });
    if (out.isErr()) return err(out.error);
    log.info({ tier: 2, leads: cards.length }, "search: tier-2 hit");
    return ok(out.value);
  }

  // -------- Tier 3: cold scrape ------------------------------------------
  log.info("search: tier-3 cold scrape");
  const searchQuery = `${input.industry} in ${input.location}`;
  const apifyResult = await scrapeGoogleMaps(searchQuery, input.requestId);
  if (apifyResult.isErr()) {
    return err({
      kind: "upstream",
      service: "apify",
      message: apifyResult.error.message,
    });
  }
  const places = apifyResult.value;
  const totalScraped = places.length;
  if (totalScraped === 0) {
    return err({ kind: "no_results", message: "no businesses found" });
  }

  // Upsert one row per place.
  const upserts = places.map((p) => ({
    google_place_id: p.placeId,
    business_name: p.title,
    domain: p.website ? normalizeDomain(p.website) : null,
    city: placeCity(p),
    state: placeState(p),
    country: p.countryCode ?? "US",
    formatted_address: p.address ?? null,
    lat: p.location?.lat ?? null,
    lng: p.location?.lng ?? null,
    primary_category: p.categoryName ? p.categoryName.toLowerCase() : industryNorm,
    google_categories: p.categories ?? null,
    phone: p.phone ?? null,
    website: p.website ?? null,
    google_rating: p.totalScore ?? null,
    google_review_count: p.reviewsCount ?? null,
    last_scraped_at: new Date().toISOString(),
  }));

  const { data: upserted, error: upsertErr } = await sb
    .from("leads")
    .upsert(upserts, { onConflict: "google_place_id" })
    .select(
      "id, google_place_id, business_name, domain, city, state, formatted_address, primary_category, phone, website, google_rating, google_review_count, owner_name, owner_email, owner_email_status, last_scraped_at",
    );
  if (upsertErr || !upserted) {
    return err({ kind: "db", message: upsertErr?.message ?? "upsert failed" });
  }

  // Enrich with AnyMailFinder up to MAX_AMF_CALLS until we hit TARGET.
  const enriched: LeadCard[] = [];
  let amfCalls = 0;
  for (const lead of upserted as DbLead[]) {
    if (enriched.length >= SEARCH_TARGET_LEADS) break;
    if (amfCalls >= SEARCH_MAX_AMF_CALLS) break;
    if (!lead.domain) continue;
    if (lead.owner_email) {
      enriched.push(leadToCard(lead));
      continue;
    }

    amfCalls += 1;
    const amf = await findCompanyEmail(lead.domain, lead.business_name);
    if (amf.isErr()) {
      // Mark failed so we don't retry this same lead next time.
      await sb
        .from("leads")
        .update({
          enrichment_status: "failed",
          owner_email_status: "failed",
          last_enriched_at: new Date().toISOString(),
        })
        .eq("id", lead.id);
      continue;
    }
    const hit = amf.value;
    const ownerName = [hit.firstName, hit.lastName].filter(Boolean).join(" ") || null;
    const updated: Partial<DbLead> = {
      owner_email: hit.email,
      owner_name: ownerName,
      owner_email_status: hit.status,
    };
    await sb
      .from("leads")
      .update({
        ...updated,
        owner_email_verified_at: new Date().toISOString(),
        enrichment_status: "partial",
        last_enriched_at: new Date().toISOString(),
      })
      .eq("id", lead.id);
    enriched.push(leadToCard({ ...lead, ...updated } as DbLead));
  }

  if (enriched.length === 0) {
    return err({ kind: "no_results", message: "no enriched owner emails found" });
  }

  const apifyCost = totalScraped * COST_APIFY_PER_PLACE;
  const amfCost = amfCalls * COST_AMF_PER_CALL;
  const out = await persistSearch({
    input,
    leads: enriched,
    cacheTier: 3,
    cachePartialCount: 0,
    totalScraped,
    apifyCost,
    amfCost,
    durationMs: Date.now() - t0,
  });
  if (out.isErr()) return err(out.error);
  log.info({ tier: 3, leads: enriched.length, totalScraped }, "search: tier-3 complete");
  return ok(out.value);
}

interface PersistArgs {
  input: SearchInput;
  leads: LeadCard[];
  cacheTier: 1 | 2 | 3;
  cachePartialCount: number;
  totalScraped: number;
  apifyCost: number;
  amfCost: number;
  durationMs: number;
}

async function persistSearch(
  args: PersistArgs,
): Promise<Result<SearchOutput, SearchError>> {
  const sb = supabase();
  const { data: searchRow, error: insertErr } = await sb
    .from("searches")
    .insert({
      user_email: args.input.email,
      user_ip: args.input.ip,
      // Tie to authenticated user when present; null for anonymous demo flow.
      user_id: args.input.userId ?? null,
      industry: args.input.industry,
      location: args.input.location,
      industry_normalized: normalizeIndustry(args.input.industry),
      location_normalized: normalizeLocation(args.input.location),
      leads_found: args.leads.length,
      cache_tier: args.cacheTier,
      cache_partial_count: args.cachePartialCount,
      apify_cost_usd: args.apifyCost,
      amf_cost_usd: args.amfCost,
      duration_ms: args.durationMs,
    })
    .select("id")
    .single<{ id: string }>();

  if (insertErr || !searchRow) {
    return err({ kind: "db", message: insertErr?.message ?? "insert failed" });
  }

  // Junction rows
  const junctionRows = args.leads.map((l, i) => ({
    search_id: searchRow.id,
    lead_id: l.id,
    rank: i + 1,
  }));
  if (junctionRows.length > 0) {
    const { error: jErr } = await sb.from("search_leads").insert(junctionRows);
    if (jErr) return err({ kind: "db", message: jErr.message });
  }

  return ok({
    searchId: searchRow.id,
    leads: args.leads,
    cacheTier: args.cacheTier,
    cachePartialCount: args.cachePartialCount,
    totalScraped: args.totalScraped,
    durationMs: args.durationMs,
  });
}
