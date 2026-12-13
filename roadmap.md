# Roadmap

## Railway authentication redirects
- [x] Keep confirmation and password-reset links on the application’s current origin; add regression tests.
- [x] Verify registration and password-reset requests using mocked email responses without modifying existing users.
- [ ] Configure and verify the production return address (blocked: owner confirmed Railway but supplied only the existing Lovable URL; the actual Railway URL and owner-updated authentication Site URL / Redirect URLs are required).

## Waiting on the owner
- Online payments: complete a Razorpay test payment, configure the webhook, then finish live-account verification before accepting real money.
- Replace sample restaurant details (address, phone, GSTIN, Wi-Fi, Google review link) in Settings.
- Upload real dish photos (dishes currently share one photo per category).

## Not built yet
- Customers page (guest list and visit history).
- Refunds from the dashboard.
- Notification log and a separate kitchen-assignment history.
