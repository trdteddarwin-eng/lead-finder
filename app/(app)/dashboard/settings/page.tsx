// PLACEHOLDER — restyled when Stitch designs land
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getCurrentUser } from "@/lib/get-user";
import { signOut } from "@/app/_actions/auth";
import DeleteAccountButton from "./_components/delete-account-button";
import ProfileForm from "./_components/profile-form";

export const dynamic = "force-dynamic";

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
}

export default async function SettingsPage() {
  const { user } = await getCurrentUser();
  if (!user) return null;

  const sb = await createSupabaseServerClient();
  const { data: profile } = await sb
    .from("profiles")
    .select("id, email, full_name")
    .eq("id", user.id)
    .maybeSingle<ProfileRow>();

  return (
    <div className="max-w-2xl flex flex-col gap-8">
      <section>
        <h2 className="text-base font-semibold mb-3">Profile</h2>
        <ProfileForm defaultName={profile?.full_name ?? ""} />
      </section>

      <section>
        <h2 className="text-base font-semibold mb-3">Account</h2>
        <div className="text-sm">
          <div className="text-xs text-gray-500 uppercase tracking-wider">
            Email
          </div>
          <div>{profile?.email ?? user.email}</div>
        </div>
        <div className="mt-4">
          <DeleteAccountButton />
        </div>
      </section>

      <section>
        <h2 className="text-base font-semibold mb-3">Sessions</h2>
        <form action={signOut}>
          <button
            type="submit"
            className="text-sm border border-gray-300 rounded px-3 py-2 hover:bg-gray-50"
          >
            Sign out everywhere
          </button>
        </form>
      </section>
    </div>
  );
}
