export const MAX_RESUME_BYTES = 4 * 1024 * 1024; // Vercel's body limit is about 4.5 MB

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

/** Checks the file's content, not its name or the browser-reported type. */
export function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= PDF_MAGIC.length && PDF_MAGIC.every((byte, index) => bytes[index] === byte)
  );
}
