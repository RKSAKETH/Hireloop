export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "") // drop accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

/** Readable and unique: slugified title plus a short random suffix. */
export function jobSlug(title: string): string {
  const suffix = crypto.randomUUID().slice(0, 6);
  return `${slugify(title) || "job"}-${suffix}`;
}
