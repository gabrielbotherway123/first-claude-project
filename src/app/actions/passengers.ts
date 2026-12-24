"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { SavedPassenger } from "@/lib/types";

export type SavePassengerInput = {
  id?: string; // present when editing an existing companion
  isSelf?: boolean; // true to upsert the user's own details
  title: string;
  givenName: string;
  familyName: string;
  bornOn: string;
  gender: string;
};

const TABLE_MISSING = "Saved travellers aren't set up on the server yet.";

type SavedRow = {
  id: string;
  isSelf: boolean;
  title: string;
  givenName: string;
  familyName: string;
  bornOn: string;
  gender: string;
};

function toPassenger(row: SavedRow): SavedPassenger {
  return {
    id: row.id,
    isSelf: row.isSelf,
    title: row.title,
    givenName: row.givenName,
    familyName: row.familyName,
    bornOn: row.bornOn,
    gender: row.gender,
  };
}

export async function savePassengerAction(
  input: SavePassengerInput
): Promise<{ ok: boolean; error?: string; passenger?: SavedPassenger }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Not signed in." };
  const userId = session.user.id;

  const data = {
    title: input.title.trim(),
    givenName: input.givenName.trim(),
    familyName: input.familyName.trim(),
    bornOn: input.bornOn,
    gender: input.gender.trim(),
  };
  if (!data.title || !data.givenName || !data.familyName || !data.bornOn || !data.gender) {
    return { ok: false, error: "Fill in every field." };
  }
  if (data.bornOn >= new Date().toISOString().slice(0, 10)) {
    return { ok: false, error: "Date of birth must be in the past." };
  }

  try {
    let row: SavedRow;
    if (input.isSelf) {
      // At most one "self" row per user — update it if it exists, else create it.
      const existing = await prisma.savedPassenger.findFirst({ where: { userId, isSelf: true } });
      row = existing
        ? await prisma.savedPassenger.update({ where: { id: existing.id }, data })
        : await prisma.savedPassenger.create({ data: { ...data, userId, isSelf: true } });
    } else if (input.id) {
      // Scope the update to this user so one person can't edit another's row.
      const res = await prisma.savedPassenger.updateMany({ where: { id: input.id, userId }, data });
      if (res.count === 0) return { ok: false, error: "Traveller not found." };
      row = { id: input.id, userId, isSelf: false, ...data } as SavedRow;
    } else {
      row = await prisma.savedPassenger.create({ data: { ...data, userId, isSelf: false } });
    }
    revalidatePath("/profile");
    return { ok: true, passenger: toPassenger(row) };
  } catch {
    return { ok: false, error: TABLE_MISSING };
  }
}

export async function deletePassengerAction(id: string): Promise<{ ok: boolean }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false };
  try {
    await prisma.savedPassenger.deleteMany({ where: { id, userId: session.user.id } });
    revalidatePath("/profile");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
