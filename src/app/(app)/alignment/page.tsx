import { createClient } from "@/lib/supabase/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Alignment: planned vs self-reported actuals (per category when present).
 */
export default async function AlignmentPage() {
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

  const { data: actuals } = await supabase
    .from("actuals")
    .select("amount_cents, period_month, category_id")
    .eq("household_id", householdId)
    .order("period_month", { ascending: false })
    .limit(20);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Alignment</h1>
        <p className="text-sm text-muted-foreground">
          Enter actuals after your review; variance vs plan is self-reported (no bank sync).
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Recent actuals</CardTitle>
          <CardDescription>Stored per category and month when you add them (API next).</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Month</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {actuals?.length ? (
                actuals.map((a) => (
                  <TableRow key={`${a.period_month}-${a.amount_cents}-${a.category_id}`}>
                    <TableCell>{a.category_id ?? "—"}</TableCell>
                    <TableCell className="text-right">{String(a.period_month)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      ${(Number(a.amount_cents) / 100).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="text-muted-foreground">
                    No actuals recorded yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
