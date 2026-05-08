// PLACEHOLDER — restyled when Stitch designs land
import Link from "next/link";

import MagicLinkForm from "../_components/magic-link-form";

export const metadata = { title: "Create account — LeadFinder" };

export default function SignUpPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">Create your account</h1>
      <p className="text-sm text-gray-600">
        Enter your email and we&rsquo;ll send a magic link. We never ask for a password.
      </p>
      <MagicLinkForm />
      <p className="text-sm text-gray-600">
        Already have one?{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
        .
      </p>
    </div>
  );
}
