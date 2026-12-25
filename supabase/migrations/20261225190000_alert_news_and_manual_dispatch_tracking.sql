create table if not exists public.horanet_alert_news (
 id uuid primary key default gen_random_uuid(),
 topic_code text not null references public.horanet_alert_topics(code),
 title text not null,
 summary text,
 source_url text,
 published_at timestamptz not null default now(),
 deadline_at timestamptz,
 created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 check (deadline_at is null or deadline_at > published_at)
);
create table if not exists public.horanet_alert_dispatches (
 id uuid primary key default gen_random_uuid(),
 news_id uuid not null references public.horanet_alert_news(id) on delete cascade,
 subscription_id uuid not null references public.horanet_alert_subscriptions(id) on delete cascade,
 stage text not null check (stage in ('initial','reminder')),
 channel text not null check (channel in ('sms','voice','personal_call')),
 sent_at timestamptz not null default now(),
 recorded_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),
 unique(news_id,subscription_id,stage)
);
create index if not exists horanet_alert_news_topic_published_idx on public.horanet_alert_news(topic_code,published_at desc);
create index if not exists horanet_alert_dispatches_subscription_idx on public.horanet_alert_dispatches(subscription_id,sent_at desc);
alter table public.horanet_alert_news enable row level security;
alter table public.horanet_alert_dispatches enable row level security;
revoke all on public.horanet_alert_news from anon, authenticated;
revoke all on public.horanet_alert_dispatches from anon, authenticated;

create or replace function public.admin_create_horanet_alert_news(p_topic_code text,p_title text,p_summary text default null,p_source_url text default null,p_published_at timestamptz default now(),p_deadline_at timestamptz default null)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid;
begin
 if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
 if not exists(select 1 from public.horanet_alert_topics where code=p_topic_code and is_active) then raise exception 'دسته‌بندی معتبر نیست.'; end if;
 if length(trim(coalesce(p_title,'')))<4 then raise exception 'عنوان خبر کوتاه یا خالی است.'; end if;
 if p_deadline_at is not null and p_deadline_at<=p_published_at then raise exception 'مهلت خبر باید بعد از زمان انتشار باشد.'; end if;
 insert into public.horanet_alert_news(topic_code,title,summary,source_url,published_at,deadline_at,created_by)
 values(p_topic_code,trim(p_title),nullif(trim(p_summary),''),nullif(trim(p_source_url),''),p_published_at,p_deadline_at,auth.uid()) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.admin_create_horanet_alert_news(text,text,text,text,timestamptz,timestamptz) from public,anon;
grant execute on function public.admin_create_horanet_alert_news(text,text,text,text,timestamptz,timestamptz) to authenticated;

create or replace function public.admin_list_horanet_alert_news()
returns table(id uuid,topic_code text,topic_title text,title text,summary text,source_url text,published_at timestamptz,deadline_at timestamptz,created_at timestamptz,initial_count bigint,reminder_count bigint)
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.uid() is null or not exists(select 1 from public.site_admins where user_id=auth.uid()) then raise exception 'دسترسی مدیر لازم است.'; end if;
 return query select n.id,n.topic_code,t.title,n.title,n.summary,n.source_url,n.published_at,n.deadline_at,n.created_at,
 count(d.id) filter(where d.stage='initial'),count(d.id) filter(where d.stage='reminder')
 from public.horanet_alert_news n join public.horanet_alert_topics t on t.code=n.topic_code
 left join public.horanet_alert_dispatches d on d.news_id=n.id
 group by n.id,t.title order by n.published_at desc;
end $$;
revoke all on function public.admin_list_horanet_alert_news() from public,anon;
grant execute on function public.admin_list_horanet_alert_news() to authenticated;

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
 order by s.phone_number;
end $$;
revoke all on function public.admin_list_horanet_alert_recipients(uuid,text) from public,anon;
grant execute on function public.admin_list_horanet_alert_recipients(uuid,text) to authenticated;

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
 and ((p.delivery_channel='sms' and s.sms_consent) or (p.delivery_channel='voice' and s.voice_consent) or (p.delivery_channel='personal_call' and s.personal_call_consent)) limit 1;
 if v_channel is null then raise exception 'این مشترک برای این خبر، اشتراک فعال و رضایت معتبر ندارد.'; end if;
 insert into public.horanet_alert_dispatches(news_id,subscription_id,stage,channel,recorded_by)
 values(p_news_id,p_subscription_id,p_stage,v_channel,auth.uid()) returning id into v_id;
 return v_id;
exception when unique_violation then raise exception 'این مرحله قبلاً برای این مشترک ثبت شده است.';
end $$;
revoke all on function public.admin_record_horanet_alert_dispatch(uuid,uuid,text) from public,anon;
grant execute on function public.admin_record_horanet_alert_dispatch(uuid,uuid,text) to authenticated;