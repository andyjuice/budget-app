import { createClient } from "@/lib/supabase/server";
import { HouseholdClient } from "./household-client";

/**
 * Household setup: create household, invite members (copy link).
 */
export default async function HouseholdPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: memberships } = await supabase
    .from("household_memberships")
    .select(
      "household_id, role, households(id, name, preservation_mode, runway_liquid_savings_cents)",
    )
    .eq("user_id", user!.id);

  const first = memberships?.[0];
  const h = first?.households as
    | {
        id: string;
        name: string;
        preservation_mode: boolean;
        runway_liquid_savings_cents: number | null;
      }
    | null
    | undefined;

  const { data: invites } = h
    ? await supabase
        .from("household_invites")
        .select("id, email, role, expires_at, accepted_at")
        .eq("household_id", h.id)
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <HouseholdClient
      household={h ?? null}
      role={first?.role ?? null}
      invites={invites ?? []}
    />
  );
}
