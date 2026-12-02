"use client";

import { CheckCircle2, FileText, UploadCloud, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { notify } from "@/lib/notify";
import { z } from "zod";
import { markDataChanged } from "@/components/realtime/data-changes";
import { Field } from "@/components/shared/field";
import { SubmitButton } from "@/components/shared/submit-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_RESUME_BYTES } from "@/lib/pdf";
import { cn } from "@/lib/utils";
import { COVER_NOTE_MAX } from "@/lib/validation/application";

const responseSchema = z.object({
  applicationId: z.string().optional(),
  error: z.string().optional(),
});

// Quick feedback only. The server repeats these checks and also reads the file itself.
function clientProblem(file: File): string | null {
  if (file.type !== "application/pdf") return "Choose a PDF file.";
  if (file.size > MAX_RESUME_BYTES) return "The resume must be 4 MB or smaller.";
  return null;
}

export function ApplyForm({ jobId }: { jobId: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [applicationId, setApplicationId] = useState<string | null>(null);

  function choose(candidate: File | undefined) {
    if (!candidate) return;
    const problem = clientProblem(candidate);
    setFileError(problem);
    setFile(problem ? null : candidate);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setFileError("Attach your resume as a PDF.");
      return;
    }
    const body = new FormData(event.currentTarget);
    body.set("resume", file);
    body.set("jobId", jobId);
    setPending(true);

    try {
      const response = await fetch("/api/applications", { method: "POST", body });
      // A platform error page is not JSON, so fall back to an empty object.
      const result = responseSchema.safeParse(await response.json().catch(() => ({})));
      const data = result.success ? result.data : {};
      if (response.ok && data.applicationId) {
        setApplicationId(data.applicationId);
        // Sent without a server action, so cached pages have to be told.
        markDataChanged();
        notify.success("Application sent");
      } else {
        notify.error(data.error ?? "Your application could not be sent. Please try again.");
      }
    } catch {
      notify.error("We could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  if (applicationId) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-4 text-center">
        <CheckCircle2 className="text-primary size-10" aria-hidden />
        <p className="font-semibold">Your application was sent</p>
        <p className="text-muted-foreground text-sm">
          You can follow its status and read messages from the recruiter.
        </p>
        <Button asChild>
          <Link href={`/candidate/applications/${applicationId}`}>View application</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-1.5">
        {/* The label is the drop zone, so clicking or pressing it opens the file picker. */}
        <label
          htmlFor="resume"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            choose(event.dataTransfer.files[0]);
          }}
          className={cn(
            "hover:border-primary/60 has-focus-visible:ring-ring/50 flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors has-focus-visible:ring-3",
            dragging && "border-primary bg-accent",
            fileError && "border-destructive",
          )}
        >
          {file ? (
            <FileText className="text-primary size-8" aria-hidden />
          ) : (
            <UploadCloud className="text-muted-foreground size-8" aria-hidden />
          )}
          <span className="font-medium break-all">
            {file ? file.name : "Drop your resume here or click to browse"}
          </span>
          <span className="text-muted-foreground text-xs">PDF only, up to 4 MB</span>
          <input
            id="resume"
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => {
              choose(event.target.files?.[0]);
              event.target.value = ""; // allow picking the same file again
            }}
          />
        </label>
        {file && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setFile(null)}>
            <X /> Remove file
          </Button>
        )}
        {fileError && (
          <p role="alert" className="text-destructive text-xs">
            {fileError}
          </p>
        )}
      </div>

      <Field id="coverNote" label="Cover note" optional>
        <Textarea id="coverNote" name="coverNote" rows={4} maxLength={COVER_NOTE_MAX} />
      </Field>

      <SubmitButton pending={pending} size="lg" className="w-full">
        {pending ? "Sending..." : "Send application"}
      </SubmitButton>
    </form>
  );
}
