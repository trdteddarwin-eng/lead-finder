/**
 * Magic numbers, strings, and tuning knobs live here.
 * Code MUST import from this file rather than inline literals.
 */

// -- Cache TTLs ----------------------------------------------------------
export const LEAD_TTL_DAYS = 90;
export const LEAD_DOCUMENT_TTL_DAYS = 30;

// -- Rate limits ---------------------------------------------------------
export const RATE_LIMIT_PER_EMAIL_PER_DAY = 1;
export const RATE_LIMIT_PER_IP_PER_DAY = 3;

// -- Search behavior -----------------------------------------------------
export const SEARCH_TARGET_LEADS = 3;
export const SEARCH_MAX_PLACES_PER_SCRAPE = 10;
export const SEARCH_MAX_AMF_CALLS = 8;
export const APIFY_POLL_INTERVAL_MS = 3000;
export const APIFY_TIMEOUT_MS = 40000;

// -- Embeddings / RAG ----------------------------------------------------
export const EMBEDDING_MODEL = "text-embedding-3-small";
export const EMBEDDING_DIMENSIONS = 1536;
export const EMBEDDING_BATCH_SIZE = 100;
export const RAG_CHUNK_TOKEN_TARGET = 500;
export const RAG_CHUNK_TOKEN_OVERLAP = 50;
export const RAG_TOP_K = 5;
export const RAG_MIN_DOCS_BEFORE_FETCH = 3;

// -- Website fetcher -----------------------------------------------------
export const WEBSITE_FETCH_PATHS = ["/", "/about", "/team", "/services", "/blog"] as const;
export const WEBSITE_FETCH_TIMEOUT_MS = 8000;
export const WEBSITE_FETCH_MAX_BYTES = 2_000_000; // 2MB
export const WEBSITE_USER_AGENT =
  "LeadFinderBot/1.0 (+https://github.com/trdteddarwin-eng/lead-finder)";

// -- LLM models ----------------------------------------------------------
export const ANTHROPIC_MODEL = "claude-sonnet-4-5-20250929";
export const ANTHROPIC_MAX_TOKENS = 1024;

// -- Cost estimates (USD) - rough; used for spend reporting only ---------
export const COST_APIFY_PER_PLACE = 0.007; // $7 / 1k places (approx)
export const COST_AMF_PER_CALL = 0.05;
export const COST_ANTHROPIC_PER_1M_INPUT = 3.0;
export const COST_ANTHROPIC_PER_1M_OUTPUT = 15.0;
export const COST_OPENAI_EMBED_PER_1M = 0.02;
