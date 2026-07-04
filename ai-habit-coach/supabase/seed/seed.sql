-- ============================================================
-- Seed data for local development.
-- Run AFTER creating a test user via Supabase Auth (email/password
-- or Google), then replace :'user_id' below with that user's UUID.
--
-- psql example:
--   psql "$DATABASE_URL" -v user_id="'00000000-0000-0000-0000-000000000000'" -f supabase/seed/seed.sql
-- ============================================================

insert into public.habits (user_id, title, description, category, frequency, target_days_per_week, color, current_streak, longest_streak)
values
  (:user_id, 'Morning run', '20 minutes, doesn''t have to be fast', 'fitness', 'daily', 7, '#f97316', 4, 12),
  (:user_id, 'Read 20 pages', 'Fiction counts too', 'learning', 'daily', 7, '#6366f1', 9, 21),
  (:user_id, 'Meditate', '10 minutes, guided or silent', 'mindfulness', 'daily', 5, '#22c55e', 2, 8),
  (:user_id, 'Weekly budget review', 'Check spending against plan', 'finance', 'weekly', 1, '#eab308', 1, 3);

insert into public.mood_entries (user_id, logged_on, score, note)
select :user_id, (current_date - i), (3 + (random() * 2)::int - 1), null
from generate_series(0, 13) as i
on conflict (user_id, logged_on) do nothing;
