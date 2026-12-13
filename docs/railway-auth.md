# Railway authentication return addresses

## Diagnosis

The authentication service currently has `https://mahaveer-kitchen.lovable.app`
as its Site URL, and its allowed Redirect URLs contain Lovable addresses only.
When registration or password recovery requests a Railway return address that
is not allowed, the service falls back to that old Site URL.

The application already used `window.location.origin` rather than a hardcoded
Lovable URL for authentication. It now explicitly returns confirmation to
`/auth`, which waits for the existing authentication client to restore the
session, and recovery to the existing `/reset-password` page. Both use the
origin where the application is open. No Railway hostname is guessed or
embedded in source code.

## Required authentication settings

The owner supplied `https://mahaveer-kitchen.lovable.app/`, which is the
existing Lovable address, not a Railway address, then confirmed that Railway
is the intended destination. Railway configuration cannot be completed or
verified until the actual Railway URL is known.

Open Lovable Cloud's Users section, then Auth settings → Advanced:

1. Set **Site URL** to the full HTTPS Railway production origin, with no path.
2. Add that origin followed by `/**` to **Redirect URLs**, which permits both
   `/auth` and `/reset-password`.
3. Keep only the return addresses you intend to support. For a Railway-only
   deployment, remove obsolete Lovable published addresses where possible;
   Lovable may maintain its own preview entries automatically.
4. For local authentication emails, use `http://127.0.0.1:8080/**` (or your
   actual local port) in Redirect URLs and open the local app at that address.
   The application still works at `localhost`, and generates localhost return
   addresses, but the managed allowlist rejects `localhost` entries. Ordinary
   password sign-in at localhost does not require an email return address.
5. Redeploy the updated source on Railway. Do not change existing backend URL
   or keys, email confirmation requirements, users, or database schema.
6. Request a **new** confirmation or reset email after updating settings. Old
   emails can retain the old destination; these cannot be rewritten by the app.

No agent tool edits the authentication Site URL / Redirect URLs, so these are
owner actions. Do not enable the MCP OAuth server to change the Site URL.

## Existing callback and session handling

- Registration supplies the current origin plus `/auth` as `emailRedirectTo`.
- `/auth` validates a restored user with `getUser()` and uses the router to
  navigate to `/admin`; a registration without a session still shows the
  confirmation-email message.
- Password recovery supplies the current origin plus `/reset-password` as
  `redirectTo`. The existing recovery session and password update remain intact.
- The generated client handles email-link session restoration; it has not been
  replaced, reconfigured for PKCE, or given a second code-exchange handler.
- There are no social sign-in calls or custom OAuth callback routes in this
  project. No new provider or callback route is introduced.
- Protected routes, sign-out cache cleanup and the root session listener are
  unchanged.

## Files changed

- `src/lib/auth-redirects.ts`: centralizes same-origin confirmation and recovery
  URLs with no production-host fallback.
- `src/routes/auth.tsx`: uses those URLs and validates the restored user rather
  than treating a cached session as proof of a signed-in user.
- `src/test/auth-redirects.test.ts`: tests Railway, custom-domain, localhost and
  loopback return addresses.
- `docs/railway-auth.md`: records the diagnosis, owner settings and verification
  limits.
- `AGENTS.md`: records the same-origin redirect rule for future development.
- `roadmap.md`: tracks verification and the missing production-domain settings.

## Other old URLs found (not authentication redirects)

- `README.md` lists the current Lovable live app address.
- `src/routes/_authenticated/admin.settings.tsx` displays the old Razorpay
  webhook address. This is a separate payment configuration, not an auth
  redirect, and was left unchanged to preserve scope.
- The generated `src/integrations/supabase/previewAuthStorage.ts` recognizes
  Lovable preview hosts for editor session storage. It uses local storage on
  Railway; it does not send users to those hosts and must not be edited.

## Verification

All six selected tests passed (five return-address tests and the existing page
routing test). Browser checks submitted both forms with mocked email responses
and confirmed `redirect_to=http://localhost:8080/auth` for registration and
`redirect_to=http://localhost:8080/reset-password` for recovery. The confirmation
and reset-email messages appeared, and the existing reset page correctly showed
its invalid-link state without a recovery session. No accounts were created,
no emails were sent, and no existing users were changed. Preview build logs
reported `build OK`.

A real Railway email confirmation / recovery flow is still required after the
owner updates the production settings; local checks cannot prove the service
will accept an unconfigured Railway return URL. There is no hardcoded Lovable
authentication destination in application source, but the inspected service
Site URL remains Lovable until the owner changes it.