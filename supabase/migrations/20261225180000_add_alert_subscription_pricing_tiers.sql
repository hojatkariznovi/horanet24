alter table public.horanet_alert_plans alter column duration_days drop not null;
alter table public.horanet_alert_plans drop constraint if exists horanet_alert_plans_duration_days_check;
alter table public.horanet_alert_plans add constraint horanet_alert_plans_duration_days_check check (duration_days is null or duration_days between 1 and 3650);
update public.horanet_alert_plans set is_active=false;
insert into public.horanet_alert_plans
(code,title,description,delivery_channel,price_toman,billing_period,duration_days,is_active,sort_order)
values
('sms_daily_1','پیامکی اقتصادی','یک پیامک اطلاع‌رسانی در روز؛ اشتراک ۳۰ روزه برای موضوعات انتخابی.','sms',197000,'monthly',30,true,1),
('sms_daily_2','پیامکی دو نوبت','تا دو پیامک اطلاع‌رسانی در روز؛ اشتراک ۳۰ روزه برای موضوعات انتخابی.','sms',237000,'monthly',30,true,2),
('voice_recorded_monthly','تماس صوتی ضبط‌شده','تا یک تماس با پیام صوتی ضبط‌شده در روز؛ اشتراک ۳۰ روزه.','voice',379000,'monthly',30,true,3),
('personal_call_monthly','تماس تلفنی اختصاصی','تا یک تماس کارشناس حورانت در روز؛ اشتراک ۳۰ روزه.','personal_call',897000,'monthly',30,true,4),
('sms_single_lifetime','پیامکی بدون انقضا','یک پیامک برای یک موضوع یا خبر مشخص، هر زمان که خبر منتشر شود؛ بدون تاریخ انقضا.','sms',1370000,'one_time',null,true,5),
('voice_single_lifetime','تماس صوتی بدون انقضا','یک تماس با پیام صوتی ضبط‌شده برای یک موضوع یا خبر مشخص؛ بدون تاریخ انقضا.','voice',1976000,'one_time',null,true,6),
('personal_call_single_lifetime','تماس اختصاصی بدون انقضا','یک تماس مستقیم کارشناس حورانت درباره یک موضوع یا خبر مشخص؛ بدون تاریخ انقضا.','personal_call',2377000,'one_time',null,true,7)
on conflict(code) do update set title=excluded.title,description=excluded.description,delivery_channel=excluded.delivery_channel,price_toman=excluded.price_toman,billing_period=excluded.billing_period,duration_days=excluded.duration_days,is_active=true,sort_order=excluded.sort_order;
create or replace function public.save_my_horanet_alert_preferences(
 p_phone text,p_plan_code text,p_topic_codes text[],p_sms_consent boolean default false,p_voice_consent boolean default false,p_personal_call_consent boolean default false
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $function$
declare
 v_user uuid:=auth.uid(); v_subscription_id uuid; v_topic_count integer;
 v_phone text:=regexp_replace(coalesce(p_phone,''),'[^0-9+]','','g');
 v_channel text; v_status text; v_payment_status text;
begin
 if v_user is null then raise exception 'برای ثبت تنظیمات ابتدا وارد حساب شو.'; end if;
 if v_phone !~ '^[+]?[0-9]{10,14}$' then raise exception 'شماره همراه معتبر وارد کن.'; end if;
 select delivery_channel into v_channel from public.horanet_alert_plans where code=p_plan_code and is_active=true;
 if v_channel is null then raise exception 'طرح انتخاب‌شده معتبر نیست.'; end if;
 if v_channel='sms' and not coalesce(p_sms_consent,false) then raise exception 'رضایت دریافت پیامک را تأیید کن.'; end if;
 if v_channel='voice' and not coalesce(p_voice_consent,false) then raise exception 'رضایت دریافت تماس صوتی را تأیید کن.'; end if;
 if v_channel='personal_call' and not coalesce(p_personal_call_consent,false) then raise exception 'رضایت دریافت تماس کارشناس را تأیید کن.'; end if;
 if coalesce(array_length(p_topic_codes,1),0)<1 or array_length(p_topic_codes,1)>8 then raise exception 'حداقل یک و حداکثر هشت موضوع انتخاب کن.'; end if;
 if (select billing_period from public.horanet_alert_plans where code=p_plan_code)='one_time' and array_length(p_topic_codes,1)<>1 then raise exception 'طرح بدون انقضا فقط برای یک موضوع مشخص است.'; end if;
 select count(*) into v_topic_count from public.horanet_alert_topics where code=any(p_topic_codes) and is_active=true;
 if v_topic_count<>(select count(distinct x) from unnest(p_topic_codes) x) then raise exception 'یکی از موضوعات انتخاب‌شده معتبر نیست.'; end if;
 insert into public.horanet_alert_subscriptions as existing
 (user_id,plan_code,phone_number,status,payment_status,sms_consent,voice_consent,personal_call_consent,consented_at,updated_at)
 values(v_user,p_plan_code,v_phone,'setup_pending','unpaid',v_channel='sms',v_channel in ('voice','personal_call'),v_channel='personal_call',now(),now())
 on conflict(user_id) do update set plan_code=excluded.plan_code,phone_number=excluded.phone_number,
 status=case when existing.plan_code=excluded.plan_code and existing.phone_number=excluded.phone_number and existing.payment_status='paid' and existing.status='active' and (existing.expires_at is null or existing.expires_at>now()) then 'active' else 'setup_pending' end,
 payment_status=case when existing.plan_code=excluded.plan_code and existing.phone_number=excluded.phone_number then existing.payment_status else 'unpaid' end,
 sms_consent=excluded.sms_consent,voice_consent=excluded.voice_consent,personal_call_consent=excluded.personal_call_consent,consented_at=now(),updated_at=now(),
 paid_at=case when existing.plan_code=excluded.plan_code and existing.phone_number=excluded.phone_number then existing.paid_at else null end,
 starts_at=case when existing.plan_code=excluded.plan_code and existing.phone_number=excluded.phone_number then existing.starts_at else null end,
 expires_at=case when existing.plan_code=excluded.plan_code and existing.phone_number=excluded.phone_number then existing.expires_at else null end,
 payment_reference=case when existing.plan_code=excluded.plan_code and existing.phone_number=excluded.phone_number then existing.payment_reference else null end
 returning id,status,payment_status into v_subscription_id,v_status,v_payment_status;
 delete from public.horanet_alert_subscription_topics where subscription_id=v_subscription_id;
 insert into public.horanet_alert_subscription_topics(subscription_id,topic_code) select v_subscription_id,x.code from (select distinct unnest(p_topic_codes) code) x;
 return jsonb_build_object('subscription_id',v_subscription_id,'status',v_status,'payment_status',v_payment_status);
end;$function$;
drop function if exists public.admin_list_horanet_alert_number_bank(text);
create function public.admin_list_horanet_alert_number_bank(p_topic_code text default null)
returns table(topic_code text,topic_title text,phone_number text,subscription_id uuid,paid_at timestamptz,expires_at timestamptz,plan_title text,delivery_channel text,billing_period text)
language plpgsql security definer set search_path=public,pg_temp as $function$
begin
 if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
 return query select distinct t.code,t.title,s.phone_number,s.id,s.paid_at,s.expires_at,p.title,p.delivery_channel,p.billing_period
 from public.horanet_alert_subscriptions s join public.horanet_alert_subscription_topics st on st.subscription_id=s.id
 join public.horanet_alert_topics t on t.code=st.topic_code join public.horanet_alert_plans p on p.code=s.plan_code
 where s.payment_status='paid' and s.status='active' and (s.expires_at is null or s.expires_at>now())
 and (p_topic_code is null or t.code=p_topic_code) order by t.title,s.phone_number;
end;$function$;
revoke all on function public.admin_list_horanet_alert_number_bank(text) from public,anon;
grant execute on function public.admin_list_horanet_alert_number_bank(text) to authenticated;
