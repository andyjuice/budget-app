"use client";

/**
 * LE-06: enter preservation mode with self-reported liquid savings (USD).
 */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { setPreservationMode } from "@/app/actions/household";
import { toast } from "sonner";

export function PreservationEnter({ householdId }: { householdId: string }) {
  const [usd, setUsd] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseFloat(usd);
    if (Number.isNaN(n) || n < 0) {
      toast.error("Enter a valid amount");
      return;
    }
    setLoading(true);
    try {
      await setPreservationMode(householdId, true, Math.round(n * 100));
      toast.success("Preservation mode on — check runway on the dashboard");
      window.location.reload();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
    setLoading(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Preservation mode (job loss / income drop)</CardTitle>
        <CardDescription>
          Enter liquid savings you can draw on; we show rough months of runway vs your plan burn.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label htmlFor="liq">Liquid savings (USD)</Label>
            <Input
              id="liq"
              type="number"
              min={0}
              step="0.01"
              value={usd}
              onChange={(e) => setUsd(e.target.value)}
              placeholder="e.g. 24000"
              required
            />
          </div>
          <Button type="submit" variant="secondary" disabled={loading}>
            {loading ? "Saving…" : "Enter preservation mode"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
