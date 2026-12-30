-- ============================================================================
-- LearnQuest — Auto-create profile & user_settings on signup (Migration 00004)
-- Eliminates any need for a service_role key in the frontend during signup.
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_initials text;
begin
  v_full_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1), 'Learner');
  v_initials := upper(left(v_full_name, 2));

  insert into public.profiles (id, email, full_name, avatar_initials)
  values (new.id, coalesce(new.email, ''), v_full_name, v_initials)
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
