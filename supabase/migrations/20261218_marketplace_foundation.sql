-- Applied to Supabase project iqrgqkluuhbyphtihsls on 2026-12-18.
-- Additive marketplace schema. Legacy tables are intentionally untouched.
create table if not exists public.providers (
 id uuid primary key default gen_random_uuid(), owner_user_id uuid not null references auth.users(id) on delete restrict,
 slug text not null unique, display_name text not null, legal_name text, description text, phone_public text, email_public text,
 website_url text, province text not null default 'خراسان رضوی', city text not null, address text,
 latitude numeric(10,7), longitude numeric(10,7), logo_url text, cover_url text,
 verification_status text not null default 'pending' check(verification_status in ('pending','verified','rejected','suspended')),
 is_published boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint providers_slug_format check(slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
 constraint providers_latitude_range check(latitude is null or latitude between -90 and 90),
 constraint providers_longitude_range check(longitude is null or longitude between -180 and 180)
);
create table if not exists public.provider_members (
 id uuid primary key default gen_random_uuid(), provider_id uuid not null references public.providers(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'staff' check(role in ('owner','manager','staff')),
 status text not null default 'active' check(status in ('invited','active','suspended')),
 created_at timestamptz not null default now(), unique(provider_id,user_id)
);
create table if not exists public.provider_services (
 id uuid primary key default gen_random_uuid(), provider_id uuid not null references public.providers(id) on delete cascade,
 service_id uuid not null references public.services(id) on delete restrict,
 price_mode text not null default 'quote' check(price_mode in ('fixed','from','quote')),
 price_riyal bigint check(price_riyal is null or price_riyal >= 0), price_note text, service_description text,
 is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(provider_id,service_id), constraint provider_service_price_required check(price_mode='quote' or price_riyal is not null)
);
create table if not exists public.marketplace_leads (
 id uuid primary key default gen_random_uuid(),
 lead_number text not null unique default ('H24L-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
 provider_id uuid not null references public.providers(id) on delete restrict,
 customer_user_id uuid references auth.users(id) on delete set null,
 customer_name text not null, customer_phone text not null, city text, description text,
 consent boolean not null check(consent=true),
 validation_status text not null default 'pending' check(validation_status in ('pending','valid','invalid','disputed')),
 billing_status text not null default 'unbilled' check(billing_status in ('unbilled','charged','refunded','waived')),
 validated_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.marketplace_lead_items (
 id uuid primary key default gen_random_uuid(), lead_id uuid not null references public.marketplace_leads(id) on delete cascade,
 service_id uuid not null references public.services(id) on delete restrict,
 provider_service_id uuid references public.provider_services(id) on delete set null,
 service_title_snapshot text not null, created_at timestamptz not null default now(), unique(lead_id,service_id)
);
create table if not exists public.marketplace_orders (
 id uuid primary key default gen_random_uuid(),
 order_number text not null unique default ('H24-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
 lead_id uuid not null unique references public.marketplace_leads(id) on delete restrict,
 provider_id uuid not null references public.providers(id) on delete restrict,
 customer_user_id uuid references auth.users(id) on delete set null,
 status text not null default 'pending_confirmation' check(status in ('new','pending_confirmation','accepted','in_progress','completed','cancelled','rejected')),
 customer_note text, provider_note text, accepted_at timestamptz, completed_at timestamptz, cancelled_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.marketplace_order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.marketplace_orders(id) on delete cascade,
 service_id uuid not null references public.services(id) on delete restrict,
 provider_service_id uuid references public.provider_services(id) on delete set null,
 service_title_snapshot text not null, agreed_price_riyal bigint check(agreed_price_riyal is null or agreed_price_riyal>=0),
 price_note text, created_at timestamptz not null default now()
);
create table if not exists public.marketplace_order_events (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.marketplace_orders(id) on delete cascade,
 actor_user_id uuid references auth.users(id) on delete set null,
 actor_role text not null check(actor_role in ('customer','provider','admin','system')),
 from_status text, to_status text not null, note text, created_at timestamptz not null default now()
);
create table if not exists public.provider_wallets (
 provider_id uuid primary key references public.providers(id) on delete cascade,
 balance_riyal bigint not null default 0 check(balance_riyal>=0), updated_at timestamptz not null default now()
);
create table if not exists public.provider_wallet_transactions (
 id uuid primary key default gen_random_uuid(), provider_id uuid not null references public.providers(id) on delete restrict,
 amount_riyal bigint not null check(amount_riyal<>0),
 transaction_type text not null check(transaction_type in ('top_up','lead_charge','refund','manual_adjustment')),
 reference_lead_id uuid references public.marketplace_leads(id) on delete set null,
 idempotency_key text unique, description text, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create index if not exists providers_public_listing_idx on public.providers(province,city,verification_status,is_published);
create index if not exists providers_owner_idx on public.providers(owner_user_id);
create index if not exists provider_members_user_idx on public.provider_members(user_id,status);
create index if not exists provider_services_provider_active_idx on public.provider_services(provider_id,is_active);
create index if not exists provider_services_service_idx on public.provider_services(service_id,is_active);
create index if not exists marketplace_leads_provider_created_idx on public.marketplace_leads(provider_id,created_at desc);
create index if not exists marketplace_leads_customer_idx on public.marketplace_leads(customer_user_id,created_at desc);
create index if not exists marketplace_orders_provider_status_idx on public.marketplace_orders(provider_id,status,created_at desc);
create index if not exists marketplace_orders_customer_idx on public.marketplace_orders(customer_user_id,created_at desc);
create index if not exists marketplace_order_events_order_idx on public.marketplace_order_events(order_id,created_at);
create index if not exists provider_wallet_transactions_provider_idx on public.provider_wallet_transactions(provider_id,created_at desc);
alter table public.providers enable row level security;
alter table public.provider_members enable row level security;
alter table public.provider_services enable row level security;
alter table public.marketplace_leads enable row level security;
alter table public.marketplace_lead_items enable row level security;
alter table public.marketplace_orders enable row level security;
alter table public.marketplace_order_items enable row level security;
alter table public.marketplace_order_events enable row level security;
alter table public.provider_wallets enable row level security;
alter table public.provider_wallet_transactions enable row level security;
drop policy if exists providers_public_read on public.providers;
create policy providers_public_read on public.providers for select to anon,authenticated using(verification_status='verified' and is_published=true);
drop policy if exists providers_owner_read on public.providers;
create policy providers_owner_read on public.providers for select to authenticated using(owner_user_id=(select auth.uid()));
drop policy if exists providers_owner_insert on public.providers;
create policy providers_owner_insert on public.providers for insert to authenticated with check(owner_user_id=(select auth.uid()) and verification_status='pending' and is_published=false);
drop policy if exists providers_owner_update on public.providers;
create policy providers_owner_update on public.providers for update to authenticated using(owner_user_id=(select auth.uid())) with check(owner_user_id=(select auth.uid()));
drop policy if exists providers_admin_all on public.providers;
create policy providers_admin_all on public.providers for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
revoke insert,update,delete on public.providers from anon,authenticated;
grant select on public.providers to anon,authenticated;
grant insert(owner_user_id,slug,display_name,legal_name,description,phone_public,email_public,website_url,province,city,address,latitude,longitude,logo_url,cover_url) on public.providers to authenticated;
grant update(slug,display_name,legal_name,description,phone_public,email_public,website_url,province,city,address,latitude,longitude,logo_url,cover_url) on public.providers to authenticated;
drop policy if exists provider_members_read_self_or_owner on public.provider_members;
create policy provider_members_read_self_or_owner on public.provider_members for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists provider_members_owner_manage on public.provider_members;
create policy provider_members_owner_manage on public.provider_members for all to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid()))) with check(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists provider_members_admin_all on public.provider_members;
create policy provider_members_admin_all on public.provider_members for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists provider_services_public_read on public.provider_services;
create policy provider_services_public_read on public.provider_services for select to anon,authenticated using(is_active=true and exists(select 1 from public.providers p where p.id=provider_id and p.verification_status='verified' and p.is_published=true));
drop policy if exists provider_services_owner_manage on public.provider_services;
create policy provider_services_owner_manage on public.provider_services for all to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid()))) with check(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists provider_services_admin_all on public.provider_services;
create policy provider_services_admin_all on public.provider_services for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists marketplace_leads_customer_read on public.marketplace_leads;
create policy marketplace_leads_customer_read on public.marketplace_leads for select to authenticated using(customer_user_id=(select auth.uid()));
drop policy if exists marketplace_leads_provider_read on public.marketplace_leads;
create policy marketplace_leads_provider_read on public.marketplace_leads for select to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists marketplace_leads_admin_all on public.marketplace_leads;
create policy marketplace_leads_admin_all on public.marketplace_leads for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists marketplace_lead_items_read on public.marketplace_lead_items;
create policy marketplace_lead_items_read on public.marketplace_lead_items for select to authenticated using(exists(select 1 from public.marketplace_leads l where l.id=lead_id and (l.customer_user_id=(select auth.uid()) or exists(select 1 from public.providers p where p.id=l.provider_id and p.owner_user_id=(select auth.uid())))));
drop policy if exists marketplace_lead_items_admin_all on public.marketplace_lead_items;
create policy marketplace_lead_items_admin_all on public.marketplace_lead_items for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists marketplace_orders_customer_read on public.marketplace_orders;
create policy marketplace_orders_customer_read on public.marketplace_orders for select to authenticated using(customer_user_id=(select auth.uid()));
drop policy if exists marketplace_orders_provider_read on public.marketplace_orders;
create policy marketplace_orders_provider_read on public.marketplace_orders for select to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists marketplace_orders_admin_all on public.marketplace_orders;
create policy marketplace_orders_admin_all on public.marketplace_orders for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists marketplace_order_items_read on public.marketplace_order_items;
create policy marketplace_order_items_read on public.marketplace_order_items for select to authenticated using(exists(select 1 from public.marketplace_orders o where o.id=order_id and (o.customer_user_id=(select auth.uid()) or exists(select 1 from public.providers p where p.id=o.provider_id and p.owner_user_id=(select auth.uid())))));
drop policy if exists marketplace_order_items_admin_all on public.marketplace_order_items;
create policy marketplace_order_items_admin_all on public.marketplace_order_items for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists marketplace_order_events_read on public.marketplace_order_events;
create policy marketplace_order_events_read on public.marketplace_order_events for select to authenticated using(exists(select 1 from public.marketplace_orders o where o.id=order_id and (o.customer_user_id=(select auth.uid()) or exists(select 1 from public.providers p where p.id=o.provider_id and p.owner_user_id=(select auth.uid())))));
drop policy if exists marketplace_order_events_admin_all on public.marketplace_order_events;
create policy marketplace_order_events_admin_all on public.marketplace_order_events for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists provider_wallets_owner_read on public.provider_wallets;
create policy provider_wallets_owner_read on public.provider_wallets for select to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists provider_wallets_admin_all on public.provider_wallets;
create policy provider_wallets_admin_all on public.provider_wallets for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
drop policy if exists provider_wallet_tx_owner_read on public.provider_wallet_transactions;
create policy provider_wallet_tx_owner_read on public.provider_wallet_transactions for select to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists provider_wallet_tx_admin_all on public.provider_wallet_transactions;
create policy provider_wallet_tx_admin_all on public.provider_wallet_transactions for all to authenticated using(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.site_admins a where a.user_id=(select auth.uid())));
grant select on public.provider_members,public.provider_services,public.marketplace_leads,public.marketplace_lead_items,public.marketplace_orders,public.marketplace_order_items,public.marketplace_order_events,public.provider_wallets,public.provider_wallet_transactions to authenticated;
grant insert,update,delete on public.provider_members,public.provider_services to authenticated;
grant select on public.provider_services to anon;
