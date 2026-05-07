/**
 * Enrich a single lead by fetching its company website,
 * chunking the text, embedding chunks, and writing
 * `lead_documents` rows to Supabase.
 *
 * Idempotent — if the lead's `last_enriched_at` is < TTL, skip.
 */
import { createHash } from "node:crypto";

import { fetchCompanyWebsite, type FetchedPage } from "@/lib/website-fetcher";
import { chunk } from "@/rag/chunker";
import { embedTexts } from "@/rag/embedder";
import { supabase } from "@/lib/supabase";
import { withRequestId } from "@/lib/logger";
import { LEAD_DOCUMENT_TTL_DAYS } from "@/lib/constants";
import { type Result, ok, err } from "@/lib/result";

export type EnrichError =
  | { kind: "lead_not_found"; message: string }
  | { kind: "no_domain"; message: string }
  | { kind: "fetch_failed"; message: string }
  | { kind: "embed_failed"; message: string }
  | { kind: "db_failed"; message: string };

export type EnrichSummary = {
  skipped: boolean;
  pagesFetched: number;
  chunksWritten: number;
};

function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}

interface LeadRow {
  id: string;
  domain: string | null;
  website: string | null;
  last_enriched_at: string | null;
}

export async function enrichLead(
  leadId: string,
  requestId: string,
  opts: { force?: boolean } = {},
): Promise<Result<EnrichSummary, EnrichError>> {
  const log = withRequestId(requestId);
  const sb = supabase();

  const { data: leadData, error: leadErr } = await sb
    .from("leads")
    .select("id, domain, website, last_enriched_at")
    .eq("id", leadId)
    .maybeSingle<LeadRow>();
  if (leadErr) return err({ kind: "db_failed", message: leadErr.message });
  if (!leadData) return err({ kind: "lead_not_found", message: leadId });

  if (!opts.force && leadData.last_enriched_at) {
    const lastMs = new Date(leadData.last_enriched_at).getTime();
    const ttlMs = LEAD_DOCUMENT_TTL_DAYS * 24 * 60 * 60 * 1000;
    if (Date.now() - lastMs < ttlMs) {
      log.info({ leadId }, "enrich: skip (within TTL)");
      return ok({ skipped: true, pagesFetched: 0, chunksWritten: 0 });
    }
  }

  const domain = leadData.domain ?? leadData.website;
  if (!domain) return err({ kind: "no_domain", message: "lead has no domain" });

  const pages: FetchedPage[] = await fetchCompanyWebsite(domain, requestId);
  if (pages.length === 0) {
    // Mark as enriched but with `failed` status so we don't retry every chat.
    await sb
      .from("leads")
      .update({
        enrichment_status: "failed",
        last_enriched_at: new Date().toISOString(),
      })
      .eq("id", leadId);
    return ok({ skipped: false, pagesFetched: 0, chunksWritten: 0 });
  }

  // Chunk + flatten
  type ChunkRow = {
    lead_id: string;
    source_type: FetchedPage["source_type"];
    source_url: string;
    title: string | null;
    content: string;
    content_hash: string;
  };
  const rows: ChunkRow[] = [];
  for (const page of pages) {
    const chunks = chunk(page.text);
    for (const c of chunks) {
      rows.push({
        lead_id: leadId,
        source_type: page.source_type,
        source_url: page.url,
        title: page.title,
        content: c.content,
        content_hash: sha256(c.content),
      });
    }
  }

  if (rows.length === 0) {
    return ok({ skipped: false, pagesFetched: pages.length, chunksWritten: 0 });
  }

  // Embed
  const embedRes = await embedTexts(rows.map((r) => r.content));
  if (embedRes.isErr()) {
    return err({ kind: "embed_failed", message: embedRes.error.message });
  }
  const embeddings = embedRes.value;

  // Delete prior docs for this lead, then insert fresh.
  const { error: delErr } = await sb.from("lead_documents").delete().eq("lead_id", leadId);
  if (delErr) return err({ kind: "db_failed", message: delErr.message });

  const inserts = rows.map((r, i) => ({
    ...r,
    embedding: embeddings[i] ?? null,
  }));

  const { error: insErr } = await sb.from("lead_documents").insert(inserts);
  if (insErr) return err({ kind: "db_failed", message: insErr.message });

  await sb
    .from("leads")
    .update({
      enrichment_status: "complete",
      last_enriched_at: new Date().toISOString(),
    })
    .eq("id", leadId);

  log.info({ leadId, pages: pages.length, chunks: rows.length }, "enrich: complete");
  return ok({ skipped: false, pagesFetched: pages.length, chunksWritten: rows.length });
}
