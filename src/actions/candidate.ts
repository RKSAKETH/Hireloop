"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/action";
import type { ActionResult } from "@/lib/action-result";
import { changeApplicationStatus } from "@/lib/application-status";
import { requireRoleForWrite } from "@/lib/auth";
import { assertCandidateOwnsApplication } from "@/lib/authz";

export async function withdrawApplication(applicationId: string): Promise<ActionResult> {
  return runAction("candidate.withdraw", async () => {
    const { user } = await requireRoleForWrite("CANDIDATE");
    await assertCandidateOwnsApplication(user.id, applicationId);
    await changeApplicationStatus({
      applicationId,
      actorId: user.id,
      actor: "CANDIDATE",
      to: "WITHDRAWN",
    });
    revalidatePath("/candidate", "layout");
    revalidatePath("/manager", "layout");
    return { ok: true, data: undefined, message: "Application withdrawn" };
  });
}
