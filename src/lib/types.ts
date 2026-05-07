/**
 * Shared TypeScript types across server + client.
 * UI types are intentionally a subset of DB rows (minimal exposed surface).
 */

export interface LeadCard {
  id: string;
  business_name: string;
  domain: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  website: string | null;
  google_rating: number | null;
  google_review_count: number | null;
  owner_name: string | null;
  owner_email: string | null;
  owner_email_status: "verified" | "guess" | "failed" | null;
  primary_category: string | null;
  formatted_address: string | null;
}

export interface SearchResultPayload {
  search_id: string;
  leads: LeadCard[];
  cache_tier: 1 | 2 | 3;
  cache_partial_count: number;
  total_scraped: number;
  duration_ms: number;
}

export interface ChatCitation {
  document_id: string;
  source_type: string;
  source_url: string;
  snippet: string;
  score: number;
}

export interface ChatMessageView {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: ChatCitation[] | undefined;
  created_at: string;
}
