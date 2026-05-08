// PLACEHOLDER — restyled when Stitch designs land
import Link from "next/link";

export const metadata = { title: "Check your email — LeadFinder" };

export default function CheckEmailPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-lg font-semibold">Check your email</h1>
      <p className="text-sm text-gray-600">
        We just sent you a magic link. Click it to finish signing in.
      </p>
      <p className="text-sm text-gray-600">
        Didn&rsquo;t get it? Check spam, or{" "}
        <Link href="/sign-in" className="underline">
          try again
        </Link>
        .
      </p>
    </div>
  );
}
