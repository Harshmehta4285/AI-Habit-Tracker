-- ============================================================
-- AI Habit Coach — Core schema (MVP slice)
-- Covers: profiles, habits, habit_logs, journal, mood_entries,
--         audit_logs, activity_logs
-- Soft delete on every table via is_deleted / deleted_at / deleted_by
-- ============================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- ENUMS
-- ------------------------------------------------------------
create type app_role as enum ('super_admin', 'admin', 'manager', 'coach', 'premium_user', 'free_user', 'guest');
create type habit_frequency as enum ('daily', 'weekly', 'custom');
create type habit_status as enum ('active', 'paused', 'archived');

-- ------------------------------------------------------------
-- PROFILES (1:1 with auth.users)
-- ------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  role app_role not null default 'free_user',
  timezone text not null default 'UTC',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id)
);

-- ------------------------------------------------------------
-- HABITS
-- ------------------------------------------------------------
create table public.habits (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'general',
  frequency habit_frequency not null default 'daily',
  target_days_per_week int not null default 7 check (target_days_per_week between 1 and 7),
  reminder_time time,
  color text not null default '#6366f1',
  status habit_status not null default 'active',
  current_streak int not null default 0,
  longest_streak int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id)
);

create index habits_user_id_idx on public.habits(user_id) where is_deleted = false;
create index habits_status_idx on public.habits(status) where is_deleted = false;

-- ------------------------------------------------------------
-- HABIT LOGS (completion check-ins)
-- ------------------------------------------------------------
create table public.habit_logs (
  id uuid primary key default uuid_generate_v4(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  completed_on date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id),
  unique (habit_id, completed_on)
);

create index habit_logs_habit_id_idx on public.habit_logs(habit_id) where is_deleted = false;
create index habit_logs_user_date_idx on public.habit_logs(user_id, completed_on) where is_deleted = false;

-- ------------------------------------------------------------
-- MOOD ENTRIES
-- ------------------------------------------------------------
create table public.mood_entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_on date not null default current_date,
  score int not null check (score between 1 and 5),
  note text,
  created_at timestamptz not null default now(),
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id),
  unique (user_id, logged_on)
);

-- ------------------------------------------------------------
-- JOURNAL
-- ------------------------------------------------------------
create table public.journal_entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  content text not null,
  entry_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id)
);

-- ------------------------------------------------------------
-- AI COACH CONVERSATIONS + MESSAGES
-- ------------------------------------------------------------
create table public.ai_conversations (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  is_deleted boolean not null default false,
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id)
);

create table public.ai_messages (
  id uuid primary key default uuid_generate_v4(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ACTIVITY LOGS (append-only — every CRUD op)
-- ------------------------------------------------------------
create table public.activity_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete set null,
  action text not null,                -- e.g. 'habit.created', 'habit.deleted'
  entity_type text not null,           -- e.g. 'habit'
  entity_id uuid,
  metadata jsonb not null default '{}',
  ip_address text,
  user_agent text,
  session_id text,
  created_at timestamptz not null default now()
);

create index activity_logs_user_idx on public.activity_logs(user_id, created_at desc);
create index activity_logs_entity_idx on public.activity_logs(entity_type, entity_id);

-- ------------------------------------------------------------
-- AUDIT LOGS (field-level, for selected sensitive fields)
-- ------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default uuid_generate_v4(),
  entity_type text not null,
  entity_id uuid not null,
  field_name text not null,
  previous_value text,
  new_value text,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

create index audit_logs_entity_idx on public.audit_logs(entity_type, entity_id, updated_at desc);

-- ------------------------------------------------------------
-- updated_at trigger helper
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.habits
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.journal_entries
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.ai_conversations
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- New user -> profile bootstrap
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.mood_entries enable row level security;
alter table public.journal_entries enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.activity_logs enable row level security;
alter table public.audit_logs enable row level security;

-- Helper: is the current user an admin/super_admin?
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'super_admin')
  );
$$ language sql security definer stable;

-- PROFILES
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- HABITS
create policy "habits_select_own" on public.habits
  for select using (user_id = auth.uid() or public.is_admin());
create policy "habits_insert_own" on public.habits
  for insert with check (user_id = auth.uid());
create policy "habits_update_own" on public.habits
  for update using (user_id = auth.uid() or public.is_admin());
create policy "habits_delete_own" on public.habits
  for delete using (user_id = auth.uid() or public.is_admin());

-- HABIT LOGS
create policy "habit_logs_select_own" on public.habit_logs
  for select using (user_id = auth.uid() or public.is_admin());
create policy "habit_logs_insert_own" on public.habit_logs
  for insert with check (user_id = auth.uid());
create policy "habit_logs_update_own" on public.habit_logs
  for update using (user_id = auth.uid());
create policy "habit_logs_delete_own" on public.habit_logs
  for delete using (user_id = auth.uid());

-- MOOD ENTRIES
create policy "mood_select_own" on public.mood_entries
  for select using (user_id = auth.uid() or public.is_admin());
create policy "mood_insert_own" on public.mood_entries
  for insert with check (user_id = auth.uid());
create policy "mood_update_own" on public.mood_entries
  for update using (user_id = auth.uid());
create policy "mood_delete_own" on public.mood_entries
  for delete using (user_id = auth.uid());

-- JOURNAL
create policy "journal_select_own" on public.journal_entries
  for select using (user_id = auth.uid() or public.is_admin());
create policy "journal_insert_own" on public.journal_entries
  for insert with check (user_id = auth.uid());
create policy "journal_update_own" on public.journal_entries
  for update using (user_id = auth.uid());
create policy "journal_delete_own" on public.journal_entries
  for delete using (user_id = auth.uid());

-- AI CONVERSATIONS / MESSAGES
create policy "ai_conv_select_own" on public.ai_conversations
  for select using (user_id = auth.uid());
create policy "ai_conv_insert_own" on public.ai_conversations
  for insert with check (user_id = auth.uid());
create policy "ai_conv_update_own" on public.ai_conversations
  for update using (user_id = auth.uid());
create policy "ai_conv_delete_own" on public.ai_conversations
  for delete using (user_id = auth.uid());

create policy "ai_msg_select_own" on public.ai_messages
  for select using (user_id = auth.uid());
create policy "ai_msg_insert_own" on public.ai_messages
  for insert with check (user_id = auth.uid());

-- ACTIVITY LOGS — users see their own; admins see all; insert via service role only
create policy "activity_logs_select_own_or_admin" on public.activity_logs
  for select using (user_id = auth.uid() or public.is_admin());

-- AUDIT LOGS — admins only
create policy "audit_logs_select_admin" on public.audit_logs
  for select using (public.is_admin());
