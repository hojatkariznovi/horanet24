create or replace function public.admin_list_horanet_alert_recipients(p_news_id uuid,p_stage text default 'initial')
returns table(subscription_id uuid,phone_number text,plan_title text,delivery_channel text,topic_title text,news_title text,stage text,already_recorded boolean)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
 if p_stage not in ('initial','reminder') then raise exception 'مرحله ارسال معتبر نیست.'; end if;
 return query select s.id,s.phone_number,p.title,p.delivery_channel,t.title,n.title,p_stage,
 exists(select 1 from public.horanet_alert_dispatches d where d.news_id=n.id and d.subscription_id=s.id and d.stage=p_stage)
 from public.horanet_alert_news n join public.horanet_alert_subscription_topics st on st.topic_code=n.topic_code
 join public.horanet_alert_subscriptions s on s.id=st.subscription_id
 join public.horanet_alert_plans p on p.code=s.plan_code join public.horanet_alert_topics t on t.code=n.topic_code
 where n.id=p_news_id and s.payment_status='paid' and s.status='active' and (s.expires_at is null or s.expires_at>now())
 and ((p.delivery_channel='sms' and s.sms_consent) or (p.delivery_channel='voice' and s.voice_consent) or (p.delivery_channel='personal_call' and s.personal_call_consent))
 and (p_stage='initial' or (p_stage='reminder' and p.code='sms_daily_2' and p.billing_period='monthly'))
 order by s.phone_number;
end $$;
create or replace function public.admin_record_horanet_alert_dispatch(p_news_id uuid,p_subscription_id uuid,p_stage text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid; v_channel text;
begin
 if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
 if p_stage not in ('initial','reminder') then raise exception 'مرحله ارسال معتبر نیست.'; end if;
 select p.delivery_channel into v_channel from public.horanet_alert_subscriptions s
 join public.horanet_alert_plans p on p.code=s.plan_code join public.horanet_alert_subscription_topics st on st.subscription_id=s.id
 join public.horanet_alert_news n on n.topic_code=st.topic_code
 where s.id=p_subscription_id and n.id=p_news_id and s.payment_status='paid' and s.status='active'
 and (s.expires_at is null or s.expires_at>now())
 and ((p.delivery_channel='sms' and s.sms_consent) or (p.delivery_channel='voice' and s.voice_consent) or (p.delivery_channel='personal_call' and s.personal_call_consent))
 and (p_stage='initial' or (p_stage='reminder' and p.code='sms_daily_2' and p.billing_period='monthly')) limit 1;
 if v_channel is null then raise exception 'این مشترک برای این مرحله، اشتراک فعال و شرایط ارسال معتبر ندارد.'; end if;
 insert into public.horanet_alert_dispatches(news_id,subscription_id,stage,channel,recorded_by)
 values(p_news_id,p_subscription_id,p_stage,v_channel,auth.uid()) returning id into v_id;
 return v_id;
exception when unique_violation then raise exception 'این مرحله قبلاً برای این مشترک ثبت شده است.';
end $$;