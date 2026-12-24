import "server-only";
import { prisma } from "@/lib/prisma";
import type { SavedPassenger } from "@/lib/types";

/**
 * Saved travellers for a user, self first. Resilient: if the SavedPassenger
 * table hasn't been created yet (migration not applied to the live DB), this
 * returns an empty list rather than throwing, so booking and profile still work.
 */
export async function getSavedPassengers(userId: string): Promise<SavedPassenger[]> {
  try {
    const rows = await prisma.savedPassenger.findMany({
      where: { userId },
      orderBy: [{ isSelf: "desc" }, { createdAt: "asc" }],
    });
    return rows.map((r) => ({
      id: r.id,
      isSelf: r.isSelf,
      title: r.title,
      givenName: r.givenName,
      familyName: r.familyName,
      bornOn: r.bornOn,
      gender: r.gender,
    }));
  } catch {
    return [];
  }
}
