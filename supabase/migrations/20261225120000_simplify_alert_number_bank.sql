alter table public.horanet_alert_plans
  add column if not exists duration_days integer not null default 30
  check (duration_days between 1 and 3650);
alter table public.horanet_alert_subscriptions
  add column if not exists paid_at timestamptz,
  add column if not exists starts_at timestamptz,
  add column if not exists expires_at timestamptz,
  add column if not exists payment_reference text;
update public.horanet_alert_plans set is_active=false
where code in ('voice_monthly','combo_monthly','personal_monthly');
insert into public.horanet_alert_plans
  (code,title,description,delivery_channel,price_toman,billing_period,duration_days,is_active,sort_order)
values ('database_monthly','اشتراک بانک شماره دسته‌بندی‌شده',
  'ثبت شماره در دسته‌بندی‌های انتخابی؛ اطلاعیه‌ها توسط مدیریت حورانت از پنل تبلیغاتی ارسال می‌شوند.',
  'sms',null,'monthly',30,true,1)
on conflict (code) do update set title=excluded.title,description=excluded.description,
  delivery_channel='sms',billing_period='monthly',duration_days=30,is_active=true,sort_order=1;
create or replace function public.save_my_horanet_alert_preferences(
  p_phone text,p_plan_code text,p_topic_codes text[],
  p_sms_consent boolean default false,p_voice_consent boolean default false,p_personal_call_consent boolean default false
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $function$
declare
  v_user uuid:=auth.uid(); v_subscription_id uuid; v_topic_count integer;
  v_phone text:=regexp_replace(coalesce(p_phone,''),'[^0-9+]','','g');
  v_status text; v_payment_status text;
begin
  if v_user is null then raise exception 'برای ثبت تنظیمات ابتدا وارد حساب شو.'; end if;
  if v_phone !~ '^[+]?[0-9]{10,14}$' then raise exception 'شماره همراه معتبر وارد کن.'; end if;
  if p_plan_code<>'database_monthly' then raise exception 'اشتراک انتخاب‌شده معتبر نیست.'; end if;
  if not coalesce(p_sms_consent,false) then raise exception 'برای ثبت شماره در بانک اطلاع‌رسانی، رضایت خود را تأیید کن.'; end if;
  if coalesce(array_length(p_topic_codes,1),0)<1 or array_length(p_topic_codes,1)>8 then raise exception 'حداقل یک و حداکثر هشت موضوع انتخاب کن.'; end if;
  select count(*) into v_topic_count from public.horanet_alert_topics where code=any(p_topic_codes) and is_active=true;
  if v_topic_count<>(select count(distinct x) from unnest(p_topic_codes) x) then raise exception 'یکی از موضوعات انتخاب‌شده معتبر نیست.'; end if;
  insert into public.horanet_alert_subscriptions as existing
    (user_id,plan_code,phone_number,status,payment_status,sms_consent,voice_consent,personal_call_consent,consented_at,updated_at)
  values(v_user,'database_monthly',v_phone,'setup_pending','unpaid',true,false,false,now(),now())
  on conflict(user_id) do update set plan_code='database_monthly',phone_number=excluded.phone_number,
    status=case when existing.payment_status='paid' and existing.status='active'
      and (existing.expires_at is null or existing.expires_at>now()) then 'active' else 'setup_pending' end,
    payment_status=existing.payment_status,sms_consent=true,voice_consent=false,personal_call_consent=false,
    consented_at=now(),updated_at=now()
  returning id,status,payment_status into v_subscription_id,v_status,v_payment_status;
  delete from public.horanet_alert_subscription_topics where subscription_id=v_subscription_id;
  insert into public.horanet_alert_subscription_topics(subscription_id,topic_code)
    select v_subscription_id,x.code from (select distinct unnest(p_topic_codes) code) x;
  return jsonb_build_object('subscription_id',v_subscription_id,'status',v_status,'payment_status',v_payment_status);
end;$function$;
create or replace function public.admin_list_horanet_alert_number_bank(p_topic_code text default null)
returns table(topic_code text,topic_title text,phone_number text,subscription_id uuid,paid_at timestamptz,expires_at timestamptz)
language plpgsql security definer set search_path=public,pg_temp as $function$
begin
  if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
  return query select distinct t.code,t.title,s.phone_number,s.id,s.paid_at,s.expires_at
  from public.horanet_alert_subscriptions s
  join public.horanet_alert_subscription_topics st on st.subscription_id=s.id
  join public.horanet_alert_topics t on t.code=st.topic_code
  where s.payment_status='paid' and s.status='active' and (s.expires_at is null or s.expires_at>now())
    and (p_topic_code is null or t.code=p_topic_code)
  order by t.title,s.phone_number;
end;$function$;
revoke all on function public.admin_list_horanet_alert_number_bank(text) from public,anon;
grant execute on function public.admin_list_horanet_alert_number_bank(text) to authenticated;
