// PLACEHOLDER — restyled when Stitch designs land
import { publicEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function BillingPage() {
  return (
    <div className="max-w-2xl">
      <h2 className="text-base font-semibold mb-3">Billing</h2>
      <div className="border border-gray-200 rounded p-4 flex flex-col gap-3">
        <div>
          <div className="text-xs text-gray-500 uppercase tracking-wider">
            Current plan
          </div>
          <div className="text-sm font-medium">Free</div>
        </div>
        <a
          href={publicEnv.STRIPE_PAYMENT_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="self-start bg-gray-900 text-white text-sm rounded px-3 py-2"
        >
          Upgrade
        </a>
        <p className="text-xs text-gray-500">
          Real Stripe billing (subscriptions, customer portal, webhooks) is
          v2 — for now this links out to a Payment Link.
        </p>
      </div>
    </div>
  );
}
