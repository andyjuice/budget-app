"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { acceptInvite } from "@/app/actions/household";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { toast } from "sonner";

export function InviteAccept({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function onAccept() {
    start(async () => {
      try {
        await acceptInvite(token);
        toast.success("Joined household");
        router.push("/dashboard");
        router.refresh();
      } catch (e: unknown) {
        toast.error(e instanceof Error ? e.message : "Could not accept");
      }
    });
  }

  return (
    <div className="space-y-4">
      <Button className="w-full" disabled={pending} onClick={onAccept}>
        {pending ? "Joining…" : "Accept invite"}
      </Button>
      <Button variant="ghost" className="w-full" asChild>
        <Link href="/dashboard">Cancel</Link>
      </Button>
    </div>
  );
}
