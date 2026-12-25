update public.horanet_alert_plans
set description=case code
 when 'voice_recorded_monthly' then 'تا یک تماس با پیام صوتی ضبط‌شده در روز؛ اشتراک ۳۰ روزه.'
 when 'personal_call_monthly' then 'تا یک تماس کارشناس حورانت در روز؛ اشتراک ۳۰ روزه.'
 else description end
where code in ('voice_recorded_monthly','personal_call_monthly');

create or replace function public.save_my_horanet_alert_preferences(
 p_phone text,p_plan_code text,p_topic_codes text[],p_sms_consent boolean default false,p_voice_consent boolean default false,p_personal_call_consent boolean default false
) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $function$
declare
 v_user uuid:=auth.uid(); v_subscription_id uuid; v_topic_count integer;
 v_phone text:=regexp_replace(coalesce(p_phone,''),'[^0-9+]','','g');
 v_channel text; v_period text; v_status text; v_payment_status text;
begin
 if v_user is null then raise exception 'برای ثبت تنظیمات ابتدا وارد حساب شو.'; end if;
 if v_phone !~ '^[+]?[0-9]{10,14}$' then raise exception 'شماره همراه معتبر وارد کن.'; end if;
 select delivery_channel,billing_period into v_channel,v_period from public.horanet_alert_plans where code=p_plan_code and is_active=true;
 if v_channel is null then raise exception 'طرح انتخاب‌شده معتبر نیست.'; end if;
 if v_channel='sms' and not coalesce(p_sms_consent,false) then raise exception 'رضایت دریافت پیامک را تأیید کن.'; end if;
 if v_channel='voice' and not coalesce(p_voice_consent,false) then raise exception 'رضایت دریافت تماس صوتی را تأیید کن.'; end if;
 if v_channel='personal_call' and not coalesce(p_personal_call_consent,false) then raise exception 'رضایت دریافت تماس کارشناس را تأیید کن.'; end if;
 if coalesce(array_length(p_topic_codes,1),0)<1 or array_length(p_topic_codes,1)>8 then raise exception 'حداقل یک و حداکثر هشت موضوع انتخاب کن.'; end if;
 if v_period='one_time' and array_length(p_topic_codes,1)<>1 then raise exception 'طرح بدون انقضا فقط برای یک موضوع مشخص است.'; end if;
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
