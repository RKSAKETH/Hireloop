import "server-only";

import { cookies } from "next/headers";
import { BLIND_COOKIE } from "@/lib/blind";

export async function isBlindReview(): Promise<boolean> {
  return (await cookies()).get(BLIND_COOKIE)?.value === "1";
}
