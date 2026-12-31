-- Checks every 5 minutes whether a daily reminder is due. Run this after setup.sql and after putting the
-- "gloss" function online. Safe to run again. Change the address if your project is another one.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('gloss-reminders', '*/5 * * * *', $$
  select net.http_post(
    url  := 'https://oqjmedvuqwpwmjwvihpr.supabase.co/functions/v1/gloss',
    body := '{"action": "send-reminders"}'::jsonb
  )
  where exists (select 1 from public.reminders)
$$);
