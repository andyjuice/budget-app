import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";

/**
 * Marketing landing; signed-in users go to the dashboard.
 */
export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <div className="max-w-lg text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Plan your money on your schedule
        </h1>
        <p className="mt-3 text-muted-foreground">
          A periodic household budget: income snapshot, goals, zero-based allocation,
          and alignment — without pretending to be a live net worth tracker.
        </p>
      </div>
      <div className="flex gap-4">
        <Button asChild>
          <Link href="/signup">Get started</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    </div>
  );
}
