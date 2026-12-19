# Roadmap

## Global light and dark appearance
- [x] Add shared Light / Dark choices on every page and a coordinated light palette.
- [x] Verify switching, page navigation, reload persistence, staff sign-in and mobile layout (27 tests pass).
- [ ] Signed-in admin/kitchen/staff appearance needs owner verification; signed-out /admin shows a recoverable router rendering warning during its sign-in redirect.

## Railway authentication redirects
- [x] Keep confirmation and password-reset links on the application’s current origin; add regression tests.
- [x] Verify registration and password-reset requests using mocked email responses without modifying existing users.
- [ ] Configure and verify the production return address (blocked: owner confirmed Railway but supplied only the existing Lovable URL; the actual Railway URL and owner-updated authentication Site URL / Redirect URLs are required).

## Separate React + JavaScript copy (download)
- [x] Public payments endpoint (`/api/public/payments`) for clients without a server.
- [x] React + Vite + JSX copy on the same backend; install, build, dev, customer flow and sign-in guard verified. ZIP in Files.
- [ ] Signed-in staff screens and a full Razorpay payment in the JavaScript copy are untested (need the owner's sign-in; payments need this app published).

## Waiting on the owner
- Online payments: complete a Razorpay test payment, configure the webhook, then finish live-account verification before accepting real money.
- Replace sample restaurant details (address, phone, GSTIN, Wi-Fi, Google review link) in Settings.
- Upload real dish photos (dishes currently share one photo per category).

## Not built yet
- Customers page (guest list and visit history).
- Refunds from the dashboard.
- Notification log and a separate kitchen-assignment history.
