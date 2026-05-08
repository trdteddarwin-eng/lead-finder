// PLACEHOLDER — restyled when Stitch designs land
import Link from "next/link";

import MagicLinkForm from "../_components/magic-link-form";

export const metadata = { title: "Sign in — LeadFinder" };

export default function SignInPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">Sign in</h1>
      <p className="text-sm text-gray-600">
        We&rsquo;ll email you a magic link. No password.
      </p>
      <MagicLinkForm />
      <p className="text-sm text-gray-600">
        New here?{" "}
        <Link href="/sign-up" className="underline">
          Create an account
        </Link>
        .
      </p>
    </div>
  );
}
