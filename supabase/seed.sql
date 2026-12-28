-- Kora Roastery & Bakehouse — Redacted Local Demo Seed
-- Run after 001_kora_schema.sql

insert into public.tenants (slug, brand_name, city, state_code, gstin_demo)
values ('kora-roastery-sbr', 'KORA ROASTERY & BAKEHOUSE', 'Ahmedabad', '24', '24AAACK0000A1Z5')
on conflict (slug) do nothing;

insert into public.live_floor_status (
  tenant_id, occupancy, seated_guests, max_capacity, staff_note, override_reason,
  next_roast_batch_ref, next_roast_at, next_bakehouse_ref, next_bakehouse_at
)
select
  t.id,
  'buzzing',
  24,
  38,
  'Ratnagiri Lot 14 resting until 5 PM. Courtyard fans on.',
  'Initial seeded shift state',
  'KRA-2612-04 · Araku Valley Honey',
  now() + interval '42 minutes',
  'Deck Oven · Country Sourdough & Pain au Chocolat',
  now() + interval '108 minutes'
from public.tenants t
where t.slug = 'kora-roastery-sbr'
on conflict (tenant_id) do nothing;

insert into public.subscription_plans (
  tenant_id, plan_code, name, description, bag_weight_grams, frequency, price_inr, status, grind_profile, next_dispatch_date
)
select
  t.id, p.plan_code, p.name, p.description, p.bag_weight_grams, p.frequency, p.price_inr, p.status, p.grind_profile, p.next_dispatch_date
from public.tenants t
cross join (values
  ('sub-filter-250', 'Filter First — 250g', 'Rotating single-origin light-to-medium roast for V60 and AeroPress.', 250, 'biweekly', 680.00, 'active', 'whole-bean', date '2027-01-04'),
  ('sub-espresso-500', 'SBR House Espresso — 500g', 'Balanced chocolate-forward espresso lot roasted twice weekly.', 500, 'monthly', 1180.00, 'active', 'espresso', date '2027-01-12'),
  ('sub-reserve-250', 'Roaster Reserve Microlot — 250g', 'Limited Indian estate microlots packed day after roast.', 250, 'weekly', 920.00, 'paused', 'whole-bean', date '2027-01-18')
) as p(plan_code, name, description, bag_weight_grams, frequency, price_inr, status, grind_profile, next_dispatch_date)
where t.slug = 'kora-roastery-sbr'
on conflict (tenant_id, plan_code) do nothing;

insert into public.members (tenant_id, member_code, display_name, masked_phone, stamp_balance, lifetime_visits, joined_date)
select t.id, 'KORA-MBR-1042', 'Ananya Desai (Demo)', '+91-XXXXX-4210', 6, 11, date '2026-06-14'
from public.tenants t
where t.slug = 'kora-roastery-sbr'
on conflict (tenant_id, member_code) do nothing;

insert into public.wholesale_inquiries (
  tenant_id, inquiry_code, business_name, contact_name, contact_email, gstin, state_code, estimated_kg_per_month, preferred_products, notes, status
)
select
  t.id, i.inquiry_code, i.business_name, i.contact_name, i.contact_email, i.gstin, i.state_code, i.est_kg, i.products, i.notes, i.status
from public.tenants t
cross join (values
  ('KORA-INQ-2601', 'Navrangpura Design Studio (Demo)', 'Rohan Mehta', 'o***@studio-demo.local', '24BBBCD0000G1Z2', '24', 28.0, 'House Espresso 1kg, Filter Lot 500g', 'Need Monday morning deliveries', 'quoted'),
  ('KORA-INQ-2602', 'Bandstand Hospitality (Demo)', 'Kavita Rao', 'p***@hospitality-demo.local', '27CCCEE0000H1Z9', '27', 65.0, 'Araku Honey 1kg, Par-baked Sourdough', 'Quarterly pricing requested', 'new')
) as i(inquiry_code, business_name, contact_name, contact_email, gstin, state_code, est_kg, products, notes, status)
where t.slug = 'kora-roastery-sbr'
on conflict (tenant_id, inquiry_code) do nothing;
