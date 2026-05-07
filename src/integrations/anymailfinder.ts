/**
 * AnyMailFinder owner-email enrichment.
 * Single-purpose: given a domain (+ optional company name), return
 * { firstName, lastName, email, status }.
 */
import { getServerEnv } from "@/lib/env";
import { type Result, ok, err } from "@/lib/result";

const SEARCH_URL = "https://api.anymailfinder.com/v5.0/search/company.json";

export type AmfHit = {
  firstName: string | null;
  lastName: string | null;
  email: string;
  status: "verified" | "guess" | "failed";
};

export type AmfError =
  | { kind: "no_email"; message: string }
  | { kind: "http"; message: string };

interface AmfResponse {
  email?: string;
  first_name?: string;
  last_name?: string;
  email_status?: string; // 'verified' | 'unknown' | 'guess'
  validation?: { status?: string };
}

export async function findCompanyEmail(
  domain: string,
  companyName: string | undefined,
): Promise<Result<AmfHit, AmfError>> {
  const apiKey = getServerEnv().ANYMAILFINDER_API_KEY;

  let res: Response;
  try {
    res = await fetch(SEARCH_URL, {
      method: "POST",
      headers: {
        "X-Api-Key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ domain, company_name: companyName ?? "" }),
    });
  } catch (e) {
    return err({
      kind: "http",
      message: e instanceof Error ? e.message : "network error",
    });
  }

  if (!res.ok) {
    return err({ kind: "http", message: `status ${res.status}` });
  }

  const body = (await res.json().catch(() => null)) as AmfResponse | null;
  const email = body?.email;
  if (!email) return err({ kind: "no_email", message: "amf returned no email" });

  const rawStatus = body.email_status ?? body.validation?.status ?? "guess";
  const status: AmfHit["status"] =
    rawStatus === "verified" ? "verified" : rawStatus === "failed" ? "failed" : "guess";

  return ok({
    firstName: body.first_name ?? null,
    lastName: body.last_name ?? null,
    email,
    status,
  });
}
