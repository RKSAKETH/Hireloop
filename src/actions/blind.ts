"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRole } from "@/lib/auth";
import { BLIND_COOKIE } from "@/lib/blind";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Remembered in this browser only. */
export async function setBlindReview(on: unknown): Promise<ActionResult> {
  return runAction("review.blind", async () => {
    await requireRole("MANAGER");
    const enabled = z.boolean().parse(on);
    const store = await cookies();
    if (enabled) {
      store.set(BLIND_COOKIE, "1", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ONE_YEAR_SECONDS,
      });
    } else {
      store.delete(BLIND_COOKIE);
    }
    revalidatePath("/manager", "layout");
    return {
      ok: true,
      data: undefined,
      message: enabled ? "Blind review is on" : "Blind review is off",
    };
  });
}
