import { useState, type FormEvent } from "react";
import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowUpRight, CheckCircle2, MailCheck, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { authRedirects } from "@/lib/auth-redirects";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Staff sign in | Mahaveer Kitchen" },
      { name: "description", content: "Sign in for Mahaveer Kitchen owners and staff." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Staff sign in | Mahaveer Kitchen" },
      { property: "og:description", content: "Sign in for Mahaveer Kitchen owners and staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/admin" });
  },
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        void navigate({ to: "/admin" });
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: authRedirects(window.location.origin).confirmation,
            data: { full_name: name.trim() },
          },
        });
        if (error) throw error;
        if (data.session) void navigate({ to: "/admin" });
        else setSent("We've sent a confirmation link to your email. Open it, then sign in here.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: authRedirects(window.location.origin).recovery,
        });
        if (error) throw error;
        setSent("If that email has an account, a link to set a new password is on its way.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-4xl">
        <Link to="/" className="mb-8 flex justify-center">
          <Logo tagline />
        </Link>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
          <div className="rounded-3xl border border-border bg-card p-6">
            {sent ? (
              <div className="space-y-4 text-center">
                <MailCheck className="mx-auto size-8 text-primary" />
                <p className="text-sm text-muted-foreground">{sent}</p>
                <Button
                  variant="outline"
                  className="w-full rounded-full"
                  onClick={() => {
                    setSent(null);
                    setMode("signin");
                  }}
                >
                  Back to sign in
                </Button>
              </div>
            ) : (
              <>
                {mode !== "forgot" && (
                  <div className="mb-6 grid grid-cols-2 rounded-full border border-border bg-background p-1 text-sm">
                    {(["signin", "signup"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        aria-pressed={mode === m}
                        className={cn(
                          "rounded-full py-2 transition-colors",
                          mode === m
                            ? "bg-primary font-medium text-primary-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {m === "signin" ? "Sign in" : "Create account"}
                      </button>
                    ))}
                  </div>
                )}
                <h1 className="text-lg font-semibold">
                  {mode === "signin"
                    ? "Staff sign in"
                    : mode === "signup"
                      ? "Create your staff account"
                      : "Reset your password"}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {mode === "signup"
                    ? "Use the email your manager added for you. The very first account becomes the owner."
                    : mode === "forgot"
                      ? "We'll email you a link to set a new password."
                      : "For the owner, managers, kitchen and floor staff."}
                </p>
                <form onSubmit={submit} className="mt-5 space-y-4">
                  {mode === "signup" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="name">Full name</Label>
                      <Input
                        id="name"
                        required
                        value={name}
                        maxLength={80}
                        onChange={(e) => setName(e.target.value)}
                        className="h-11 bg-background"
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11 bg-background"
                    />
                  </div>
                  {mode !== "forgot" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        required
                        minLength={8}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-11 bg-background"
                      />
                    </div>
                  )}
                  <Button type="submit" disabled={busy} className="h-11 w-full rounded-full">
                    {busy
                      ? "Please wait…"
                      : mode === "signin"
                        ? "Sign in"
                        : mode === "signup"
                          ? "Create account"
                          : "Send reset link"}
                  </Button>
                </form>
                <button
                  type="button"
                  onClick={() => setMode(mode === "forgot" ? "signin" : "forgot")}
                  className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground"
                >
                  {mode === "forgot" ? "Back to sign in" : "Forgot your password?"}
                </button>
              </>
            )}
          </div>
          <aside className="flex flex-col rounded-3xl border border-primary/25 bg-card p-6">
            <div>
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ShieldCheck className="size-5" />
              </span>
              <h2 className="mt-5 text-xl font-semibold tracking-tight">
                Exploring the portfolio?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Open a read-only dashboard with sample orders, tables, sales and inventory. No email
                or password needed.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-veg" /> Sample data clearly labelled
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-veg" /> No real customer details
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-veg" /> Real staff account stays private
                </li>
              </ul>
            </div>
            <Button asChild className="mt-6 h-11 w-full rounded-full">
              <Link to="/demo">
                Open portfolio demo <ArrowUpRight />
              </Link>
            </Button>
          </aside>
        </div>
      </div>
    </div>
  );
}
