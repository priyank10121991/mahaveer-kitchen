import { useEffect, useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";

type Theme = "light" | "dark";

/** One appearance bar for every page, including signed-out and error screens. */
export function ThemeShell({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const saved = document.cookie.split("; ").find((entry) => entry.startsWith("mk-theme="))?.split("=")[1];
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);

  useEffect(() => {
    document.documentElement.dataset["theme"] = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101211" : "#F7F5EF");
  }, [theme]);

  function chooseTheme(next: Theme) {
    setTheme(next);
    // Appearance only: this cookie contains no account or restaurant data.
    const cookiePolicy = window.location.protocol === "https:" ? "; SameSite=None; Secure" : "; SameSite=Lax";
    document.cookie = `mk-theme=${next}; Path=/; Max-Age=31536000${cookiePolicy}`;
  }

  return (
    <>
      <div className="no-print border-b border-border bg-surface px-4 py-2 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-end gap-3">
          <span className="text-xs text-muted-foreground">Appearance</span>
          <div role="group" aria-label="Color theme" className="flex gap-1 rounded-full border border-border bg-background p-1">
            <Button size="sm" variant={theme === "light" ? "secondary" : "ghost"} className="rounded-full" aria-pressed={theme === "light"} onClick={() => chooseTheme("light")}><Sun aria-hidden="true" /> Light</Button>
            <Button size="sm" variant={theme === "dark" ? "secondary" : "ghost"} className="rounded-full" aria-pressed={theme === "dark"} onClick={() => chooseTheme("dark")}><Moon aria-hidden="true" /> Dark</Button>
          </div>
        </div>
      </div>
      {children}
      <Toaster position="top-center" theme={theme} richColors />
    </>
  );
}