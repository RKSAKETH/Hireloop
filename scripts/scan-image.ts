// Draws text into a grayscale bitmap with a 5x7 font and adds noise, producing a
// "scanned" page that contains no selectable text.

// Each glyph is seven rows of five bits, written in hexadecimal.
const GLYPHS: Record<string, string> = {
  A: "0E11111F111111",
  B: "1E11111E11111E",
  C: "0E11101010110E",
  D: "1C12111111121C",
  E: "1F10101E10101F",
  F: "1F10101E101010",
  G: "0E11101711110F",
  H: "1111111F111111",
  I: "0E04040404040E",
  J: "0702020202120C",
  K: "11121418141211",
  L: "1010101010101F",
  M: "111B1515111111",
  N: "11111915131111",
  O: "0E11111111110E",
  P: "1E11111E101010",
  Q: "0E11111115120D",
  R: "1E11111E141211",
  S: "0F10100E01011E",
  T: "1F040404040404",
  U: "1111111111110E",
  V: "11111111110A04",
  W: "1111111515150A",
  X: "11110A040A1111",
  Y: "1111110A040404",
  Z: "1F01020408101F",
  "0": "0E11131519110E",
  "1": "040C040404040E",
  "2": "0E11010204081F",
  "3": "1F02040201110E",
  "4": "02060A121F0202",
  "5": "1F101E0101110E",
  "6": "0608101E11110E",
  "7": "1F010204080808",
  "8": "0E11110E11110E",
  "9": "0E11110F01020C",
  ".": "00000000000C0C",
  ",": "000000000C0408",
  "-": "0000001F000000",
  ":": "000C0C000C0C00",
  "/": "00010204081000",
  "(": "02040808080402",
  ")": "08040202020408",
  "+": "0004041F040400",
  "#": "0A0A1F0A1F0A0A",
  "@": "0E11010D15150E",
  "&": "0C12140815120D",
  "'": "0C040800000000",
};

export const SCAN_WIDTH = 1240; // A4 at roughly 150 dpi
export const SCAN_HEIGHT = 1754;

const SCALE = 3;
const ADVANCE = 6 * SCALE;
const LINE_HEIGHT = 12 * SCALE;
const MARGIN = 90;

/** A small deterministic random generator, so the output is the same on every run. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

export function renderScan(lines: string[]): Uint8Array {
  const random = seeded(42);
  const pixels = new Uint8Array(SCAN_WIDTH * SCAN_HEIGHT);
  for (let index = 0; index < pixels.length; index++) {
    pixels[index] = 232 + Math.floor(random() * 20); // off-white paper with grain
  }

  lines.forEach((line, row) => {
    // The whole page is very slightly rotated, like a real scan.
    const baseY = MARGIN + row * LINE_HEIGHT;
    [...line.toUpperCase()].forEach((char, column) => {
      const glyph = GLYPHS[char];
      if (!glyph) return;
      const x = MARGIN + column * ADVANCE;
      const y = baseY + Math.round(x * 0.004);
      for (let gy = 0; gy < 7; gy++) {
        const bits = parseInt(glyph.slice(gy * 2, gy * 2 + 2), 16);
        for (let gx = 0; gx < 5; gx++) {
          if (!(bits & (1 << (4 - gx)))) continue;
          for (let sy = 0; sy < SCALE; sy++) {
            for (let sx = 0; sx < SCALE; sx++) {
              const offset = (y + gy * SCALE + sy) * SCAN_WIDTH + x + gx * SCALE + sx;
              if (offset < pixels.length) pixels[offset] = 25 + Math.floor(random() * 50);
            }
          }
        }
      }
    });
  });

  return pixels;
}
