-- Kora Roastery & Bakehouse (Sindhu Bhavan Road, Ahmedabad)
-- Local demo schema with strict per-tenant RLS and idempotent RPCs.
-- Follows Postgres/Supabase best practices:
--   - RLS enabled on every table in exposed schema `public`
--   - Explicit TO clauses (never auth.role())
--   - Authorization via tenant_members table (never user_metadata)
--   - UPDATE policies include both USING and WITH CHECK
--   - Indexed foreign keys and tenant lookup columns
--   - SECURITY INVOKER functions/views by default

create extension if not exists pgcrypto;

-- 1. Tenants & Memberships
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  brand_name text not null,
  city text not null,
  state_code text not null default '24',
  gstin_demo text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.tenant_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null,
  role text not null check (role in ('member', 'barista', 'owner')),
  created_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create index if not exists idx_tenant_members_user on public.tenant_members(user_id);
create index if not exists idx_tenant_members_tenant on public.tenant_members(tenant_id);

-- Helper view for RLS checks (security_invoker = true)
create or replace view public.v_my_tenants
with (security_invoker = true) as
  select tenant_id, role
  from public.tenant_members
  where user_id = (select auth.uid());

-- 2. Bookings & Subscriptions
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  confirmation_id text not null unique,
  kind text not null check (kind in ('tasting-bar', 'cupping-flight')),
  booking_date date not null,
  slot_id text not null,
  party_size integer not null check (party_size between 1 and 8),
  guest_name text not null,
  guest_contact text not null,
  notes text not null default '',
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists idx_bookings_tenant_date on public.bookings(tenant_id, booking_date, slot_id);

create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  plan_code text not null,
  name text not null,
  description text not null default '',
  bag_weight_grams integer not null check (bag_weight_grams > 0),
  frequency text not null check (frequency in ('weekly', 'biweekly', 'monthly')),
  price_inr numeric(10, 2) not null check (price_inr > 0),
  status text not null default 'active' check (status in ('active', 'paused')),
  grind_profile text not null check (grind_profile in ('whole-bean', 'pour-over', 'espresso', 'aeropress')),
  next_dispatch_date date not null,
  updated_at timestamptz not null default now(),
  unique (tenant_id, plan_code)
);

create index if not exists idx_subscription_plans_tenant on public.subscription_plans(tenant_id);

-- 3. Origin Batches (Barista & Roast Studio)
create table if not exists public.origin_batches (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  batch_code text not null,
  name text not null,
  estate text not null,
  region text not null,
  process text not null,
  roast_level text not null,
  elevation_masl integer not null,
  roast_date date not null,
  tasting_notes text[] not null default '{}',
  method_defaults jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  unique (tenant_id, batch_code)
);

create index if not exists idx_origin_batches_tenant on public.origin_batches(tenant_id);

-- 4. Member QR Bean Pass & Replay-Safe Stamp Ledger
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid,
  member_code text not null,
  display_name text not null,
  masked_phone text not null,
  stamp_balance integer not null default 0 check (stamp_balance >= 0),
  lifetime_visits integer not null default 0 check (lifetime_visits >= 0),
  joined_date date not null default current_date,
  unique (tenant_id, member_code)
);

create index if not exists idx_members_tenant on public.members(tenant_id);
create index if not exists idx_members_user on public.members(user_id);

create table if not exists public.stamp_visits (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  stamps_delta integer not null,
  reason text not null,
  verified_token_nonce text,
  source text not null check (source in ('qr-scan', 'manual-override', 'offline-sync', 'redemption')),
  created_at timestamptz not null default now()
);

-- Replay protection at the database level
create unique index if not exists uq_stamp_visits_nonce
  on public.stamp_visits(tenant_id, verified_token_nonce)
  where verified_token_nonce is not null;

create index if not exists idx_stamp_visits_member on public.stamp_visits(member_id, created_at desc);

create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  reward_code text not null,
  reward_name text not null,
  stamps_cost integer not null check (stamps_cost > 0),
  status text not null default 'pending' check (status in ('pending', 'claimed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reward_redemptions_member on public.reward_redemptions(member_id);

-- 5. Wholesale & GST Ledger
create table if not exists public.wholesale_inquiries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  inquiry_code text not null,
  business_name text not null,
  contact_name text not null,
  contact_email text not null,
  gstin text not null,
  state_code text not null,
  estimated_kg_per_month numeric(10, 2) not null check (estimated_kg_per_month > 0),
  preferred_products text not null,
  notes text not null default '',
  status text not null default 'new' check (status in ('new', 'reviewing', 'quoted', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  unique (tenant_id, inquiry_code)
);

create index if not exists idx_wholesale_inquiries_tenant on public.wholesale_inquiries(tenant_id);

create table if not exists public.wholesale_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  order_number text not null,
  invoice_number text,
  buyer_name text not null,
  buyer_gstin text not null,
  place_of_supply_state_code text not null,
  status text not null default 'queued' check (status in ('queued', 'roasting', 'packed', 'dispatched', 'invoiced')),
  due_date date not null,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (tenant_id, order_number)
);

create index if not exists idx_wholesale_orders_tenant on public.wholesale_orders(tenant_id);

-- 6. Live Floor & Batch Status + Audit Log
create table if not exists public.live_floor_status (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  occupancy text not null default 'quiet' check (occupancy in ('quiet', 'buzzing', 'full')),
  seated_guests integer not null default 0 check (seated_guests >= 0),
  max_capacity integer not null default 38 check (max_capacity > 0),
  staff_note text not null default '',
  override_reason text not null default '',
  next_roast_batch_ref text not null default '',
  next_roast_at timestamptz not null default (now() + interval '45 minutes'),
  next_bakehouse_ref text not null default '',
  next_bakehouse_at timestamptz not null default (now() + interval '110 minutes'),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  domain text not null,
  action text not null,
  actor text not null,
  summary text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_log_tenant_time on public.audit_log(tenant_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Enable Row-Level Security on ALL exposed tables
-- ---------------------------------------------------------------------------
alter table public.tenants enable row level security;
alter table public.tenant_members enable row level security;
alter table public.bookings enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.origin_batches enable row level security;
alter table public.members enable row level security;
alter table public.stamp_visits enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.wholesale_inquiries enable row level security;
alter table public.wholesale_orders enable row level security;
alter table public.live_floor_status enable row level security;
alter table public.audit_log enable row level security;

-- Read-only public storefront policies (strictly tenant-scoped non-PII tables)
create policy "anon_read_tenants" on public.tenants
  for select to anon using (true);

create policy "anon_read_origin_batches" on public.origin_batches
  for select to anon using (active = true);

create policy "anon_read_live_floor" on public.live_floor_status
  for select to anon using (true);

-- Authenticated membership policies
create policy "members_read_own_membership" on public.tenant_members
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "tenant_staff_read_bookings" on public.bookings
  for select to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = bookings.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role in ('barista', 'owner')
  ));

create policy "tenant_staff_update_bookings" on public.bookings
  for update to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = bookings.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role in ('barista', 'owner')
  ))
  with check (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = bookings.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role in ('barista', 'owner')
  ));

create policy "tenant_read_plans" on public.subscription_plans
  for select to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = subscription_plans.tenant_id
      and tm.user_id = (select auth.uid())
  ));

create policy "owner_update_plans" on public.subscription_plans
  for update to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = subscription_plans.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role = 'owner'
  ))
  with check (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = subscription_plans.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role = 'owner'
  ));

create policy "member_read_own_profile" on public.members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.tenant_members tm
      where tm.tenant_id = members.tenant_id
        and tm.user_id = (select auth.uid())
        and tm.role in ('barista', 'owner')
    )
  );

create policy "member_read_own_visits" on public.stamp_visits
  for select to authenticated
  using (exists (
    select 1 from public.members m
    where m.id = stamp_visits.member_id
      and (
        m.user_id = (select auth.uid())
        or exists (
          select 1 from public.tenant_members tm
          where tm.tenant_id = stamp_visits.tenant_id
            and tm.user_id = (select auth.uid())
            and tm.role in ('barista', 'owner')
        )
      )
  ));

create policy "owner_read_inquiries" on public.wholesale_inquiries
  for select to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = wholesale_inquiries.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role = 'owner'
  ));

create policy "owner_manage_orders" on public.wholesale_orders
  for all to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = wholesale_orders.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role = 'owner'
  ))
  with check (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = wholesale_orders.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role = 'owner'
  ));

create policy "staff_update_live_floor" on public.live_floor_status
  for update to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = live_floor_status.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role in ('barista', 'owner')
  ))
  with check (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = live_floor_status.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role in ('barista', 'owner')
  ));

create policy "staff_read_audit_log" on public.audit_log
  for select to authenticated
  using (exists (
    select 1 from public.tenant_members tm
    where tm.tenant_id = audit_log.tenant_id
      and tm.user_id = (select auth.uid())
      and tm.role in ('barista', 'owner')
  ));

-- ---------------------------------------------------------------------------
-- Idempotent RPCs (SECURITY INVOKER)
-- ---------------------------------------------------------------------------
create or replace function public.kora_record_qr_checkin(
  p_tenant_id uuid,
  p_member_id uuid,
  p_nonce text,
  p_stamps integer default 1,
  p_reason text default 'Verified QR check-in'
)
returns public.stamp_visits
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_existing public.stamp_visits;
  v_created public.stamp_visits;
begin
  if p_stamps < 1 then
    raise exception 'stamps must be >= 1';
  end if;

  select * into v_existing
  from public.stamp_visits
  where tenant_id = p_tenant_id
    and verified_token_nonce = p_nonce;

  if found then
    return v_existing; -- Idempotent replay returns existing record without double-stamping
  end if;

  insert into public.stamp_visits (tenant_id, member_id, stamps_delta, reason, verified_token_nonce, source)
  values (p_tenant_id, p_member_id, p_stamps, p_reason, p_nonce, 'qr-scan')
  returning * into v_created;

  update public.members
  set stamp_balance = stamp_balance + p_stamps,
      lifetime_visits = lifetime_visits + 1
  where id = p_member_id and tenant_id = p_tenant_id;

  return v_created;
end;
$$;

create or replace function public.kora_issue_wholesale_invoice(
  p_tenant_id uuid,
  p_order_id uuid,
  p_invoice_number text
)
returns public.wholesale_orders
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_order public.wholesale_orders;
begin
  select * into v_order
  from public.wholesale_orders
  where id = p_order_id and tenant_id = p_tenant_id
  for update;

  if not found then
    raise exception 'wholesale order not found';
  end if;

  if v_order.invoice_number is not null then
    return v_order; -- Idempotent: never overwrite an issued invoice number
  end if;

  update public.wholesale_orders
  set status = 'invoiced',
      invoice_number = p_invoice_number
  where id = p_order_id and tenant_id = p_tenant_id
  returning * into v_order;

  return v_order;
end;
$$;
