// Remembers when this browser tab last learned that data had changed, so a page shown
// from the cache is only fetched again when there is a reason to.

let lastChangeAt = 0;

export function markDataChanged(): void {
  lastChangeAt = Date.now();
}

export function dataChangedSince(time: number): boolean {
  return lastChangeAt >= time;
}
