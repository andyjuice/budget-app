"use client";

import { useState } from "react";
import { createHousehold, createInvite } from "@/app/actions/household";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function HouseholdClient({
  household,
  role,
  invites,
}: {
  household: {
    id: string;
    name: string;
    preservation_mode: boolean;
    runway_liquid_savings_cents: number | null;
  } | null;
  role: string | null;
  invites: { id: string; email: string; role: string; expires_at: string; accepted_at: string | null }[];
}) {
  const [name, setName] = useState("Our household");
  const [inviteEmail, setInviteEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await createHousehold(name);
      toast.success("Household created");
      window.location.reload();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
    setLoading(false);
  }

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!household) return;
    setLoading(true);
    try {
      const { link } = await createInvite(household.id, inviteEmail, "partner");
      await navigator.clipboard.writeText(link);
      toast.success("Invite link copied to clipboard");
      setInviteEmail("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
    setLoading(false);
  }

  if (!household) {
    return (
      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle>Create your household</CardTitle>
          <CardDescription>
            One household holds shared categories, goals, and plan versions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="hn">Household name</Label>
              <Input
                id="hn"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={loading}>
              Create
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{household.name}</h1>
        <p className="text-sm text-muted-foreground">Your role: {role}</p>
      </div>

      {role === "owner" && (
        <Card>
          <CardHeader>
            <CardTitle>Invite someone</CardTitle>
            <CardDescription>
              We&apos;ll generate a link (email via Resend can be added in production).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onInvite} className="flex flex-col gap-4 sm:flex-row">
              <Input
                type="email"
                placeholder="partner@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
              <Button type="submit" disabled={loading}>
                Create link
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Invites</CardTitle>
        </CardHeader>
        <CardContent>
          {invites.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending invites.</p>
          ) : (
            <ul className="text-sm">
              {invites.map((i) => (
                <li key={i.id}>
                  {i.email} — {i.role}{" "}
                  {i.accepted_at ? "(accepted)" : "(pending)"}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
