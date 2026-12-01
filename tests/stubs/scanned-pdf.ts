import { imagePdf } from "../../scripts/pdf-writer";
import { renderScan, SCAN_HEIGHT, SCAN_WIDTH } from "../../scripts/scan-image";

/** An image-only PDF, like a scanned resume: it has no selectable text. */
export function generateScannedResumeFixture(): Uint8Array {
  const pixels = renderScan(["JORDAN EXAMPLE", "SKILLS: PYTHON, SQL"]);
  return new Uint8Array(imagePdf(pixels, SCAN_WIDTH, SCAN_HEIGHT));
}
