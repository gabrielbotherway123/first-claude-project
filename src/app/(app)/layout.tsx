import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/user";
import { AppNav } from "@/components/app-nav";
import { TERMS_VERSION } from "@/lib/legal";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();

  // First-time / updated-terms gate: nobody uses the app until they have agreed
  // to the current Terms of Service and Privacy Policy.
  if (profile.acceptedTermsVersion !== TERMS_VERSION) {
    redirect("/accept-terms");
  }

  return (
    <div className="min-h-screen">
      <AppNav name={profile.name} email={profile.email} image={profile.image} />
      {children}
    </div>
  );
}
