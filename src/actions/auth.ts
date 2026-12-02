"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WHO_COOKIE } from "@/lib/who";
import { createClient } from "@/lib/supabase/server";

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(WHO_COOKIE);
  // Drop every cached page, so nothing from this account can be shown afterwards.
  revalidatePath("/", "layout");
  redirect("/");
}
