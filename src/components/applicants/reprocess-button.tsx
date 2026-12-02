"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { notify } from "@/lib/notify";
import { z } from "zod";
import { SubmitButton } from "@/components/shared/submit-button";

const errorSchema = z.object({ error: z.string() });

export function ReprocessButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function reprocess() {
    setPending(true);
    try {
      const response = await fetch(`/api/applications/${applicationId}/process`, {
        method: "POST",
      });
      if (response.ok) {
        notify.success("Reprocessing started");
        router.refresh();
      } else {
        const body = errorSchema.safeParse(await response.json().catch(() => null));
        notify.error(body.success ? body.data.error : "Reprocessing could not start.");
      }
    } catch {
      notify.error("We could not reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <SubmitButton type="button" size="sm" variant="outline" pending={pending} onClick={reprocess}>
      {!pending && <RefreshCw />} Reprocess
    </SubmitButton>
  );
}
