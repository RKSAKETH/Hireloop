"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { SCOPE_COOKIE } from "@/lib/scope";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Focuses Overview, Messages and Insights on one job, or on all of them (`null`). */
export async function setJobScope(jobId: unknown): Promise<ActionResult> {
  return runAction("scope.set", async () => {
    const { user } = await requireRole("MANAGER");
    const id = z.uuid().nullable().parse(jobId);
    const store = await cookies();

    if (id === null) {
      store.delete(SCOPE_COOKIE);
    } else {
      const owned = await prisma.job.findFirst({
        where: { id, managerId: user.id },
        select: { id: true },
      });
      if (!owned) throw new AppError("That job was not found.", 404);
      store.set(SCOPE_COOKIE, id, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONE_YEAR_SECONDS,
      });
    }
    revalidatePath("/manager", "layout");
    return { ok: true, data: undefined };
  });
}
