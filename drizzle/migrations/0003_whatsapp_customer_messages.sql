alter table public.orders add column customer_phone text;
alter table public.restaurant_settings
  add column whatsapp_order_updates boolean not null default false,
  add column whatsapp_review_requests boolean not null default false;

create table public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('order_received','review_request')),
  order_id uuid references public.orders(id) on delete cascade,
  bill_id uuid references public.bills(id) on delete cascade,
  to_phone text not null,
  status text not null default 'queued' check (status in ('queued','sending','accepted','sent','delivered','read','failed','unresolved')),
  provider_message_id text unique,
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  error text,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz,
  failed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index whatsapp_messages_order_once on public.whatsapp_messages (order_id) where kind = 'order_received';
create unique index whatsapp_messages_review_once on public.whatsapp_messages (bill_id, to_phone) where kind = 'review_request';
create index whatsapp_messages_queue_idx on public.whatsapp_messages (status, next_attempt_at);
create index whatsapp_messages_created_idx on public.whatsapp_messages (created_at desc);
grant select on public.whatsapp_messages to authenticated;
grant all on public.whatsapp_messages to service_role;
alter table public.whatsapp_messages enable row level security;
create policy "owner and manager read whatsapp messages" on public.whatsapp_messages for select to authenticated
  using ((select public.has_any_role('{owner,manager}'::app_role[])));

create table public.whatsapp_webhook_events (
  id uuid primary key default gen_random_uuid(),
  delivery_id text not null unique,
  event text not null,
  payload jsonb not null,
  status_message_ids text[] not null default '{}',
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_error text,
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now()
);
create index whatsapp_webhook_events_pending_idx on public.whatsapp_webhook_events (next_attempt_at) where processed_at is null;
create index whatsapp_webhook_events_status_ids_idx on public.whatsapp_webhook_events using gin (status_message_ids);
grant select on public.whatsapp_webhook_events to authenticated;
grant all on public.whatsapp_webhook_events to service_role;
alter table public.whatsapp_webhook_events enable row level security;
create policy "owner and manager read whatsapp events" on public.whatsapp_webhook_events for select to authenticated
  using ((select public.has_any_role('{owner,manager}'::app_role[])));

-- Guest adds a mobile number to the order they just placed (secret order link required).
create or replace function public.attach_order_phone(_order_token text, _phone text)
returns void language plpgsql security definer set search_path to 'public' as $$
declare o public.orders; s public.restaurant_settings;
begin
  if _phone is null or _phone !~ '^[1-9][0-9]{9,14}$' then raise exception 'Please enter a valid mobile number.'; end if;
  select * into o from public.orders where public_token = _order_token for update;
  if not found then raise exception 'Order not found.'; end if;
  if o.customer_phone is not null or o.created_at < now() - interval '15 minutes' then return; end if;
  update public.orders set customer_phone = _phone where id = o.id;
  select * into s from public.restaurant_settings where id = 1;
  if s.whatsapp_order_updates then
    insert into public.whatsapp_messages (kind, order_id, to_phone) values ('order_received', o.id, _phone)
    on conflict do nothing;
  end if;
end $$;
revoke execute on function public.attach_order_phone(text, text) from public;
grant execute on function public.attach_order_phone(text, text) to anon, authenticated, service_role;

-- When a bill becomes paid, queue one feedback message per guest number on that bill.
create or replace function public._queue_review_whatsapp()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.payment_status = 'paid' and old.payment_status is distinct from 'paid'
     and (select whatsapp_review_requests from public.restaurant_settings where id = 1) then
    insert into public.whatsapp_messages (kind, bill_id, to_phone)
    select distinct 'review_request', new.id, o.customer_phone
    from public.orders o where o.bill_id = new.id and o.customer_phone is not null and o.status <> 'cancelled'
    on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public._queue_review_whatsapp() from public, anon, authenticated;
create trigger bills_queue_review_whatsapp after update of payment_status on public.bills
  for each row execute function public._queue_review_whatsapp();

-- Hand out queued messages to one sender at a time.
create or replace function public._whatsapp_claim(_limit integer)
returns setof public.whatsapp_messages language plpgsql security definer set search_path to 'public' as $$
begin
  update public.whatsapp_messages set status = 'unresolved', error = 'Sending was interrupted; delivery is unknown.', updated_at = now()
  where status = 'sending' and updated_at < now() - interval '10 minutes';
  update public.whatsapp_messages set status = 'failed', failed_at = now(), error = 'Not sent: waited too long in the queue.', updated_at = now()
  where status = 'queued' and created_at < now() - interval '2 hours';
  return query
  update public.whatsapp_messages m set status = 'sending', attempts = m.attempts + 1, updated_at = now()
  where m.id in (
    select id from public.whatsapp_messages where status = 'queued' and next_attempt_at <= now()
    order by created_at limit greatest(1, least(_limit, 20)) for update skip locked)
  returning m.*;
end $$;
revoke execute on function public._whatsapp_claim(integer) from public, anon, authenticated;
grant execute on function public._whatsapp_claim(integer) to service_role;

-- Apply one delivery update; never moves a message backwards and keeps WhatsApp's own times.
create or replace function public._whatsapp_apply_status(_message_id text, _status text, _at timestamptz, _error text)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare m public.whatsapp_messages; cur int; nxt int;
begin
  if _status not in ('sent','delivered','read','failed') then return true; end if;
  select * into m from public.whatsapp_messages where provider_message_id = _message_id for update;
  if not found then return false; end if;
  cur := case m.status when 'sent' then 2 when 'delivered' then 3 when 'read' then 4 when 'failed' then 5 else 1 end;
  nxt := case _status when 'sent' then 2 when 'delivered' then 3 when 'read' then 4 else 0 end;
  update public.whatsapp_messages set
    status = case
      when _status = 'failed' and m.status not in ('delivered','read') then 'failed'
      when _status <> 'failed' and m.status <> 'failed' and nxt > cur then _status
      else status end,
    sent_at = case when _status = 'sent' then coalesce(sent_at, _at) else sent_at end,
    delivered_at = case when _status = 'delivered' then coalesce(delivered_at, _at) else delivered_at end,
    read_at = case when _status = 'read' then coalesce(read_at, _at) else read_at end,
    failed_at = case when _status = 'failed' then coalesce(failed_at, _at) else failed_at end,
    error = case when _status = 'failed' then coalesce(_error, error) else error end,
    updated_at = now()
  where id = m.id;
  return true;
end $$;
revoke execute on function public._whatsapp_apply_status(text, text, timestamptz, text) from public, anon, authenticated;
grant execute on function public._whatsapp_apply_status(text, text, timestamptz, text) to service_role;

-- Tell the menu whether to offer WhatsApp updates.
create or replace function public.get_table_context(_token text)
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $function$
declare t public.tables; r public.restaurants; s public.restaurant_settings;
begin
  select tb.* into t from public.table_qr_tokens q join public.tables tb on tb.id = q.table_id where q.token = _token and q.is_active;
  if not found then return null; end if;
  select * into r from public.restaurants where id = 1;
  select * into s from public.restaurant_settings where id = 1;
  return jsonb_build_object(
    'table_number', t.number,
    'restaurant_name', r.name,
    'is_open', r.is_open,
    'ordering_enabled', (s.qr_ordering_enabled and r.is_open),
    'tax_percent', s.tax_percent,
    'service_charge_percent', s.service_charge_percent,
    'cash_enabled', s.cash_enabled,
    'online_payment_enabled', s.online_payment_enabled,
    'whatsapp_updates', (s.whatsapp_order_updates or s.whatsapp_review_requests),
    'wifi', case when s.wifi_enabled and s.wifi_ssid <> '' then jsonb_build_object('ssid', s.wifi_ssid, 'password', s.wifi_password) else null end,
    'active_orders', coalesce((
      select jsonb_agg(jsonb_build_object('token', o.public_token, 'order_number', o.order_number, 'status', o.status, 'total', o.total, 'created_at', o.created_at) order by o.created_at desc)
      from public.orders o left join public.bills b on b.id = o.bill_id
      where o.table_id = t.id and o.status <> 'cancelled' and (b.id is null or b.payment_status <> 'paid') and o.created_at > now() - interval '12 hours'), '[]'::jsonb),
    'open_bill_token', (select b.public_token from public.bills b where b.table_id = t.id and b.payment_status in ('unpaid','pending','failed') order by b.created_at desc limit 1),
    'open_requests', coalesce((
      select jsonb_agg(jsonb_build_object('id', w.id, 'type', w.request_type, 'status', w.status, 'created_at', w.created_at) order by w.created_at)
      from public.waiter_requests w where w.table_id = t.id and w.status <> 'completed'), '[]'::jsonb)
  );
end $function$;