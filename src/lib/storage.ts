import "server-only";

import { AppError } from "@/lib/errors";
import { logError } from "@/lib/log";
import { hasPdfMagicBytes, MAX_RESUME_BYTES } from "@/lib/pdf";
import { supabaseAdmin } from "@/lib/supabase/admin";

export { hasPdfMagicBytes, MAX_RESUME_BYTES };

export const RESUME_BUCKET = "resumes";
export const SIGNED_URL_SECONDS = 60;

/** Server-generated path. The user's filename is never part of it. */
export function resumeStoragePath(candidateId: string, applicationId: string): string {
  return `${candidateId}/${applicationId}.pdf`;
}

/** Rejects anything that is not a PDF of at most 4 MB. */
export function assertValidResume(file: { type: string; size: number }, bytes: Uint8Array): void {
  if (file.size > MAX_RESUME_BYTES || bytes.length > MAX_RESUME_BYTES) {
    throw new AppError("The resume must be 4 MB or smaller.", 413);
  }
  if (file.type !== "application/pdf" || !hasPdfMagicBytes(bytes)) {
    throw new AppError("Only PDF files are accepted.", 415);
  }
}

// The functions below use the service-role key. Callers must authorize first.

export async function uploadResume(path: string, bytes: Uint8Array): Promise<void> {
  const { error } = await supabaseAdmin()
    .storage.from(RESUME_BUCKET)
    .upload(path, bytes, { contentType: "application/pdf", upsert: false });
  if (error) {
    logError("storage.upload", error);
    throw new AppError("We could not store your resume. Please try again.", 502);
  }
}

export async function downloadResume(path: string): Promise<Uint8Array> {
  const { data, error } = await supabaseAdmin().storage.from(RESUME_BUCKET).download(path);
  if (error || !data) {
    logError("storage.download", error);
    throw new AppError("The stored resume could not be read.", 502);
  }
  return new Uint8Array(await data.arrayBuffer());
}

export async function createResumeSignedUrl(path: string): Promise<string> {
  const { data, error } = await supabaseAdmin()
    .storage.from(RESUME_BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error || !data) {
    logError("storage.sign", error);
    throw new AppError("The resume is not available right now.", 502);
  }
  return data.signedUrl;
}

export async function deleteCandidateResumes(candidateId: string, paths: string[]): Promise<void> {
  const bucket = supabaseAdmin().storage.from(RESUME_BUCKET);
  // Listing the folder also catches files whose database row no longer exists.
  const { data: listed, error: listError } = await bucket.list(candidateId, { limit: 1000 });
  if (listError) {
    logError("storage.list", listError);
    throw new AppError("We could not delete your files. Please try again.", 502);
  }
  const all = new Set([...paths, ...listed.map((file) => `${candidateId}/${file.name}`)]);
  if (all.size === 0) return;

  const { error } = await bucket.remove([...all]);
  if (error) {
    logError("storage.remove", error);
    throw new AppError("We could not delete your files. Please try again.", 502);
  }
}
