import { getCurrentProfile } from "@/lib/user";
import { LandingHero } from "@/components/landing-hero";

export default async function HomePage() {
  const profile = await getCurrentProfile();
  return <LandingHero profile={profile} />;
}
