import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InviteAccept } from "./invite-accept";

export default async function InvitePage({
  params,
}: {
  params: { token: string };
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/invite/${params.token}`);
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Household invite</CardTitle>
          <CardDescription>
            Signed in as {user.email}. Accepting joins this household.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InviteAccept token={params.token} />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            <Link href="/dashboard" className="underline">
              Back to dashboard
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
