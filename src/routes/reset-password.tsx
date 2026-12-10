import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Set a new password | Mahaveer Kitchen" },
      { name: "description", content: "Set a new password for your Mahaveer Kitchen staff account." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Set a new password | Mahaveer Kitchen" },
      { property: "og:description", content: "Set a new password for your staff account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    void supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password updated");
    void navigate({ to: "/admin" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="rounded-3xl border border-border bg-card p-6">
          <h1 className="text-lg font-semibold">Set a new password</h1>
          {ready ? (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <div className="space-y-1.5"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 bg-background" /></div>
              <Button type="submit" disabled={busy} className="h-11 w-full rounded-full">{busy ? "Saving…" : "Save password"}</Button>
            </form>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">This link is no longer valid. <Link to="/auth" className="text-primary">Request a new one</Link>.</p>
          )}
        </div>
      </div>
    </div>
  );
}
