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