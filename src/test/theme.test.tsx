import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeShell } from "@/components/app/ThemeShell";

afterEach(() => {
  cleanup();
  document.cookie = "mk-theme=; Path=/; Max-Age=0";
  delete document.documentElement.dataset["theme"];
  document.documentElement.classList.remove("dark");
});

describe("global appearance", () => {
  it("defaults to dark and changes the entire page to light and back", () => {
    render(<ThemeShell><main>Restaurant page</main></ThemeShell>);
    expect(document.documentElement.dataset["theme"]).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    expect(document.documentElement.dataset["theme"]).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
    expect(document.cookie).toContain("mk-theme=light");
    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(document.documentElement.dataset["theme"]).toBe("dark");
    expect(document.cookie).toContain("mk-theme=dark");
  });

  it("restores the selected appearance when another page loads", async () => {
    document.cookie = "mk-theme=light; Path=/";
    render(<ThemeShell><main>Admin page</main></ThemeShell>);
    await waitFor(() => expect(document.documentElement.dataset["theme"]).toBe("light"));
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute("aria-pressed", "true");
  });
});