"use server";

/**
 * Server actions: household bootstrap, invites (Resend optional — copy link always works).
 */
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { randomBytes } from "crypto";

export async function createHousehold(name: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: h, error: he } = await supabase
    .from("households")
    .insert({ name })
    .select("id")
    .single();
  if (he) throw he;

  const { error: me } = await supabase.from("household_memberships").insert({
    household_id: h.id,
    user_id: user.id,
    role: "owner",
  });
  if (me) throw me;

  revalidatePath("/dashboard");
  return h.id as string;
}

export async function createInvite(householdId: string, email: string, role: "partner" | "viewer") {
  const supabase = await createClient();
  const token = randomBytes(24).toString("hex");
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("household_invites")
    .insert({
      household_id: householdId,
      email: email.trim().toLowerCase(),
      token,
      role,
      expires_at: expires.toISOString(),
      invited_by: userData.user.id,
    })
    .select("id, token")
    .single();
  if (error) throw error;

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const link = `${origin}/invite/${token}`;

  revalidatePath("/household");
  return { inviteId: data.id as string, link };
}

export async function acceptInvite(token: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_household_invite", {
    p_token: token,
  });
  if (error) throw error;
  revalidatePath("/dashboard");
  return data as string;
}

export async function setPreservationMode(
  householdId: string,
  enabled: boolean,
  runwayLiquidSavingsCents: number | null,
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("households")
    .update({
      preservation_mode: enabled,
      runway_liquid_savings_cents: runwayLiquidSavingsCents,
      runway_as_of: enabled ? new Date().toISOString().slice(0, 10) : null,
      preservation_started_at: enabled ? new Date().toISOString() : null,
    })
    .eq("id", householdId);
  if (error) throw error;
  revalidatePath("/dashboard");
}
