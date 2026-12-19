import { supabase } from "@/lib/supabase";

/** Id of the signed-in user, or null when there is no session. */
export async function getCurrentUserId(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user.id ?? null;
}
