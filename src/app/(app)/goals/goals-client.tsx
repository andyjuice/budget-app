"use client";

import { cancelGoal } from "@/app/actions/plan";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

type Goal = {
  id: string;
  title: string;
  status: string;
  monthly_required_cents: number;
  target_amount_cents: number | null;
  saved_balance_cents: number | null;
};

export function GoalsClient({
  householdId,
  goals,
}: {
  householdId: string;
  goals: Goal[];
}) {
  async function onCancel(id: string) {
    try {
      await cancelGoal(id, householdId, "User cancelled");
      toast.success("Goal cancelled — freed cash shows on dashboard");
      window.location.reload();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Goals</h1>
        <p className="text-sm text-muted-foreground">
          Pause, complete, or cancel — cancelling surfaces freed monthly cash.
        </p>
      </div>
      <div className="grid gap-4">
        {goals.map((g) => (
          <Card key={g.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="text-lg">{g.title}</CardTitle>
                <CardDescription className="tabular-nums">
                  ${(Number(g.monthly_required_cents) / 100).toFixed(2)}/mo
                  {g.target_amount_cents != null && (
                    <> · target ${(Number(g.target_amount_cents) / 100).toFixed(0)}</>
                  )}
                </CardDescription>
              </div>
              <Badge variant={g.status === "active" ? "default" : "secondary"}>
                {g.status}
              </Badge>
            </CardHeader>
            <CardContent>
              {g.status === "active" && (
                <Button variant="outline" size="sm" onClick={() => onCancel(g.id)}>
                  Cancel goal
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
        {goals.length === 0 && (
          <p className="text-sm text-muted-foreground">No goals yet — start from Review.</p>
        )}
      </div>
    </div>
  );
}
