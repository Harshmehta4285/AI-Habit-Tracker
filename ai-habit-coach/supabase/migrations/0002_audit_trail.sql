-- ============================================================
-- Field-level audit trail for habits
-- Tracks: title, frequency, reminder_time, status
-- ============================================================

create or replace function public.audit_habit_changes()
returns trigger as $$
begin
  if old.title is distinct from new.title then
    insert into public.audit_logs (entity_type, entity_id, field_name, previous_value, new_value, updated_by)
    values ('habit', new.id, 'title', old.title, new.title, auth.uid());
  end if;

  if old.frequency is distinct from new.frequency then
    insert into public.audit_logs (entity_type, entity_id, field_name, previous_value, new_value, updated_by)
    values ('habit', new.id, 'frequency', old.frequency::text, new.frequency::text, auth.uid());
  end if;

  if old.reminder_time is distinct from new.reminder_time then
    insert into public.audit_logs (entity_type, entity_id, field_name, previous_value, new_value, updated_by)
    values ('habit', new.id, 'reminder_time', old.reminder_time::text, new.reminder_time::text, auth.uid());
  end if;

  if old.status is distinct from new.status then
    insert into public.audit_logs (entity_type, entity_id, field_name, previous_value, new_value, updated_by)
    values ('habit', new.id, 'status', old.status::text, new.status::text, auth.uid());
  end if;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger habit_audit_trail
  after update on public.habits
  for each row execute function public.audit_habit_changes();

-- ============================================================
-- Activity log helper — call from server actions via RPC
-- (RLS-safe: security definer so it can insert for any authed user)
-- ============================================================
create or replace function public.log_activity(
  p_action text,
  p_entity_type text,
  p_entity_id uuid,
  p_metadata jsonb default '{}'
)
returns void as $$
begin
  insert into public.activity_logs (user_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), p_action, p_entity_type, p_entity_id, p_metadata);
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function public.log_activity to authenticated;
