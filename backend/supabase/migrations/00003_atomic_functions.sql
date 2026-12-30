-- ============================================================================
-- LearnQuest — Atomic Database Functions (Migration 00003)
-- Prevents duplicate XP rewards and guarantees fail-closed AI quota accounting.
-- ============================================================================

-- 1. Idempotent XP award function (prevents duplicate rewards)
create or replace function public.award_xp_idempotent(
  p_user_id uuid,
  p_idempotency_key text,
  p_source_type text,
  p_amount integer,
  p_description text default ''
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inserted integer;
  v_new_xp integer;
  v_new_level integer;
begin
  if p_amount <= 0 then
    return false;
  end if;

  insert into public.xp_transactions (user_id, idempotency_key, source_type, amount, description)
  values (p_user_id, p_idempotency_key, p_source_type, p_amount, p_description)
  on conflict (idempotency_key) do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return false;
  end if;

  update public.profiles
  set xp = xp + p_amount
  where id = p_user_id
  returning xp into v_new_xp;

  v_new_level := greatest(1, floor(v_new_xp / 300) + 1);
  update public.profiles set level = v_new_level where id = p_user_id;

  return true;
end;
$$;

-- 2. Atomic fail-closed reservation for FLUX-2-klein-4b AI note image generation
-- Called strictly by Cloudflare Worker using service_role after JWT verification.
create or replace function public.reserve_ai_image_quota(
  p_user_id uuid,
  p_estimated_neurons integer,
  p_daily_user_limit integer default 10,
  p_daily_global_budget integer default 8000
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_global public.ai_global_daily_usage%rowtype;
  v_user public.ai_user_daily_usage%rowtype;
begin
  if p_estimated_neurons <= 0 then
    return jsonb_build_object('allowed', false, 'reason', 'INVALID_NEURON_ESTIMATE');
  end if;

  -- Lock global row first to avoid deadlocks across concurrent requests
  insert into public.ai_global_daily_usage (utc_day, budget_neurons)
  values (v_day, p_daily_global_budget)
  on conflict (utc_day) do nothing;

  select * into v_global
  from public.ai_global_daily_usage
  where utc_day = v_day
  for update;

  if v_global.halted or (v_global.consumed_neurons + v_global.reserved_neurons + p_estimated_neurons > v_global.budget_neurons) then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'GLOBAL_BUDGET_EXCEEDED',
      'utc_day', v_day,
      'remaining_neurons', greatest(0, v_global.budget_neurons - v_global.consumed_neurons - v_global.reserved_neurons)
    );
  end if;

  -- Lock per-user daily row
  insert into public.ai_user_daily_usage (user_id, utc_day)
  values (p_user_id, v_day)
  on conflict (user_id, utc_day) do nothing;

  select * into v_user
  from public.ai_user_daily_usage
  where user_id = p_user_id and utc_day = v_day
  for update;

  if (v_user.succeeded_count + v_user.reserved_count) >= p_daily_user_limit then
    return jsonb_build_object(
      'allowed', false,
      'reason', 'USER_DAILY_LIMIT_REACHED',
      'utc_day', v_day,
      'used_today', v_user.succeeded_count + v_user.reserved_count
    );
  end if;

  update public.ai_global_daily_usage
  set reserved_neurons = reserved_neurons + p_estimated_neurons,
      updated_at = now()
  where utc_day = v_day;

  update public.ai_user_daily_usage
  set reserved_count = reserved_count + 1,
      updated_at = now()
  where user_id = p_user_id and utc_day = v_day;

  return jsonb_build_object(
    'allowed', true,
    'utc_day', v_day,
    'reserved_neurons', p_estimated_neurons,
    'user_remaining_after', p_daily_user_limit - (v_user.succeeded_count + v_user.reserved_count + 1)
  );
end;
$$;
