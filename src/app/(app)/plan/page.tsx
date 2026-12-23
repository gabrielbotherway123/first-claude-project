import { getCurrentProfile } from "@/lib/user";
import { TripPlanner } from "@/components/trip-planner";

export const metadata = { title: "Trip details · MoveExec" };

function first(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

// SCREEN 2 — the full details form, pre-seeded with the where/when captured on
// the welcome, in the same cinematic world. Then the existing flow continues.
export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const profile = await getCurrentProfile();

  const seed = {
    destination: first(sp.dest) || undefined,
    from: first(sp.from) || undefined,
    to: first(sp.to) || undefined,
  };

  return <TripPlanner profile={profile} seed={seed} />;
}
