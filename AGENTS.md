<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Customers are anonymous: every customer read/write goes through a token-checked `SECURITY DEFINER` database function (`get_table_context`, `place_order`, `get_order`, `get_bill`, ...) wrapped in `src/lib/customer-api.ts`. Why: tables other than the menu have no anon policies, so a guessed URL parameter exposes nothing.
- Order status changes go only through `staff_set_order_status` / `_apply_order_status`. Why: one place enforces transitions, audit history, table status and one-time stock deduction.
- A bill becomes paid only via `_mark_bill_paid` (cash: `staff_confirm_cash_payment`; online: `src/lib/payments.server.ts` after a Razorpay gateway read confirms the stored order and full amount). Why: browser responses and webhook payloads are not proof of payment; the database function locks and settles once.
- Razorpay uses the linked connector from server-only helpers, with bill-token-checked server functions and a public webhook that rechecks known orders through Razorpay. Why: provider secrets stay in the connector and closed checkout windows can recover safely.
- Staff screens read tables directly under RLS (`has_any_role`) and refresh with `useLiveTables`; customer screens listen on broadcast topics `order-<token>` / `bill-<token>` via `useBroadcast`. Why: anon cannot subscribe to protected tables.
- Roles live in `user_roles` and are derived from `staff_members` by trigger (first account becomes owner). Why: staff get access by email without manual role edits.
- Colours are tokens in `src/styles.css`, with dark defaults and a light override selected globally by `ThemeShell`; `paper`/`ink` stay fixed for printed QR stands. Why: every screen shares the selected appearance without changing printing.
- Shared UI primitives are in `src/components/app/bits.tsx`; staff data hooks in `src/lib/staff-data.ts`. Why: keeps route files thin.
- Uploaded dish photos go to the private `menu-images` bucket and are stored as long-lived signed URLs. Why: the workspace blocks public buckets.
- Authentication email return addresses use `authRedirects(window.location.origin)` with public sign-in and recovery paths; configure external origins in the auth allowlist rather than hardcoding a hosting domain. Why: otherwise the auth service falls back to its Site URL and sends users to the wrong deployment.
- `/api/public/payments` (start, confirm, status) exposes the `payments.server.ts` helpers over CORS for the standalone React + JavaScript copy; it adds no payment logic of its own. Why: that copy has no server, and payment rules must live in one place.
- WhatsApp messages are queued by the database (`attach_order_phone`, bill-paid trigger) in `whatsapp_messages` and sent only by `dispatchWhatsApp` in `src/lib/whatsapp.server.ts` through the linked connector; delivery updates are stored first in `whatsapp_webhook_events` by `/api/public/whatsapp/webhook`. Why: a queued row sends at most once, and WhatsApp trouble never blocks an order or a payment.
- Portfolio demo screens use only local sample data from `src/lib/demo-data.ts` and never import staff data hooks or editing actions. Why: public visitors can inspect every module without real data or write permissions.
