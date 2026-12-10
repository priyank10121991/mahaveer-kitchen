
-- ============ helpers ============
create type public.app_role as enum ('owner','manager','kitchen','waiter','cashier');

create or replace function public.new_token() returns text language sql volatile set search_path = public as $$
  select replace(gen_random_uuid()::text, '-', '')
$$;

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

-- ============ auth tables ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  created_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

create or replace function public.has_role(_user_id uuid, _role public.app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.has_any_role(_roles public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = any(_roles))
$$;

-- ============ restaurant ============
create table public.restaurants (
  id int primary key default 1 check (id = 1),
  name text not null default 'Mahaveer Kitchen',
  tagline text not null default 'Pure Veg. Pure Taste. Pure Happiness.',
  address text not null default '',
  phone text not null default '',
  email text not null default '',
  gstin text not null default '',
  business_hours text not null default '',
  opening_time time not null default '11:00',
  closing_time time not null default '23:00',
  logo_url text,
  is_open boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.restaurant_settings (
  id int primary key default 1 check (id = 1),
  qr_ordering_enabled boolean not null default true,
  online_ordering_enabled boolean not null default true,
  auto_confirm_orders boolean not null default false,
  default_prep_minutes int not null default 20,
  tax_percent numeric(5,2) not null default 5 check (tax_percent >= 0 and tax_percent <= 100),
  service_charge_percent numeric(5,2) not null default 0 check (service_charge_percent >= 0 and service_charge_percent <= 100),
  cash_enabled boolean not null default true,
  online_payment_enabled boolean not null default true,
  wifi_enabled boolean not null default true,
  wifi_ssid text not null default '',
  wifi_password text not null default '',
  google_review_url text not null default '',
  notify_new_order boolean not null default true,
  notify_waiter_request boolean not null default true,
  notify_payment boolean not null default true,
  notify_low_stock boolean not null default true,
  stock_deduct_on text not null default 'confirmed' check (stock_deduct_on in ('confirmed','completed')),
  updated_at timestamptz not null default now()
);

-- ============ staff ============
create table public.staff_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  email text,
  role text not null check (role in ('manager','chef','kitchen_assistant','waiter','cashier')),
  shift_start time,
  shift_end time,
  is_active boolean not null default true,
  user_id uuid,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index staff_members_user_idx on public.staff_members (user_id);
create index staff_members_email_idx on public.staff_members (lower(email));

create table public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_members(id) on delete cascade,
  clock_in timestamptz not null default now(),
  clock_out timestamptz
);
create index staff_attendance_staff_idx on public.staff_attendance (staff_id, clock_in desc);

-- ============ tables & QR ============
create table public.tables (
  id uuid primary key default gen_random_uuid(),
  number int not null unique check (number > 0),
  capacity int not null default 4 check (capacity > 0),
  status text not null default 'available' check (status in ('available','occupied','order_pending','food_preparing','bill_requested','payment_pending','cleaning')),
  waiter_id uuid references public.staff_members(id) on delete set null,
  created_at timestamptz not null default now()
);
create index tables_waiter_idx on public.tables (waiter_id);

create table public.table_qr_tokens (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.tables(id) on delete cascade,
  token text not null unique default public.new_token(),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index table_qr_tokens_table_idx on public.table_qr_tokens (table_id);

create or replace function public.create_table_token() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.table_qr_tokens (table_id) values (new.id); return new; end $$;
create trigger tables_create_token after insert on public.tables for each row execute function public.create_table_token();

-- ============ menu ============
create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories(id) on delete cascade,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  is_veg boolean not null default true,
  is_available boolean not null default true,
  in_stock boolean not null default true,
  prep_minutes int not null default 15 check (prep_minutes >= 0),
  is_bestseller boolean not null default false,
  is_special boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index menu_items_category_idx on public.menu_items (category_id, sort_order);

create table public.menu_item_variants (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null check (price >= 0),
  sort_order int not null default 0
);
create index menu_item_variants_item_idx on public.menu_item_variants (menu_item_id);

create table public.menu_addons (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  name text not null,
  price numeric(10,2) not null default 0 check (price >= 0),
  sort_order int not null default 0
);
create index menu_addons_item_idx on public.menu_addons (menu_item_id);

-- ============ bills & orders ============
create sequence public.bill_number_seq start 5001;
create table public.bills (
  id uuid primary key default gen_random_uuid(),
  bill_number int not null unique default nextval('public.bill_number_seq'),
  public_token text not null unique default public.new_token(),
  table_id uuid references public.tables(id) on delete set null,
  table_number int not null,
  subtotal numeric(10,2) not null default 0,
  tax_amount numeric(10,2) not null default 0,
  service_charge numeric(10,2) not null default 0,
  discount numeric(10,2) not null default 0 check (discount >= 0),
  total numeric(10,2) not null default 0,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  payment_method text check (payment_method in ('online','cash_counter','cash_waiter')),
  paid_at timestamptz,
  confirmed_by_name text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index bills_table_idx on public.bills (table_id, created_at desc);
create index bills_created_idx on public.bills (created_at desc);

create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number int not null unique default nextval('public.order_number_seq'),
  public_token text not null unique default public.new_token(),
  table_id uuid references public.tables(id) on delete set null,
  table_number int not null,
  status text not null default 'pending' check (status in ('pending','confirmed','preparing','ready','served','completed','cancelled')),
  payment_preference text not null default 'cash_counter' check (payment_preference in ('online','cash_counter','cash_waiter')),
  customer_name text,
  notes text,
  subtotal numeric(10,2) not null default 0,
  tax_amount numeric(10,2) not null default 0,
  service_charge numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  est_minutes int not null default 20,
  cancel_reason text,
  kitchen_staff_id uuid references public.staff_members(id) on delete set null,
  bill_id uuid references public.bills(id) on delete set null,
  stock_deducted boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  confirmed_at timestamptz,
  ready_at timestamptz,
  served_at timestamptz
);
create index orders_table_idx on public.orders (table_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_bill_idx on public.orders (bill_id);
create index orders_kitchen_staff_idx on public.orders (kitchen_staff_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  name text not null,
  variant_name text,
  addons jsonb not null default '[]'::jsonb,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0),
  notes text,
  is_prepared boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_menu_item_idx on public.order_items (menu_item_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text,
  actor_id uuid,
  actor_name text,
  created_at timestamptz not null default clock_timestamp()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

create table public.waiter_requests (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.tables(id) on delete cascade,
  table_number int not null,
  request_type text not null check (request_type in ('assistance','water','extra_plates','cutlery','menu_help','request_bill','other')),
  note text,
  status text not null default 'new' check (status in ('new','accepted','in_progress','completed')),
  handled_by_name text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index waiter_requests_table_idx on public.waiter_requests (table_id);
create index waiter_requests_status_idx on public.waiter_requests (status, created_at desc);
create unique index waiter_requests_open_unique on public.waiter_requests (table_id, request_type) where status <> 'completed';

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references public.bills(id) on delete cascade,
  reference text not null unique default ('TXN-' || upper(substr(public.new_token(), 1, 12))),
  provider text not null check (provider in ('razorpay','cash')),
  provider_order_id text,
  provider_payment_id text unique,
  amount numeric(10,2) not null,
  status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payment_transactions_bill_idx on public.payment_transactions (bill_id);
create index payment_transactions_provider_order_idx on public.payment_transactions (provider_order_id);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid unique references public.bills(id) on delete set null,
  table_number int,
  overall int not null check (overall between 1 and 5),
  food int check (food between 1 and 5),
  service int check (service between 1 and 5),
  ambience int check (ambience between 1 and 5),
  comment text,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index feedback_created_idx on public.feedback (created_at desc);

-- ============ inventory ============
create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text not null unique,
  unit text not null default 'Kg',
  current_stock numeric(12,3) not null default 0 check (current_stock >= 0),
  min_stock numeric(12,3) not null default 0 check (min_stock >= 0),
  purchase_price numeric(10,2) not null default 0,
  supplier text not null default '',
  is_sample boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null references public.inventory_items(id) on delete cascade,
  type text not null check (type in ('purchase','add','reduce','adjust','order_deduction')),
  quantity numeric(12,3) not null,
  balance_after numeric(12,3) not null,
  unit_cost numeric(10,2),
  supplier text,
  note text,
  order_id uuid references public.orders(id) on delete set null,
  actor_name text,
  created_at timestamptz not null default now()
);
create index inventory_transactions_item_idx on public.inventory_transactions (inventory_item_id, created_at desc);
create index inventory_transactions_order_idx on public.inventory_transactions (order_id);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete cascade,
  quantity numeric(12,3) not null check (quantity > 0),
  unique (menu_item_id, inventory_item_id)
);
create index recipe_ingredients_inventory_idx on public.recipe_ingredients (inventory_item_id);

-- ============ updated_at triggers ============
create trigger t_upd before update on public.restaurants for each row execute function public.set_updated_at();
create trigger t_upd before update on public.restaurant_settings for each row execute function public.set_updated_at();
create trigger t_upd before update on public.menu_items for each row execute function public.set_updated_at();
create trigger t_upd before update on public.orders for each row execute function public.set_updated_at();
create trigger t_upd before update on public.waiter_requests for each row execute function public.set_updated_at();
create trigger t_upd before update on public.inventory_items for each row execute function public.set_updated_at();

-- ============ stock -> menu availability ============
create or replace function public.refresh_menu_stock() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.menu_items m
  set in_stock = c.ok
  from (
    select mi.id, not exists (
      select 1 from public.recipe_ingredients r join public.inventory_items i on i.id = r.inventory_item_id
      where r.menu_item_id = mi.id and i.current_stock < r.quantity
    ) as ok
    from public.menu_items mi
  ) c
  where c.id = m.id and m.in_stock is distinct from c.ok;
  return null;
end $$;
create trigger inventory_refresh_menu after insert or update or delete on public.inventory_items for each statement execute function public.refresh_menu_stock();
create trigger recipe_refresh_menu after insert or update or delete on public.recipe_ingredients for each statement execute function public.refresh_menu_stock();

-- ============ realtime broadcast for customers ============
create or replace function public.broadcast_order_change() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status or new.bill_id is distinct from old.bill_id then
    begin
      perform realtime.send(jsonb_build_object('status', new.status), 'order_update', 'order-' || new.public_token, false);
    exception when others then null;
    end;
  end if;
  return new;
end $$;
create trigger orders_broadcast after update on public.orders for each row execute function public.broadcast_order_change();

create or replace function public.broadcast_bill_change() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.payment_status is distinct from old.payment_status or new.total is distinct from old.total or new.payment_method is distinct from old.payment_method then
    begin
      perform realtime.send(jsonb_build_object('status', new.payment_status), 'bill_update', 'bill-' || new.public_token, false);
    exception when others then null;
    end;
  end if;
  return new;
end $$;
create trigger bills_broadcast after update on public.bills for each row execute function public.broadcast_bill_change();

-- ============ signup & staff role sync ============
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  begin
    if not exists (select 1 from public.user_roles where role = 'owner') then
      insert into public.user_roles (user_id, role) values (new.id, 'owner') on conflict do nothing;
    else
      update public.staff_members set user_id = new.id
      where user_id is null and is_active and email is not null and lower(email) = lower(new.email);
    end if;
  exception when others then
    raise warning 'role assignment failed: %', sqlerrm;
  end;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.staff_link_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is null and new.email is not null and new.email <> '' then
    select id into new.user_id from public.profiles where lower(email) = lower(new.email) limit 1;
  end if;
  return new;
end $$;
create trigger staff_link_user before insert or update on public.staff_members for each row execute function public.staff_link_user();

create or replace function public.staff_sync_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.user_id is not null then delete from public.user_roles where user_id = old.user_id and role <> 'owner'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.user_id is not null and old.user_id is distinct from new.user_id then
    delete from public.user_roles where user_id = old.user_id and role <> 'owner';
  end if;
  if new.user_id is not null then
    delete from public.user_roles where user_id = new.user_id and role <> 'owner';
    if new.is_active then
      insert into public.user_roles (user_id, role)
      values (new.user_id, (case new.role when 'manager' then 'manager' when 'waiter' then 'waiter' when 'cashier' then 'cashier' else 'kitchen' end)::public.app_role)
      on conflict do nothing;
    end if;
  end if;
  return new;
end $$;
create trigger staff_sync_role after insert or update or delete on public.staff_members for each row execute function public.staff_sync_role();

create or replace function public.actor_name() returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select name from public.staff_members where user_id = auth.uid() limit 1),
    (select coalesce(nullif(full_name, ''), email) from public.profiles where id = auth.uid()),
    'Staff')
$$;

-- ============ order status engine ============
create or replace function public._apply_order_status(_order_id uuid, _status text, _reason text, _actor_id uuid, _actor_name text)
returns void language plpgsql security definer set search_path = public as $$
declare o public.orders; s public.restaurant_settings; rec record; v_bal numeric; v_ok boolean;
begin
  select * into o from public.orders where id = _order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  v_ok := case o.status
    when 'pending' then _status in ('confirmed','cancelled')
    when 'confirmed' then _status in ('preparing','cancelled')
    when 'preparing' then _status in ('ready','cancelled')
    when 'ready' then _status in ('served','cancelled')
    when 'served' then _status in ('completed')
    else false end;
  if not v_ok then raise exception 'This order cannot be moved from % to %.', o.status, _status; end if;
  if _status = 'cancelled' and coalesce(trim(_reason), '') = '' then raise exception 'Please give a reason for cancelling.'; end if;

  update public.orders set
    status = _status,
    cancel_reason = case when _status = 'cancelled' then left(trim(_reason), 300) else cancel_reason end,
    confirmed_at = case when _status = 'confirmed' then now() else confirmed_at end,
    ready_at = case when _status = 'ready' then now() else ready_at end,
    served_at = case when _status = 'served' then now() else served_at end
  where id = o.id;

  insert into public.order_status_history (order_id, status, note, actor_id, actor_name)
  values (o.id, _status, nullif(left(trim(coalesce(_reason, '')), 300), ''), _actor_id, _actor_name);

  select * into s from public.restaurant_settings where id = 1;
  if not o.stock_deducted and ((s.stock_deduct_on = 'confirmed' and _status = 'confirmed') or (s.stock_deduct_on = 'completed' and _status = 'completed')) then
    for rec in
      select ri.inventory_item_id, sum(ri.quantity * oi.quantity) as qty
      from public.order_items oi join public.recipe_ingredients ri on ri.menu_item_id = oi.menu_item_id
      where oi.order_id = o.id group by ri.inventory_item_id
    loop
      update public.inventory_items set current_stock = greatest(current_stock - rec.qty, 0)
      where id = rec.inventory_item_id returning current_stock into v_bal;
      insert into public.inventory_transactions (inventory_item_id, type, quantity, balance_after, note, order_id, actor_name)
      values (rec.inventory_item_id, 'order_deduction', -rec.qty, v_bal, 'Order #' || o.order_number, o.id, _actor_name);
    end loop;
    update public.orders set stock_deducted = true where id = o.id;
  end if;

  if o.table_id is not null then
    if _status in ('confirmed','preparing','ready') then
      update public.tables set status = 'food_preparing' where id = o.table_id and status in ('available','occupied','order_pending','food_preparing');
    elsif _status = 'served' then
      update public.tables set status = 'occupied' where id = o.table_id and status in ('order_pending','food_preparing')
        and not exists (select 1 from public.orders x where x.table_id = o.table_id and x.id <> o.id and x.status in ('pending','confirmed','preparing','ready'));
    elsif _status = 'cancelled' then
      update public.tables set status = case when exists (select 1 from public.orders x where x.table_id = o.table_id and x.id <> o.id and x.status in ('served') and x.created_at > now() - interval '12 hours' and (x.bill_id is null)) then 'occupied' else 'available' end
      where id = o.table_id and status in ('order_pending','food_preparing')
        and not exists (select 1 from public.orders x where x.table_id = o.table_id and x.id <> o.id and x.status in ('pending','confirmed','preparing','ready'));
    end if;
  end if;
end $$;

create or replace function public.staff_set_order_status(_order_id uuid, _status text, _reason text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_allowed public.app_role[];
begin
  v_allowed := case _status
    when 'confirmed' then '{owner,manager}'
    when 'cancelled' then '{owner,manager}'
    when 'preparing' then '{owner,manager,kitchen}'
    when 'ready' then '{owner,manager,kitchen}'
    when 'served' then '{owner,manager,kitchen,waiter}'
    when 'completed' then '{owner,manager,waiter,cashier}'
    else null end::public.app_role[];
  if v_allowed is null then raise exception 'Unknown status.'; end if;
  if not public.has_any_role(v_allowed) then raise exception 'You are not allowed to do this.'; end if;
  perform public._apply_order_status(_order_id, _status, _reason, auth.uid(), public.actor_name());
end $$;

create or replace function public.staff_toggle_item_prepared(_item_id uuid, _prepared boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_any_role('{owner,manager,kitchen}') then raise exception 'You are not allowed to do this.'; end if;
  update public.order_items set is_prepared = _prepared where id = _item_id;
end $$;

create or replace function public.staff_assign_kitchen(_order_id uuid, _staff_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_any_role('{owner,manager,kitchen}') then raise exception 'You are not allowed to do this.'; end if;
  update public.orders set kitchen_staff_id = _staff_id where id = _order_id;
end $$;

-- ============ customer functions ============
create or replace function public.get_table_context(_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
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
end $$;

create or replace function public.place_order(_token text, _items jsonb, _payment_preference text, _notes text default null, _customer_name text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare t public.tables; r public.restaurants; s public.restaurant_settings; it jsonb; m public.menu_items;
  v_name text; v_price numeric; v_variant text; v_addons jsonb; v_addon_total numeric; v_qty int;
  v_sub numeric := 0; v_prep int := 0; v_order public.orders; v_tax numeric; v_svc numeric;
begin
  select tb.* into t from public.table_qr_tokens q join public.tables tb on tb.id = q.table_id where q.token = _token and q.is_active;
  if not found then raise exception 'This QR code is no longer valid. Please ask our staff for help.'; end if;
  select * into r from public.restaurants where id = 1;
  select * into s from public.restaurant_settings where id = 1;
  if not r.is_open or not s.qr_ordering_enabled then raise exception 'Ordering is closed right now. Please ask our staff for help.'; end if;
  if _payment_preference is null or _payment_preference not in ('online','cash_counter','cash_waiter') then raise exception 'Please choose how you would like to pay.'; end if;
  if _payment_preference = 'online' and not s.online_payment_enabled then raise exception 'Online payment is not available right now.'; end if;
  if _payment_preference <> 'online' and not s.cash_enabled then raise exception 'Cash payment is not available right now.'; end if;
  if _items is null or jsonb_typeof(_items) <> 'array' or jsonb_array_length(_items) = 0 then raise exception 'Your cart is empty.'; end if;
  if jsonb_array_length(_items) > 60 then raise exception 'Too many items in one order.'; end if;

  insert into public.orders (table_id, table_number, payment_preference, notes, customer_name)
  values (t.id, t.number, _payment_preference, nullif(left(trim(coalesce(_notes, '')), 500), ''), nullif(left(trim(coalesce(_customer_name, '')), 80), ''))
  returning * into v_order;

  for it in select * from jsonb_array_elements(_items) loop
    v_qty := coalesce((it->>'quantity')::int, 0);
    if v_qty < 1 or v_qty > 50 then raise exception 'Invalid quantity.'; end if;
    select mi.* into m from public.menu_items mi join public.menu_categories c on c.id = mi.category_id
    where mi.id = (it->>'menu_item_id')::uuid and mi.is_available and mi.in_stock and c.is_active;
    if not found then
      select name into v_name from public.menu_items where id = (it->>'menu_item_id')::uuid;
      raise exception '% is currently unavailable. Please remove it from your cart.', coalesce(v_name, 'An item');
    end if;
    v_price := m.price; v_variant := null;
    if (it->>'variant_id') is not null then
      select name, price into v_variant, v_price from public.menu_item_variants where id = (it->>'variant_id')::uuid and menu_item_id = m.id;
      if not found then raise exception 'That option for % is no longer available.', m.name; end if;
    elsif exists (select 1 from public.menu_item_variants where menu_item_id = m.id) then
      raise exception 'Please choose an option for %.', m.name;
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('name', a.name, 'price', a.price)), '[]'::jsonb), coalesce(sum(a.price), 0)
      into v_addons, v_addon_total
    from public.menu_addons a
    where a.menu_item_id = m.id and a.id::text in (
      select x from jsonb_array_elements_text(case when jsonb_typeof(it->'addon_ids') = 'array' then it->'addon_ids' else '[]'::jsonb end) x);
    insert into public.order_items (order_id, menu_item_id, name, variant_name, addons, unit_price, quantity, notes)
    values (v_order.id, m.id, m.name, v_variant, v_addons, v_price + v_addon_total, v_qty, nullif(left(trim(coalesce(it->>'notes', '')), 300), ''));
    v_sub := v_sub + (v_price + v_addon_total) * v_qty;
    v_prep := greatest(v_prep, m.prep_minutes);
  end loop;

  v_tax := round(v_sub * s.tax_percent / 100, 2);
  v_svc := round(v_sub * s.service_charge_percent / 100, 2);
  update public.orders set subtotal = v_sub, tax_amount = v_tax, service_charge = v_svc, total = v_sub + v_tax + v_svc,
    est_minutes = case when v_prep > 0 then v_prep else s.default_prep_minutes end
  where id = v_order.id;
  insert into public.order_status_history (order_id, status, actor_name) values (v_order.id, 'pending', 'Customer');
  update public.tables set status = 'order_pending' where id = t.id and status in ('available','occupied','cleaning');
  if s.auto_confirm_orders then
    perform public._apply_order_status(v_order.id, 'confirmed', null, null, 'Auto-confirmed');
  end if;
  return jsonb_build_object('order_token', v_order.public_token, 'order_number', v_order.order_number);
end $$;

create or replace function public.get_order(_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'token', o.public_token, 'table_number', o.table_number, 'status', o.status,
    'payment_preference', o.payment_preference, 'subtotal', o.subtotal, 'tax_amount', o.tax_amount,
    'service_charge', o.service_charge, 'total', o.total, 'notes', o.notes, 'est_minutes', o.est_minutes,
    'cancel_reason', o.cancel_reason, 'created_at', o.created_at, 'updated_at', o.updated_at,
    'bill_token', (select b.public_token from public.bills b where b.id = o.bill_id),
    'bill_status', (select b.payment_status from public.bills b where b.id = o.bill_id),
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'variant_name', i.variant_name, 'addons', i.addons, 'unit_price', i.unit_price, 'quantity', i.quantity, 'notes', i.notes) order by i.created_at)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'history', coalesce((select jsonb_agg(jsonb_build_object('status', h.status, 'note', h.note, 'created_at', h.created_at) order by h.created_at)
      from public.order_status_history h where h.order_id = o.id), '[]'::jsonb))
  from public.orders o where o.public_token = _token
$$;

create or replace function public.call_waiter(_token text, _type text, _note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t public.tables; v_id uuid;
begin
  select tb.* into t from public.table_qr_tokens q join public.tables tb on tb.id = q.table_id where q.token = _token and q.is_active;
  if not found then raise exception 'This QR code is no longer valid. Please ask our staff for help.'; end if;
  if _type is null or _type not in ('assistance','water','extra_plates','cutlery','menu_help','request_bill','other') then raise exception 'Unknown request.'; end if;
  select id into v_id from public.waiter_requests where table_id = t.id and request_type = _type and status <> 'completed';
  if found then return jsonb_build_object('id', v_id, 'duplicate', true); end if;
  insert into public.waiter_requests (table_id, table_number, request_type, note)
  values (t.id, t.number, _type, nullif(left(trim(coalesce(_note, '')), 300), '')) returning id into v_id;
  return jsonb_build_object('id', v_id, 'duplicate', false);
end $$;

create or replace function public._recalc_bill(_bill_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.bills b set
    subtotal = x.sub, tax_amount = x.tax, service_charge = x.svc,
    total = greatest(x.sub + x.tax + x.svc - b.discount, 0)
  from (select coalesce(sum(subtotal), 0) sub, coalesce(sum(tax_amount), 0) tax, coalesce(sum(service_charge), 0) svc
        from public.orders where bill_id = _bill_id and status <> 'cancelled') x
  where b.id = _bill_id;
end $$;

create or replace function public._create_bill_for_table(_table_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare t public.tables; b public.bills; v_ids uuid[];
begin
  select * into t from public.tables where id = _table_id;
  if not found then raise exception 'Table not found.'; end if;
  select * into b from public.bills where table_id = t.id and payment_status in ('unpaid','pending','failed') order by created_at desc limit 1;
  select array_agg(id) into v_ids from public.orders
  where table_id = t.id and bill_id is null and status in ('confirmed','preparing','ready','served','completed') and created_at > now() - interval '24 hours';
  if b.id is null then
    if v_ids is null then raise exception 'There are no confirmed orders to bill yet.'; end if;
    insert into public.bills (table_id, table_number) values (t.id, t.number) returning * into b;
  end if;
  if v_ids is not null then update public.orders set bill_id = b.id where id = any(v_ids); end if;
  perform public._recalc_bill(b.id);
  update public.tables set status = 'bill_requested' where id = t.id and status <> 'payment_pending';
  insert into public.waiter_requests (table_id, table_number, request_type)
  select t.id, t.number, 'request_bill'
  where not exists (select 1 from public.waiter_requests where table_id = t.id and request_type = 'request_bill' and status <> 'completed');
  return b.public_token;
end $$;

create or replace function public.request_bill(_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_table uuid;
begin
  select q.table_id into v_table from public.table_qr_tokens q where q.token = _token and q.is_active;
  if not found then raise exception 'This QR code is no longer valid. Please ask our staff for help.'; end if;
  return jsonb_build_object('bill_token', public._create_bill_for_table(v_table));
end $$;

create or replace function public.request_bill_by_order(_order_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_table uuid;
begin
  select table_id into v_table from public.orders where public_token = _order_token;
  if v_table is null then raise exception 'Order not found.'; end if;
  return jsonb_build_object('bill_token', public._create_bill_for_table(v_table));
end $$;

create or replace function public.get_bill(_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'bill_number', b.bill_number, 'token', b.public_token, 'table_number', b.table_number,
    'subtotal', b.subtotal, 'tax_amount', b.tax_amount, 'service_charge', b.service_charge, 'discount', b.discount, 'total', b.total,
    'payment_status', b.payment_status, 'payment_method', b.payment_method, 'paid_at', b.paid_at, 'created_at', b.created_at,
    'tax_percent', s.tax_percent, 'service_charge_percent', s.service_charge_percent,
    'cash_enabled', s.cash_enabled, 'online_payment_enabled', s.online_payment_enabled,
    'google_review_url', s.google_review_url,
    'restaurant', jsonb_build_object('name', r.name, 'tagline', r.tagline, 'address', r.address, 'phone', r.phone, 'email', r.email, 'gstin', r.gstin),
    'transaction_reference', (select p.reference from public.payment_transactions p where p.bill_id = b.id and p.status = 'paid' order by p.created_at desc limit 1),
    'feedback_submitted', exists (select 1 from public.feedback f where f.bill_id = b.id),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object('order_number', o.order_number, 'status', o.status,
        'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'variant_name', i.variant_name, 'addons', i.addons, 'unit_price', i.unit_price, 'quantity', i.quantity) order by i.created_at)
          from public.order_items i where i.order_id = o.id), '[]'::jsonb)) order by o.created_at)
      from public.orders o where o.bill_id = b.id and o.status <> 'cancelled'), '[]'::jsonb))
  from public.bills b, public.restaurants r, public.restaurant_settings s
  where b.public_token = _token and r.id = 1 and s.id = 1
$$;

create or replace function public.choose_bill_payment(_token text, _method text) returns void
language plpgsql security definer set search_path = public as $$
declare b public.bills; s public.restaurant_settings;
begin
  select * into b from public.bills where public_token = _token for update;
  if not found then raise exception 'Bill not found.'; end if;
  if b.payment_status in ('paid','refunded') then raise exception 'This bill is already settled.'; end if;
  if _method is null or _method not in ('cash_counter','cash_waiter') then raise exception 'Unknown payment method.'; end if;
  select * into s from public.restaurant_settings where id = 1;
  if not s.cash_enabled then raise exception 'Cash payment is not available right now.'; end if;
  update public.bills set payment_method = _method, payment_status = 'pending' where id = b.id;
  update public.tables set status = 'payment_pending' where id = b.table_id;
end $$;

create or replace function public._mark_bill_paid(_bill_id uuid, _method text, _provider text, _provider_order_id text, _provider_payment_id text, _actor text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.bills; o record;
begin
  select * into b from public.bills where id = _bill_id for update;
  if not found then raise exception 'Bill not found.'; end if;
  if b.payment_status = 'paid' then return; end if;
  update public.bills set payment_status = 'paid', payment_method = coalesce(_method, payment_method), paid_at = now(), confirmed_by_name = _actor where id = b.id;
  if _provider = 'cash' then
    insert into public.payment_transactions (bill_id, provider, amount, status, note)
    values (b.id, 'cash', b.total, 'paid', 'Cash collected by ' || coalesce(_actor, 'staff'));
  else
    update public.payment_transactions set status = 'paid', provider_payment_id = _provider_payment_id, updated_at = now()
    where bill_id = b.id and provider = _provider and provider_order_id = _provider_order_id;
    if not found then
      insert into public.payment_transactions (bill_id, provider, provider_order_id, provider_payment_id, amount, status)
      values (b.id, _provider, _provider_order_id, _provider_payment_id, b.total, 'paid');
    end if;
  end if;
  for o in select id from public.orders where bill_id = b.id and status = 'served' loop
    perform public._apply_order_status(o.id, 'completed', null, null, coalesce(_actor, 'System'));
  end loop;
  update public.tables set status = 'cleaning' where id = b.table_id;
  update public.waiter_requests set status = 'completed', handled_by_name = coalesce(handled_by_name, _actor)
  where table_id = b.table_id and request_type = 'request_bill' and status <> 'completed';
end $$;

create or replace function public.staff_confirm_cash_payment(_bill_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b public.bills;
begin
  if not public.has_any_role('{owner,manager,cashier,waiter}') then raise exception 'You are not allowed to do this.'; end if;
  select * into b from public.bills where id = _bill_id;
  if not found then raise exception 'Bill not found.'; end if;
  perform public._mark_bill_paid(_bill_id, coalesce(case when b.payment_method = 'online' then null else b.payment_method end, 'cash_counter'), 'cash', null, null, public.actor_name());
end $$;

create or replace function public.staff_apply_discount(_bill_id uuid, _amount numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_any_role('{owner,manager}') then raise exception 'You are not allowed to do this.'; end if;
  if _amount is null or _amount < 0 then raise exception 'Invalid discount.'; end if;
  update public.bills set discount = _amount where id = _bill_id and payment_status not in ('paid','refunded');
  if not found then raise exception 'This bill can no longer be changed.'; end if;
  perform public._recalc_bill(_bill_id);
end $$;

create or replace function public.staff_generate_bill(_table_id uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_any_role('{owner,manager,cashier,waiter}') then raise exception 'You are not allowed to do this.'; end if;
  return public._create_bill_for_table(_table_id);
end $$;

create or replace function public.submit_feedback(_bill_token text, _overall int, _food int, _service int, _ambience int, _comment text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b public.bills;
begin
  select * into b from public.bills where public_token = _bill_token;
  if not found then raise exception 'Bill not found.'; end if;
  if b.payment_status <> 'paid' then raise exception 'Feedback opens once the bill is settled.'; end if;
  if _overall is null or _overall not between 1 and 5 then raise exception 'Please choose a rating.'; end if;
  insert into public.feedback (bill_id, table_number, overall, food, service, ambience, comment)
  values (b.id, b.table_number, _overall,
    case when _food between 1 and 5 then _food end,
    case when _service between 1 and 5 then _service end,
    case when _ambience between 1 and 5 then _ambience end,
    nullif(left(trim(coalesce(_comment, '')), 1000), ''))
  on conflict (bill_id) do nothing;
  return jsonb_build_object('google_review_url', (select google_review_url from public.restaurant_settings where id = 1));
end $$;

-- ============ staff operations ============
create or replace function public.staff_adjust_stock(_item_id uuid, _type text, _quantity numeric, _unit_cost numeric default null, _supplier text default null, _note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare i public.inventory_items; v_new numeric; v_delta numeric;
begin
  if not public.has_any_role('{owner,manager}') then raise exception 'You are not allowed to do this.'; end if;
  if _type is null or _type not in ('purchase','add','reduce','adjust') then raise exception 'Unknown stock change.'; end if;
  if _quantity is null or _quantity < 0 then raise exception 'Quantity must be zero or more.'; end if;
  select * into i from public.inventory_items where id = _item_id for update;
  if not found then raise exception 'Ingredient not found.'; end if;
  v_new := case _type when 'reduce' then greatest(i.current_stock - _quantity, 0) when 'adjust' then _quantity else i.current_stock + _quantity end;
  v_delta := v_new - i.current_stock;
  update public.inventory_items set current_stock = v_new,
    purchase_price = case when _type = 'purchase' and _unit_cost is not null then _unit_cost else purchase_price end,
    supplier = case when _type = 'purchase' and coalesce(_supplier, '') <> '' then _supplier else supplier end
  where id = i.id;
  insert into public.inventory_transactions (inventory_item_id, type, quantity, balance_after, unit_cost, supplier, note, actor_name)
  values (i.id, _type, v_delta, v_new, _unit_cost, nullif(_supplier, ''), nullif(left(coalesce(_note, ''), 300), ''), public.actor_name());
end $$;

create or replace function public.staff_clock(_staff_id uuid, _action text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.has_any_role('{owner,manager}') or exists (select 1 from public.staff_members where id = _staff_id and user_id = auth.uid())) then
    raise exception 'You are not allowed to do this.';
  end if;
  if _action = 'in' then
    if exists (select 1 from public.staff_attendance where staff_id = _staff_id and clock_out is null) then raise exception 'Already clocked in.'; end if;
    insert into public.staff_attendance (staff_id) values (_staff_id);
  elsif _action = 'out' then
    update public.staff_attendance set clock_out = now() where staff_id = _staff_id and clock_out is null;
    if not found then raise exception 'Not clocked in.'; end if;
  else
    raise exception 'Unknown action.';
  end if;
end $$;

create or replace function public.staff_regenerate_qr(_table_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_token text;
begin
  if not public.has_any_role('{owner,manager}') then raise exception 'You are not allowed to do this.'; end if;
  update public.table_qr_tokens set is_active = false where table_id = _table_id and is_active;
  insert into public.table_qr_tokens (table_id) values (_table_id) returning token into v_token;
  return v_token;
end $$;

create or replace function public.clear_sample_data() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_any_role('{owner}') then raise exception 'Only the owner can do this.'; end if;
  delete from public.orders where is_sample;
  delete from public.bills where is_sample;
  delete from public.feedback where is_sample;
  delete from public.waiter_requests where is_sample;
  delete from public.staff_members where is_sample;
  update public.tables set status = 'available' where not exists (
    select 1 from public.orders o where o.table_id = tables.id and o.status in ('pending','confirmed','preparing','ready','served'));
end $$;

-- ============ function privileges ============
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prokind = 'f' loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;
grant execute on function public.get_table_context(text), public.place_order(text, jsonb, text, text, text), public.get_order(text),
  public.call_waiter(text, text, text), public.request_bill(text), public.request_bill_by_order(text), public.get_bill(text),
  public.choose_bill_payment(text, text), public.submit_feedback(text, int, int, int, int, text) to anon, authenticated;
grant execute on function public.has_role(uuid, public.app_role), public.has_any_role(public.app_role[]), public.actor_name(),
  public.staff_set_order_status(uuid, text, text), public.staff_toggle_item_prepared(uuid, boolean), public.staff_assign_kitchen(uuid, uuid),
  public.staff_confirm_cash_payment(uuid), public.staff_apply_discount(uuid, numeric), public.staff_generate_bill(uuid),
  public.staff_adjust_stock(uuid, text, numeric, numeric, text, text), public.staff_clock(uuid, text), public.staff_regenerate_qr(uuid),
  public.clear_sample_data() to authenticated;

-- ============ grants & RLS ============
grant select on public.restaurants, public.menu_categories, public.menu_items, public.menu_item_variants, public.menu_addons to anon;
grant select, insert, update, delete on public.profiles, public.restaurants, public.restaurant_settings, public.staff_members, public.staff_attendance,
  public.tables, public.table_qr_tokens, public.menu_categories, public.menu_items, public.menu_item_variants, public.menu_addons,
  public.bills, public.orders, public.order_items, public.order_status_history, public.waiter_requests, public.payment_transactions,
  public.feedback, public.inventory_items, public.inventory_transactions, public.recipe_ingredients to authenticated;
grant select on public.user_roles to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_settings enable row level security;
alter table public.staff_members enable row level security;
alter table public.staff_attendance enable row level security;
alter table public.tables enable row level security;
alter table public.table_qr_tokens enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.menu_item_variants enable row level security;
alter table public.menu_addons enable row level security;
alter table public.bills enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.waiter_requests enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.feedback enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.recipe_ingredients enable row level security;

create policy "own profile or admins read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_any_role('{owner,manager}')));
create policy "own profile update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own roles or owner read" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_any_role('{owner}')));

create policy "anyone reads restaurant" on public.restaurants for select to anon, authenticated using (true);
create policy "owner updates restaurant" on public.restaurants for update to authenticated
  using ((select public.has_any_role('{owner,manager}'))) with check ((select public.has_any_role('{owner,manager}')));

create policy "staff read settings" on public.restaurant_settings for select to authenticated
  using ((select public.has_any_role('{owner,manager,kitchen,waiter,cashier}')));
create policy "owner updates settings" on public.restaurant_settings for update to authenticated
  using ((select public.has_any_role('{owner}'))) with check ((select public.has_any_role('{owner}')));

do $$
declare t text;
begin
  -- public-read, admin-write tables
  foreach t in array array['menu_categories','menu_items','menu_item_variants','menu_addons'] loop
    execute format('create policy "anyone reads" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "admins insert" on public.%I for insert to authenticated with check ((select public.has_any_role(''{owner,manager}'')))', t);
    execute format('create policy "admins update" on public.%I for update to authenticated using ((select public.has_any_role(''{owner,manager}''))) with check ((select public.has_any_role(''{owner,manager}'')))', t);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using ((select public.has_any_role(''{owner,manager}'')))', t);
  end loop;
  -- staff-read tables
  foreach t in array array['staff_members','staff_attendance','tables','orders','order_items','order_status_history','waiter_requests','recipe_ingredients'] loop
    execute format('create policy "staff read" on public.%I for select to authenticated using ((select public.has_any_role(''{owner,manager,kitchen,waiter,cashier}'')))', t);
  end loop;
  -- admin-write tables
  foreach t in array array['staff_members','recipe_ingredients','inventory_items'] loop
    execute format('create policy "admins insert" on public.%I for insert to authenticated with check ((select public.has_any_role(''{owner,manager}'')))', t);
    execute format('create policy "admins update" on public.%I for update to authenticated using ((select public.has_any_role(''{owner,manager}''))) with check ((select public.has_any_role(''{owner,manager}'')))', t);
    execute format('create policy "admins delete" on public.%I for delete to authenticated using ((select public.has_any_role(''{owner,manager}'')))', t);
  end loop;
end $$;

create policy "admins insert" on public.tables for insert to authenticated with check ((select public.has_any_role('{owner,manager}')));
create policy "admins delete" on public.tables for delete to authenticated using ((select public.has_any_role('{owner,manager}')));
create policy "floor staff update" on public.tables for update to authenticated
  using ((select public.has_any_role('{owner,manager,waiter,cashier}'))) with check ((select public.has_any_role('{owner,manager,waiter,cashier}')));

create policy "admins manage qr" on public.table_qr_tokens for all to authenticated
  using ((select public.has_any_role('{owner,manager}'))) with check ((select public.has_any_role('{owner,manager}')));

create policy "floor staff update" on public.waiter_requests for update to authenticated
  using ((select public.has_any_role('{owner,manager,waiter,cashier}'))) with check ((select public.has_any_role('{owner,manager,waiter,cashier}')));

create policy "floor staff read" on public.bills for select to authenticated using ((select public.has_any_role('{owner,manager,waiter,cashier}')));
create policy "floor staff read" on public.payment_transactions for select to authenticated using ((select public.has_any_role('{owner,manager,waiter,cashier}')));
create policy "admins read" on public.feedback for select to authenticated using ((select public.has_any_role('{owner,manager}')));
create policy "kitchen and admins read" on public.inventory_items for select to authenticated using ((select public.has_any_role('{owner,manager,kitchen}')));
create policy "admins read" on public.inventory_transactions for select to authenticated using ((select public.has_any_role('{owner,manager}')));

-- menu image uploads
create policy "admins upload menu images" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-images' and (select public.has_any_role('{owner,manager}')));
create policy "admins update menu images" on storage.objects for update to authenticated
  using (bucket_id = 'menu-images' and (select public.has_any_role('{owner,manager}')));
create policy "admins delete menu images" on storage.objects for delete to authenticated
  using (bucket_id = 'menu-images' and (select public.has_any_role('{owner,manager}')));

-- ============ realtime ============
alter publication supabase_realtime add table public.orders, public.order_items, public.waiter_requests, public.tables, public.bills, public.menu_items, public.inventory_items, public.staff_attendance;

-- ============ seed (sample data) ============
insert into public.restaurants (id, address, phone, email, gstin, business_hours)
values (1, 'Sample address: 12 MG Road, Jaipur, Rajasthan 302001', '+91 98765 43210', 'hello@mahaveerkitchen.example', '08ABCDE1234F1Z5', 'Open every day, 11:00 AM to 11:00 PM');
insert into public.restaurant_settings (id, wifi_ssid, wifi_password) values (1, 'MahaveerKitchen_Guest', 'pureveg2026');

insert into public.staff_members (name, phone, email, role, shift_start, shift_end, is_sample) values
  ('Rakesh Sharma', '+91 90000 00001', 'rakesh@sample.invalid', 'manager', '10:00', '22:00', true),
  ('Suresh Patel', '+91 90000 00002', 'suresh@sample.invalid', 'chef', '10:00', '22:00', true),
  ('Anita Verma', '+91 90000 00003', 'anita@sample.invalid', 'kitchen_assistant', '11:00', '23:00', true),
  ('Vikram Singh', '+91 90000 00004', 'vikram@sample.invalid', 'waiter', '11:00', '23:00', true),
  ('Pooja Jain', '+91 90000 00005', 'pooja@sample.invalid', 'cashier', '11:00', '23:00', true);
insert into public.staff_attendance (staff_id, clock_in)
  select id, now() - interval '3 hours' from public.staff_members where name in ('Suresh Patel', 'Vikram Singh', 'Pooja Jain');

insert into public.tables (number, capacity, waiter_id)
  select n, case when n % 5 = 0 then 8 when n % 3 = 0 then 6 when n % 2 = 0 then 4 else 2 end,
    (select id from public.staff_members where name = 'Vikram Singh')
  from generate_series(1, 15) n;

insert into public.menu_categories (name, sort_order) values
  ('Starters', 1), ('Soups', 2), ('North Indian Main Course', 3), ('Indian Breads', 4), ('Rice & Pulao', 5),
  ('Chinese', 6), ('South Indian', 7), ('Beverages', 8), ('Desserts & Sweets', 9);

insert into public.menu_items (category_id, name, description, price, prep_minutes, is_bestseller, is_special, sort_order)
select c.id, v.name, v.descr, v.price, v.prep, v.best, v.special, v.ord
from (values
  (1,'Paneer Tikka','Chargrilled cottage cheese marinated in hung curd and tandoori spices.',260,15,true,false,1),
  (1,'Hara Bhara Kebab','Spinach, green pea and potato patties, pan-seared until crisp.',210,12,false,false,2),
  (1,'Veg Seekh Kebab','Minced vegetable skewers with fresh herbs, finished in the tandoor.',230,15,false,false,3),
  (1,'Crispy Corn','Golden fried corn kernels tossed with pepper, onion and coriander.',190,10,false,false,4),
  (1,'Veg Manchurian Dry','Vegetable dumplings wok-tossed in a garlic soy glaze.',200,12,false,false,5),
  (1,'Chilli Paneer','Crisp paneer cubes with capsicum, onion and green chilli.',240,12,false,false,6),
  (1,'Spring Rolls','Crunchy rolls filled with seasoned cabbage, carrot and noodles.',180,12,false,false,7),
  (2,'Tomato Soup','Slow-simmered tomato soup with cream and buttered croutons.',120,8,false,false,1),
  (2,'Sweet Corn Soup','Comforting corn and vegetable soup, lightly seasoned.',130,8,false,false,2),
  (2,'Hot and Sour Soup','Peppery, tangy broth with finely chopped vegetables.',130,8,false,false,3),
  (2,'Manchow Soup','Spicy garlic soup topped with crispy fried noodles.',140,8,false,false,4),
  (2,'Cream of Mushroom Soup','Velvety mushroom soup with a hint of thyme.',150,10,false,false,5),
  (3,'Paneer Butter Masala','Soft paneer in a silky tomato, butter and cashew gravy.',240,15,true,false,1),
  (3,'Shahi Paneer','Paneer in a rich, mildly sweet cream and saffron gravy.',250,15,false,false,2),
  (3,'Kadai Paneer','Paneer and peppers tossed with freshly ground kadai masala.',245,15,false,false,3),
  (3,'Palak Paneer','Paneer in a smooth spinach gravy tempered with garlic.',230,15,false,false,4),
  (3,'Dal Makhani','Black lentils slow-cooked overnight with butter and cream.',210,15,true,false,5),
  (3,'Dal Tadka','Yellow lentils with a smoky ghee, cumin and garlic tempering.',170,12,false,false,6),
  (3,'Veg Kolhapuri','Mixed vegetables in a bold, spicy Kolhapuri masala.',210,15,false,false,7),
  (3,'Mix Veg','Seasonal vegetables in a homestyle onion-tomato masala.',190,15,false,false,8),
  (3,'Malai Kofta','Paneer and potato dumplings in a creamy cashew gravy.',255,18,false,true,9),
  (3,'Chole Masala','Punjabi chickpeas simmered with tea-infused whole spices.',180,12,false,false,10),
  (4,'Butter Roti','Whole wheat flatbread brushed with butter.',25,5,false,false,1),
  (4,'Tandoori Roti','Whole wheat flatbread baked in the clay oven.',20,5,false,false,2),
  (4,'Plain Naan','Soft leavened bread from the tandoor.',40,6,false,false,3),
  (4,'Butter Naan','Fluffy tandoor-baked naan finished with butter.',50,6,true,false,4),
  (4,'Garlic Naan','Naan topped with chopped garlic and coriander.',60,6,false,false,5),
  (4,'Laccha Paratha','Flaky, layered whole wheat paratha.',50,6,false,false,6),
  (4,'Missi Roti','Gram flour flatbread with ajwain and spices.',40,6,false,false,7),
  (5,'Steam Rice','Plain steamed basmati rice.',110,8,false,false,1),
  (5,'Jeera Rice','Basmati rice tempered with cumin and ghee.',130,8,false,false,2),
  (5,'Veg Pulao','Fragrant basmati with garden vegetables and whole spices.',160,12,false,false,3),
  (5,'Kashmiri Pulao','Mildly sweet saffron rice with dry fruits.',190,12,false,false,4),
  (5,'Peas Pulao','Basmati rice cooked with green peas and cumin.',150,10,false,false,5),
  (5,'Veg Biryani','Layered basmati and vegetables, dum-cooked with saffron. Served with raita.',220,18,true,false,6),
  (5,'Paneer Biryani','Dum biryani with marinated paneer. Served with raita.',250,18,false,false,7),
  (6,'Veg Hakka Noodles','Wok-tossed noodles with crunchy vegetables.',180,12,true,false,1),
  (6,'Schezwan Noodles','Noodles tossed in fiery house-made schezwan sauce.',190,12,false,false,2),
  (6,'Veg Fried Rice','Wok-fried rice with spring onion and vegetables.',180,12,false,false,3),
  (6,'Schezwan Fried Rice','Spicy fried rice with schezwan sauce.',190,12,false,false,4),
  (6,'Veg Manchurian Gravy','Vegetable dumplings in a tangy soy-garlic gravy.',210,14,false,false,5),
  (6,'Chilli Paneer Gravy','Paneer and peppers in a spicy Indo-Chinese gravy.',250,14,false,false,6),
  (6,'Triple Schezwan Rice','Rice and noodles with schezwan gravy and crispy noodles.',240,16,false,false,7),
  (7,'Plain Dosa','Crisp rice and lentil crepe with sambhar and chutneys.',110,10,false,false,1),
  (7,'Masala Dosa','Golden dosa filled with spiced potato masala.',140,12,true,false,2),
  (7,'Mysore Masala Dosa','Dosa spread with red chutney and potato masala.',160,12,false,false,3),
  (7,'Idli Sambhar','Steamed rice cakes with sambhar and coconut chutney.',100,8,false,false,4),
  (7,'Medu Vada','Crisp lentil doughnuts with sambhar and chutney.',110,10,false,false,5),
  (7,'Uttapam','Thick rice pancake topped with onion, tomato and chilli.',140,12,false,false,6),
  (8,'Fresh Lime Soda','Fresh lime with soda. Sweet, salted or mixed.',70,4,false,false,1),
  (8,'Masala Chaas','Spiced buttermilk with roasted cumin and mint.',60,4,false,false,2),
  (8,'Sweet Lassi','Thick churned yoghurt, lightly sweetened.',90,5,false,false,3),
  (8,'Mango Lassi','Creamy yoghurt blended with Alphonso mango pulp.',110,5,true,false,4),
  (8,'Cold Coffee','Chilled blended coffee with milk and ice cream.',120,5,false,false,5),
  (8,'Fresh Juice','Freshly pressed seasonal fruit juice.',110,6,false,false,6),
  (8,'Tea','Masala chai brewed with ginger and cardamom.',30,5,false,false,7),
  (8,'Coffee','Hot filter-style milk coffee.',40,5,false,false,8),
  (8,'Soft Drinks','Chilled aerated drink.',40,2,false,false,9),
  (9,'Gulab Jamun','Warm milk dumplings in rose-cardamom syrup (2 pieces).',80,5,true,false,1),
  (9,'Rasmalai','Soft cottage cheese discs in saffron milk (2 pieces).',110,5,false,false,2),
  (9,'Moong Dal Halwa','Slow-roasted lentil halwa with ghee and nuts.',130,8,false,false,3),
  (9,'Gajar Halwa','Carrot pudding simmered in milk, topped with nuts.',120,8,false,false,4),
  (9,'Kulfi','Traditional dense Indian ice cream.',90,3,false,false,5),
  (9,'Ice Cream','Two scoops of classic ice cream.',90,3,false,false,6),
  (9,'Kesar Pista Rabdi','Thickened saffron milk with pistachio.',140,5,false,true,7)
) as v(cat, name, descr, price, prep, best, special, ord)
join public.menu_categories c on c.sort_order = v.cat;

insert into public.menu_item_variants (menu_item_id, name, price, sort_order)
select m.id, v.vname, v.price, v.ord from (values
  ('Dal Makhani','Half',130,1),('Dal Makhani','Full',210,2),
  ('Fresh Juice','Orange',110,1),('Fresh Juice','Watermelon',100,2),('Fresh Juice','Pineapple',120,3),
  ('Soft Drinks','Cola',40,1),('Soft Drinks','Lemon',40,2),('Soft Drinks','Orange',40,3),
  ('Ice Cream','Vanilla',90,1),('Ice Cream','Chocolate',100,2),('Ice Cream','Mango',100,3),
  ('Fresh Lime Soda','Sweet',70,1),('Fresh Lime Soda','Salted',70,2),('Fresh Lime Soda','Mixed',70,3)
) as v(item, vname, price, ord) join public.menu_items m on m.name = v.item;

insert into public.menu_addons (menu_item_id, name, price, sort_order)
select m.id, v.aname, v.price, v.ord from (values
  ('Paneer Butter Masala','Extra Paneer',60,1),('Paneer Butter Masala','Extra Butter',20,2),
  ('Shahi Paneer','Extra Paneer',60,1),('Kadai Paneer','Extra Paneer',60,1),('Palak Paneer','Extra Paneer',60,1),
  ('Masala Dosa','Extra Cheese',40,1),('Masala Dosa','Extra Sambhar',20,2),
  ('Mysore Masala Dosa','Extra Cheese',40,1),('Plain Dosa','Extra Sambhar',20,1),
  ('Veg Biryani','Extra Raita',30,1),('Paneer Biryani','Extra Raita',30,1),
  ('Butter Naan','Extra Butter',10,1),('Garlic Naan','Cheese Stuffing',40,1),
  ('Gulab Jamun','With Vanilla Ice Cream',40,1),('Veg Hakka Noodles','Extra Schezwan Sauce',20,1)
) as v(item, aname, price, ord) join public.menu_items m on m.name = v.item;

insert into public.inventory_items (name, sku, unit, current_stock, min_stock, purchase_price, supplier, is_sample) values
  ('Paneer','ING-PAN','Kg',12,3,320,'Shree Dairy',true),
  ('Tomato','ING-TOM','Kg',25,6,40,'Fresh Farm Vegetables',true),
  ('Onion','ING-ONI','Kg',30,8,35,'Fresh Farm Vegetables',true),
  ('Potato','ING-POT','Kg',28,8,30,'Fresh Farm Vegetables',true),
  ('Rice','ING-RIC','Kg',40,10,95,'Annapurna Traders',true),
  ('Cooking Oil','ING-OIL','Litre',18,5,150,'Annapurna Traders',true),
  ('Flour','ING-FLO','Kg',35,10,42,'Annapurna Traders',true),
  ('Cheese','ING-CHE','Kg',1.5,2,480,'Shree Dairy',true),
  ('Butter','ING-BUT','Kg',6,2,520,'Shree Dairy',true),
  ('Milk','ING-MIL','Litre',20,6,62,'Shree Dairy',true);

insert into public.inventory_transactions (inventory_item_id, type, quantity, balance_after, unit_cost, supplier, note, actor_name)
select id, 'purchase', current_stock, current_stock, purchase_price, supplier, 'Sample opening stock', 'Sample data' from public.inventory_items;

insert into public.recipe_ingredients (menu_item_id, inventory_item_id, quantity)
select m.id, i.id, v.qty from (values
  ('Paneer Tikka','Paneer',0.18),('Chilli Paneer','Paneer',0.15),
  ('Paneer Butter Masala','Paneer',0.15),('Paneer Butter Masala','Tomato',0.10),('Paneer Butter Masala','Butter',0.03),
  ('Shahi Paneer','Paneer',0.15),('Kadai Paneer','Paneer',0.15),('Palak Paneer','Paneer',0.15),
  ('Chilli Paneer Gravy','Paneer',0.15),('Paneer Biryani','Paneer',0.10),('Paneer Biryani','Rice',0.15),
  ('Veg Biryani','Rice',0.15),('Jeera Rice','Rice',0.12),('Steam Rice','Rice',0.12),
  ('Butter Naan','Flour',0.08),('Butter Naan','Butter',0.01),('Plain Naan','Flour',0.08),('Garlic Naan','Flour',0.08),
  ('Masala Dosa','Potato',0.10),('Tomato Soup','Tomato',0.15)
) as v(item, ing, qty) join public.menu_items m on m.name = v.item join public.inventory_items i on i.name = v.ing;

-- sample past orders (30 days) with settled bills
do $$
declare d int; n int; i int; oid uuid; bid uuid; tnum int; tid uuid; ts timestamptz; sub numeric; method text;
begin
  for d in 0..30 loop
    n := case when d = 0 then 5 else 6 + floor(random() * 9)::int end;
    for i in 1..n loop
      tnum := 1 + floor(random() * 15)::int;
      select id into tid from public.tables where number = tnum;
      if d = 0 then
        ts := now() - make_interval(mins => 50 + i * 35);
      else
        ts := date_trunc('day', now()) - make_interval(days => d) + make_interval(hours => 7 + floor(random() * 10)::int, mins => floor(random() * 60)::int);
      end if;
      method := (array['online','cash_counter','cash_waiter','online'])[1 + floor(random() * 4)::int];
      insert into public.orders (table_id, table_number, status, payment_preference, is_sample, stock_deducted, created_at, updated_at, confirmed_at, ready_at, served_at)
      values (tid, tnum, 'completed', method, true, true, ts, ts + interval '45 minutes', ts + interval '2 minutes', ts + interval '18 minutes', ts + interval '22 minutes')
      returning id into oid;
      insert into public.order_items (order_id, menu_item_id, name, unit_price, quantity, is_prepared)
      select oid, m.id, m.name, m.price, 1 + floor(random() * 2)::int, true
      from public.menu_items m order by random() limit 2 + floor(random() * 4)::int;
      select sum(unit_price * quantity) into sub from public.order_items where order_id = oid;
      insert into public.bills (table_id, table_number, subtotal, tax_amount, total, payment_status, payment_method, paid_at, is_sample, created_at)
      values (tid, tnum, sub, round(sub * 0.05, 2), sub + round(sub * 0.05, 2), 'paid', method, ts + interval '45 minutes', true, ts + interval '40 minutes')
      returning id into bid;
      update public.orders set subtotal = sub, tax_amount = round(sub * 0.05, 2), total = sub + round(sub * 0.05, 2), bill_id = bid, updated_at = ts + interval '45 minutes' where id = oid;
    end loop;
  end loop;
end $$;

-- sample active orders in different stages
do $$
declare cfg record; oid uuid; tid uuid; sub numeric;
begin
  for cfg in select * from (values (3,'pending',2,'order_pending'),(5,'confirmed',6,'food_preparing'),(7,'preparing',14,'food_preparing'),(9,'ready',22,'food_preparing'),(11,'served',40,'occupied')) as x(tnum, st, mins, tstatus) loop
    select id into tid from public.tables where number = cfg.tnum;
    insert into public.orders (table_id, table_number, status, payment_preference, is_sample, stock_deducted, est_minutes, created_at, confirmed_at)
    values (tid, cfg.tnum, cfg.st, 'cash_counter', true, true, 20, now() - make_interval(mins => cfg.mins),
      case when cfg.st <> 'pending' then now() - make_interval(mins => greatest(cfg.mins - 1, 0)) end)
    returning id into oid;
    insert into public.order_items (order_id, menu_item_id, name, unit_price, quantity)
    select oid, m.id, m.name, m.price, 1 + floor(random() * 2)::int from public.menu_items m
    where not exists (select 1 from public.menu_item_variants v where v.menu_item_id = m.id) order by random() limit 3;
    select sum(unit_price * quantity) into sub from public.order_items where order_id = oid;
    update public.orders set subtotal = sub, tax_amount = round(sub * 0.05, 2), total = sub + round(sub * 0.05, 2) where id = oid;
    insert into public.order_status_history (order_id, status, actor_name, created_at) values (oid, 'pending', 'Customer', now() - make_interval(mins => cfg.mins));
    if cfg.st <> 'pending' then
      insert into public.order_status_history (order_id, status, actor_name) values (oid, cfg.st, 'Sample data');
    end if;
    update public.tables set status = cfg.tstatus where id = tid;
  end loop;
end $$;

insert into public.waiter_requests (table_id, table_number, request_type, is_sample)
  select id, number, 'water', true from public.tables where number = 5;

insert into public.feedback (table_number, overall, food, service, ambience, comment, is_sample, created_at) values
  (4, 5, 5, 5, 4, 'Paneer butter masala was outstanding. Very quick service.', true, now() - interval '1 day'),
  (9, 4, 5, 4, 4, 'Loved the dosa. Slight wait for the bill.', true, now() - interval '2 days'),
  (2, 5, 5, 5, 5, 'Best pure veg place in the area. QR ordering is so easy.', true, now() - interval '3 days'),
  (12, 3, 4, 3, 4, 'Food was good but it was a busy evening and service was slow.', true, now() - interval '5 days'),
  (7, 5, 5, 4, 5, 'Dal makhani and garlic naan, perfect.', true, now() - interval '6 days'),
  (1, 4, 4, 4, 5, null, true, now() - interval '8 days');
