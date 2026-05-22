import { createClient } from "@/lib/supabase/server";
import { GoalsClient } from "./goals-client";

export default async function GoalsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: memberships } = await supabase
    .from("household_memberships")
    .select("household_id")
    .eq("user_id", user!.id)
    .limit(1);

  const householdId = memberships?.[0]?.household_id;
  if (!householdId) {
    return <p className="text-muted-foreground">Create a household first.</p>;
  }

  const { data: goals } = await supabase
    .from("goals")
    .select("*")
    .eq("household_id", householdId)
    .order("created_at", { ascending: false });

  return <GoalsClient householdId={householdId} goals={goals ?? []} />;
}
