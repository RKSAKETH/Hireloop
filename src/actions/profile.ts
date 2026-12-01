"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRoleForWrite, requireUserForWrite } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { destinationFor } from "@/lib/roles";
import { safeNextPath } from "@/lib/safe-redirect";
import {
  candidateProfileSchema,
  managerProfileSchema,
  onboardingSchema,
} from "@/lib/validation/profile";

/** One-time onboarding. This is the only code path that ever writes `role`. */
export async function createProfile(
  input: unknown,
  next: unknown,
): Promise<ActionResult<{ redirectTo: string }>> {
  return runAction("profile.create", async () => {
    const user = await requireUserForWrite();
    const data = onboardingSchema.parse(input);

    try {
      // `create`, never `upsert`: an existing profile makes this fail on the primary key.
      await prisma.profile.create({
        data: { ...data, id: user.id, email: user.email, avatarUrl: user.avatarUrl },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new AppError("A profile already exists for this account.", 409);
      }
      throw error;
    }

    revalidatePath("/", "layout");
    return {
      ok: true,
      data: { redirectTo: destinationFor(data.role, safeNextPath(next)) },
      message: "Welcome to HireLoop",
    };
  });
}

export async function updateCandidateProfile(input: unknown): Promise<ActionResult> {
  return runAction("profile.updateCandidate", async () => {
    const { user } = await requireRoleForWrite("CANDIDATE");
    const data = candidateProfileSchema.parse(input);
    await prisma.profile.update({ where: { id: user.id }, data });
    revalidatePath("/candidate", "layout");
    return { ok: true, data: undefined, message: "Profile saved" };
  });
}

export async function updateManagerProfile(input: unknown): Promise<ActionResult> {
  return runAction("profile.updateManager", async () => {
    const { user } = await requireRoleForWrite("MANAGER");
    const data = managerProfileSchema.parse(input);
    await prisma.profile.update({ where: { id: user.id }, data });
    revalidatePath("/manager", "layout");
    return { ok: true, data: undefined, message: "Settings saved" };
  });
}
