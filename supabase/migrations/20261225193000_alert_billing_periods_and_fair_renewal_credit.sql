create table if not exists public.horanet_alert_billing_periods (
 id uuid primary key default gen_random_uuid(), subscription_id uuid not null references public.horanet_alert_subscriptions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, plan_code text not null references public.horanet_alert_plans(code),
 plan_title text not null, list_price_toman bigint not null check(list_price_toman>=0),
 period_start timestamptz not null, period_end timestamptz not null,
 dispatch_count integer not null default 0 check(dispatch_count>=0),
 status text not null default 'open' check(status in ('open','settled')),
 discount_percent integer not null default 30 check(discount_percent between 0 and 30),
 discount_toman bigint not null default 0 check(discount_toman>=0),
 credit_status text not null default 'none' check(credit_status in ('none','available','used','expired')),
 settled_at timestamptz, created_at timestamptz not null default now(),
 check(period_end>period_start), unique(subscription_id,period_start)
);
create index if not exists horanet_alert_billing_user_idx on public.horanet_alert_billing_periods(user_id,period_end desc);
alter table public.horanet_alert_billing_periods enable row level security;
revoke all on public.horanet_alert_billing_periods from anon,authenticated;
create or replace function public.capture_horanet_alert_billing_period()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_plan public.horanet_alert_plans%rowtype;
begin
 if new.payment_status<>'paid' or new.status<>'active' or new.starts_at is null or new.expires_at is null then return new; end if;
 select * into v_plan from public.horanet_alert_plans where code=new.plan_code and billing_period='monthly';
 if not found then return new; end if;
 insert into public.horanet_alert_billing_periods(subscription_id,user_id,plan_code,plan_title,list_price_toman,period_start,period_end)
 values(new.id,new.user_id,new.plan_code,v_plan.title,coalesce(v_plan.price_toman,0),new.starts_at,new.expires_at)
 on conflict(subscription_id,period_start) do nothing;
 return new;
end $$;
drop trigger if exists trg_capture_horanet_alert_billing_period on public.horanet_alert_subscriptions;
create trigger trg_capture_horanet_alert_billing_period after insert or update on public.horanet_alert_subscriptions
for each row execute function public.capture_horanet_alert_billing_period();
insert into public.horanet_alert_billing_periods(subscription_id,user_id,plan_code,plan_title,list_price_toman,period_start,period_end)
select s.id,s.user_id,s.plan_code,p.title,coalesce(p.price_toman,0),s.starts_at,s.expires_at
from public.horanet_alert_subscriptions s join public.horanet_alert_plans p on p.code=s.plan_code
where s.payment_status='paid' and s.status='active' and s.starts_at is not null and s.expires_at is not null and p.billing_period='monthly'
on conflict(subscription_id,period_start) do nothing;
create or replace function public.admin_settle_horanet_alert_billing_periods()
returns table(settled_count integer,credit_count integer,total_credit_toman bigint)
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_row record; v_sent integer; v_discount bigint; v_settled integer:=0; v_credits integer:=0; v_total bigint:=0;
begin
 if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
 for v_row in select * from public.horanet_alert_billing_periods where status='open' and period_end<=now() for update loop
  select count(*)::integer into v_sent from public.horanet_alert_dispatches d where d.subscription_id=v_row.subscription_id and d.sent_at>=v_row.period_start and d.sent_at<v_row.period_end;
  v_discount:=case when v_sent=0 then floor(v_row.list_price_toman*v_row.discount_percent/100.0)::bigint else 0 end;
  update public.horanet_alert_billing_periods set dispatch_count=v_sent,status='settled',discount_toman=v_discount,
   credit_status=case when v_discount>0 then 'available' else 'none' end,settled_at=now() where id=v_row.id;
  v_settled:=v_settled+1;if v_discount>0 then v_credits:=v_credits+1;v_total:=v_total+v_discount;end if;
 end loop;
 return query select v_settled,v_credits,v_total;
end $$;
revoke all on function public.admin_settle_horanet_alert_billing_periods() from public,anon;
grant execute on function public.admin_settle_horanet_alert_billing_periods() to authenticated;
create or replace function public.admin_list_horanet_alert_billing_periods()
returns table(period_id uuid,phone_number text,plan_title text,list_price_toman bigint,period_start timestamptz,period_end timestamptz,dispatch_count integer,status text,discount_toman bigint,credit_status text,user_id uuid)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
 return query select b.id,s.phone_number,b.plan_title,b.list_price_toman,b.period_start,b.period_end,b.dispatch_count,b.status,b.discount_toman,b.credit_status,b.user_id
 from public.horanet_alert_billing_periods b join public.horanet_alert_subscriptions s on s.id=b.subscription_id order by b.period_end desc limit 500;
end $$;
revoke all on function public.admin_list_horanet_alert_billing_periods() from public,anon;
grant execute on function public.admin_list_horanet_alert_billing_periods() to authenticated;
create or replace function public.my_horanet_alert_billing_summary()
returns table(period_id uuid,plan_title text,list_price_toman bigint,period_start timestamptz,period_end timestamptz,dispatch_count integer,status text,discount_toman bigint,credit_status text,available_credit_toman bigint)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'ابتدا وارد حساب کاربری شو.'; end if;
 return query select b.id,b.plan_title,b.list_price_toman,b.period_start,b.period_end,b.dispatch_count,b.status,b.discount_toman,b.credit_status,
 (select coalesce(sum(x.discount_toman),0)::bigint from public.horanet_alert_billing_periods x where x.user_id=auth.uid() and x.plan_code=b.plan_code and x.credit_status='available')
 from public.horanet_alert_billing_periods b where b.user_id=auth.uid() order by b.period_start desc limit 24;
end $$;
revoke all on function public.my_horanet_alert_billing_summary() from public,anon;
grant execute on function public.my_horanet_alert_billing_summary() to authenticated;
create or replace function public.my_horanet_alert_renewal_quote()
returns table(plan_title text,list_price_toman bigint,available_credit_toman bigint,amount_due_toman bigint)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null then raise exception 'ابتدا وارد حساب کاربری شو.'; end if;
 return query select p.title,coalesce(p.price_toman,0)::bigint,
 coalesce((select sum(b.discount_toman) from public.horanet_alert_billing_periods b where b.user_id=s.user_id and b.plan_code=s.plan_code and b.credit_status='available'),0)::bigint,
 greatest(coalesce(p.price_toman,0)-coalesce((select sum(b.discount_toman) from public.horanet_alert_billing_periods b where b.user_id=s.user_id and b.plan_code=s.plan_code and b.credit_status='available'),0),0)::bigint
 from public.horanet_alert_subscriptions s join public.horanet_alert_plans p on p.code=s.plan_code where s.user_id=auth.uid() and p.billing_period='monthly' limit 1;
end $$;
revoke all on function public.my_horanet_alert_renewal_quote() from public,anon;
grant execute on function public.my_horanet_alert_renewal_quote() to authenticated;