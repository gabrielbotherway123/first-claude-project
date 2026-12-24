import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getCurrentProfile } from "@/lib/user";
import { getSavedPassengers } from "@/lib/passengers";
import { ProfileForm } from "@/components/profile-form";
import { TravellersSection } from "@/components/travellers-section";

export const metadata = { title: "Profile · MoveExec" };

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const [profile, passengers] = await Promise.all([
    getCurrentProfile(),
    getSavedPassengers(session.user.id),
  ]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
      <div>
        <h1 className="font-display text-[clamp(2rem,3vw,3rem)] leading-[1.02]">Profile</h1>
        <p className="text-[var(--text-muted)] mt-1.5">Set once, applied to every trip.</p>
      </div>
      <TravellersSection initial={passengers} fallbackName={profile.name} />
      <ProfileForm profile={profile} />
    </div>
  );
}
