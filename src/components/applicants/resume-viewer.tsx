"use client";

import { Eye, EyeOff, ExternalLink } from "lucide-react";
import { useState } from "react";
import { getResumeUrl } from "@/actions/review";
import { SubmitButton } from "@/components/shared/submit-button";
import { useServerAction } from "@/components/shared/use-server-action";
import { Button } from "@/components/ui/button";

export function ResumeViewer({
  applicationId,
  fileName,
}: {
  applicationId: string;
  fileName: string;
}) {
  // A signed link lasts 60 seconds, so one is requested each time the viewer opens.
  const [url, setUrl] = useState<string | null>(null);
  const { pending, run } = useServerAction();

  const load = () =>
    run(
      () => getResumeUrl(applicationId),
      (data) => setUrl(data.url),
    );

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-sm break-all">{fileName}</p>
      <div className="flex flex-wrap gap-2">
        {url ? (
          <Button variant="outline" size="sm" onClick={() => setUrl(null)}>
            <EyeOff /> Hide resume
          </Button>
        ) : (
          <SubmitButton type="button" size="sm" pending={pending} onClick={load}>
            {!pending && <Eye />} View resume
          </SubmitButton>
        )}
        <SubmitButton
          type="button"
          size="sm"
          variant="ghost"
          pending={pending}
          onClick={() => {
            // Open the tab during the click, otherwise pop-up blockers stop it.
            const tab = window.open("", "_blank");
            if (tab) tab.opener = null;
            run(
              () => getResumeUrl(applicationId),
              (data) => tab?.location.replace(data.url),
            );
          }}
        >
          {!pending && <ExternalLink />} Open in new tab
        </SubmitButton>
      </div>
      {url && (
        <iframe
          src={url}
          title={`Resume ${fileName}`}
          className="h-[70vh] w-full rounded-lg border"
        />
      )}
    </div>
  );
}
