"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { TERMS_VERSION } from "@/lib/legal";

/**
 * Records that the signed-in user has agreed to the current Terms of Service and
 * Privacy Policy, then sends them into the app. Invoked from the acceptance gate.
 */
export async function acceptTermsAction(): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  await prisma.user.update({
    where: { id: session.user.id },
    data: { termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION },
  });

  revalidatePath("/", "layout");
  redirect("/");
}
