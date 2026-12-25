update public.horanet_alert_plans
set is_active = false
where code in ('sms_monthly','voice_monthly','combo_monthly','personal_monthly');
