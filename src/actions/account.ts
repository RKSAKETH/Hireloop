"use server";

import { z } from "zod";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { requireRoleForWrite } from "@/lib/auth";
import { logError } from "@/lib/log";
import { prisma } from "@/lib/prisma";
import { deleteCandidateResumes } from "@/lib/storage";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const confirmationSchema = z.literal("DELETE", { error: "Type DELETE to confirm" });

/**
 * Deletes a candidate's files, applications, conversations, messages, profile and
 * sign-in account. Files go first: if that fails nothing else is removed, so there
 * is never a resume left behind without a record pointing to it.
 */
export async function deleteCandidateAccount(confirmation: unknown): Promise<ActionResult> {
  return runAction("account.delete", async () => {
    const { user } = await requireRoleForWrite("CANDIDATE");
    confirmationSchema.parse(confirmation);

    const applications = await prisma.application.findMany({
      where: { candidateId: user.id },
      select: { resumePath: true },
    });
    await deleteCandidateResumes(
      user.id,
      applications.map((application) => application.resumePath),
    );

    // Cascades to applications, question sets, conversations and messages.
    await prisma.profile.delete({ where: { id: user.id } });

    const { error } = await supabaseAdmin().auth.admin.deleteUser(user.id);
    if (error) logError("account.delete.auth", error, { userId: user.id });

    const supabase = await createClient();
    await supabase.auth.signOut({ scope: "local" });

    return { ok: true, data: undefined, message: "Your account data was deleted" };
  });
}
