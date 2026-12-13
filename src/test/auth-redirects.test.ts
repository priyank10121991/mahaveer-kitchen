import { describe, expect, it } from "vitest";
import { authRedirects } from "@/lib/auth-redirects";

describe("Authentication return addresses", () => {
  // A test fixture, not the owner's production address.
  const railway = "https://restaurant-test.up.railway.app";

  it("returns email confirmation to the Railway sign-in page", () => {
    expect(authRedirects(railway).confirmation).toBe(`${railway}/auth`);
  });

  it("returns password recovery to the Railway reset page", () => {
    expect(authRedirects(railway).recovery).toBe(`${railway}/reset-password`);
  });

  it.each(["http://localhost:8080", "http://127.0.0.1:8080"])(
    "preserves the development origin and port at %s",
    (origin) => {
      expect(authRedirects(origin)).toEqual({
        confirmation: `${origin}/auth`,
        recovery: `${origin}/reset-password`,
      });
    },
  );

  it("also supports a custom production domain without a hosting-specific fallback", () => {
    expect(authRedirects("https://dining.example.com/")).toEqual({
      confirmation: "https://dining.example.com/auth",
      recovery: "https://dining.example.com/reset-password",
    });
  });
});