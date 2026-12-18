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


-- Transactional RPCs used only by the trusted Edge Function.
alter table public.marketplace_leads add column if not exists idempotency_key text;
create unique index if not exists marketplace_leads_idempotency_key_idx on public.marketplace_leads(idempotency_key) where idempotency_key is not null;

create or replace function public.create_marketplace_order(
 p_provider_id uuid,p_customer_user_id uuid,p_customer_name text,p_customer_phone text,p_city text,
 p_description text,p_consent boolean,p_items jsonb,p_idempotency_key text
) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare
 v_provider public.providers%rowtype; v_lead_id uuid; v_order_id uuid; v_order_number text;
 v_existing record; v_item record; v_service record; v_count integer:=0;
begin
 if p_consent is distinct from true then raise exception 'consent_required'; end if;
 if length(trim(coalesce(p_customer_name,'')))<2 then raise exception 'customer_name_required'; end if;
 if length(regexp_replace(coalesce(p_customer_phone,''),'[^0-9]','','g'))<10 then raise exception 'valid_phone_required'; end if;
 if p_idempotency_key is null or length(p_idempotency_key)<12 then raise exception 'idempotency_key_required'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>5 then raise exception 'invalid_order_items'; end if;
 select * into v_provider from public.providers where id=p_provider_id and verification_status='verified' and is_published=true;
 if not found then raise exception 'provider_not_available'; end if;
 select l.id,o.id as order_id,o.order_number into v_existing from public.marketplace_leads l join public.marketplace_orders o on o.lead_id=l.id
 where l.idempotency_key=p_idempotency_key and l.customer_user_id=p_customer_user_id limit 1;
 if found then return jsonb_build_object('lead_id',v_existing.id,'order_id',v_existing.order_id,'order_number',v_existing.order_number,'idempotent',true); end if;
 insert into public.marketplace_leads(provider_id,customer_user_id,customer_name,customer_phone,city,description,consent,idempotency_key)
 values(p_provider_id,p_customer_user_id,trim(p_customer_name),p_customer_phone,nullif(trim(coalesce(p_city,'')),''),nullif(trim(coalesce(p_description,'')),''),true,p_idempotency_key) returning id into v_lead_id;
 insert into public.marketplace_orders(lead_id,provider_id,customer_user_id,status,customer_note)
 values(v_lead_id,p_provider_id,p_customer_user_id,'pending_confirmation',nullif(trim(coalesce(p_description,'')),'')) returning id,order_number into v_order_id,v_order_number;
 for v_item in select * from jsonb_to_recordset(p_items) as x(provider_service_id uuid,service_id uuid) loop
  select ps.id,ps.service_id,ps.price_mode,ps.price_riyal,ps.price_note,s.title into v_service
  from public.provider_services ps join public.services s on s.id=ps.service_id
  where ps.id=v_item.provider_service_id and ps.provider_id=p_provider_id and ps.service_id=v_item.service_id and ps.is_active=true and s.is_active=true;
  if not found then raise exception 'service_not_offered_by_provider'; end if;
  insert into public.marketplace_lead_items(lead_id,service_id,provider_service_id,service_title_snapshot) values(v_lead_id,v_service.service_id,v_service.id,v_service.title);
  insert into public.marketplace_order_items(order_id,service_id,provider_service_id,service_title_snapshot,agreed_price_riyal,price_note)
  values(v_order_id,v_service.service_id,v_service.id,v_service.title,case when v_service.price_mode in ('fixed','from') then v_service.price_riyal else null end,
  coalesce(v_service.price_note,case when v_service.price_mode='quote' then 'نیازمند استعلام' when v_service.price_mode='from' then 'قیمت پایه' else null end));
  v_count:=v_count+1;
 end loop;
 if v_count<>jsonb_array_length(p_items) then raise exception 'invalid_order_items'; end if;
 insert into public.marketplace_order_events(order_id,actor_user_id,actor_role,from_status,to_status,note)
 values(v_order_id,p_customer_user_id,'customer',null,'pending_confirmation','ثبت سفارش توسط مشتری');
 return jsonb_build_object('lead_id',v_lead_id,'order_id',v_order_id,'order_number',v_order_number,'status','pending_confirmation','idempotent',false);
end; $$;

create or replace function public.update_marketplace_order_status(
 p_order_id uuid,p_actor_user_id uuid,p_actor_role text,p_to_status text,p_note text default null
) returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare v_order public.marketplace_orders%rowtype;
begin
 if p_actor_role not in ('provider','customer','admin') then raise exception 'invalid_actor_role'; end if;
 if p_to_status not in ('accepted','in_progress','completed','cancelled','rejected') then raise exception 'invalid_target_status'; end if;
 select * into v_order from public.marketplace_orders where id=p_order_id for update;
 if not found then raise exception 'order_not_found'; end if;
 if p_actor_role='customer' then
  if v_order.customer_user_id is distinct from p_actor_user_id or p_to_status<>'cancelled' or v_order.status not in ('new','pending_confirmation','accepted') then raise exception 'customer_transition_not_allowed'; end if;
 else
  if p_to_status in ('accepted','rejected') and v_order.status not in ('new','pending_confirmation') then raise exception 'invalid_status_transition'; end if;
  if p_to_status='in_progress' and v_order.status<>'accepted' then raise exception 'invalid_status_transition'; end if;
  if p_to_status='completed' and v_order.status<>'in_progress' then raise exception 'invalid_status_transition'; end if;
  if p_to_status='cancelled' and v_order.status not in ('new','pending_confirmation','accepted','in_progress') then raise exception 'invalid_status_transition'; end if;
 end if;
 update public.marketplace_orders set status=p_to_status,accepted_at=case when p_to_status='accepted' then now() else accepted_at end,
 completed_at=case when p_to_status='completed' then now() else completed_at end,
 cancelled_at=case when p_to_status='cancelled' then now() else cancelled_at end,updated_at=now() where id=p_order_id;
 insert into public.marketplace_order_events(order_id,actor_user_id,actor_role,from_status,to_status,note)
 values(p_order_id,p_actor_user_id,p_actor_role,v_order.status,p_to_status,nullif(trim(coalesce(p_note,'')),''));
 return jsonb_build_object('order_id',p_order_id,'from_status',v_order.status,'status',p_to_status);
end; $$;
revoke all on function public.create_marketplace_order(uuid,uuid,text,text,text,text,boolean,jsonb,text) from public,anon,authenticated;
grant execute on function public.create_marketplace_order(uuid,uuid,text,text,text,text,boolean,jsonb,text) to service_role;
revoke all on function public.update_marketplace_order_status(uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.update_marketplace_order_status(uuid,uuid,text,text,text) to service_role;


-- Final access-policy tightening and foreign-key indexes (applied 2026-12-18).
drop policy if exists providers_public_read on public.providers;
drop policy if exists providers_owner_read on public.providers;
drop policy if exists providers_admin_all on public.providers;
create policy providers_read_public_or_owner on public.providers for select to anon,authenticated
 using ((verification_status='verified' and is_published=true) or owner_user_id=(select auth.uid()));
drop policy if exists provider_members_owner_manage on public.provider_members;
drop policy if exists provider_members_admin_all on public.provider_members;
create policy provider_members_owner_insert on public.provider_members for insert to authenticated with check(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
create policy provider_members_owner_update on public.provider_members for update to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid()))) with check(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
create policy provider_members_owner_delete on public.provider_members for delete to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists provider_services_public_read on public.provider_services;
drop policy if exists provider_services_owner_manage on public.provider_services;
drop policy if exists provider_services_admin_all on public.provider_services;
create policy provider_services_read_public_or_owner on public.provider_services for select to anon,authenticated using((is_active=true and exists(select 1 from public.providers p where p.id=provider_id and p.verification_status='verified' and p.is_published=true)) or exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
create policy provider_services_owner_insert on public.provider_services for insert to authenticated with check(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
create policy provider_services_owner_update on public.provider_services for update to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid()))) with check(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
create policy provider_services_owner_delete on public.provider_services for delete to authenticated using(exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists marketplace_leads_customer_read on public.marketplace_leads;
drop policy if exists marketplace_leads_provider_read on public.marketplace_leads;
drop policy if exists marketplace_leads_admin_all on public.marketplace_leads;
create policy marketplace_leads_read_customer_or_provider on public.marketplace_leads for select to authenticated using(customer_user_id=(select auth.uid()) or exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists marketplace_lead_items_admin_all on public.marketplace_lead_items;
drop policy if exists marketplace_orders_customer_read on public.marketplace_orders;
drop policy if exists marketplace_orders_provider_read on public.marketplace_orders;
drop policy if exists marketplace_orders_admin_all on public.marketplace_orders;
create policy marketplace_orders_read_customer_or_provider on public.marketplace_orders for select to authenticated using(customer_user_id=(select auth.uid()) or exists(select 1 from public.providers p where p.id=provider_id and p.owner_user_id=(select auth.uid())));
drop policy if exists marketplace_order_items_admin_all on public.marketplace_order_items;
drop policy if exists marketplace_order_events_admin_all on public.marketplace_order_events;
drop policy if exists provider_wallets_admin_all on public.provider_wallets;
drop policy if exists provider_wallet_tx_admin_all on public.provider_wallet_transactions;
create index if not exists marketplace_lead_items_service_idx on public.marketplace_lead_items(service_id);
create index if not exists marketplace_lead_items_provider_service_idx on public.marketplace_lead_items(provider_service_id);
create index if not exists marketplace_order_items_order_idx on public.marketplace_order_items(order_id);
create index if not exists marketplace_order_items_service_idx on public.marketplace_order_items(service_id);
create index if not exists marketplace_order_items_provider_service_idx on public.marketplace_order_items(provider_service_id);
create index if not exists marketplace_order_events_actor_idx on public.marketplace_order_events(actor_user_id);
create index if not exists provider_wallet_transactions_created_by_idx on public.provider_wallet_transactions(created_by);
create index if not exists provider_wallet_transactions_lead_idx on public.provider_wallet_transactions(reference_lead_id);
