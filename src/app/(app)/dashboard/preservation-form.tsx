"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setPreservationMode } from "@/app/actions/household";

export function PreservationForm({
  householdId,
  initialSavingsCents,
}: {
  householdId: string;
  initialSavingsCents: number | null;
}) {
  const [loading, setLoading] = useState(false);

  async function endPreservation() {
    setLoading(true);
    await setPreservationMode(householdId, false, null);
    setLoading(false);
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="space-y-2">
        <Label htmlFor="runway">Liquid savings (USD)</Label>
        <Input
          id="runway"
          type="number"
          defaultValue={
            initialSavingsCents != null
              ? (initialSavingsCents / 100).toFixed(2)
              : ""
          }
          readOnly
        />
      </div>
      <Button variant="secondary" onClick={endPreservation} disabled={loading}>
        I&apos;m employed again — end preservation mode
      </Button>
    </div>
  );
}
