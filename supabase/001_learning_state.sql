-- Hiyori V1.5: isolated, revisioned per-user learning snapshot.
begin;
create table if not exists public.hiyori_learning_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null default 1 check (revision > 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  updated_at timestamptz not null default now()
);
alter table public.hiyori_learning_state enable row level security;
revoke all on table public.hiyori_learning_state from anon, authenticated, public;
grant select on table public.hiyori_learning_state to authenticated;
grant insert (user_id, payload) on table public.hiyori_learning_state to authenticated;
grant update (payload) on table public.hiyori_learning_state to authenticated;
drop policy if exists hiyori_select_own on public.hiyori_learning_state;
create policy hiyori_select_own on public.hiyori_learning_state for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists hiyori_insert_own on public.hiyori_learning_state;
create policy hiyori_insert_own on public.hiyori_learning_state for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists hiyori_update_own on public.hiyori_learning_state;
create policy hiyori_update_own on public.hiyori_learning_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Server timestamps and revision increment; client compares the old revision atomically.
create or replace function public.hiyori_bump_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.hiyori_bump_revision() from public, anon, authenticated;
drop trigger if exists hiyori_revision on public.hiyori_learning_state;
create trigger hiyori_revision before update on public.hiyori_learning_state for each row execute function public.hiyori_bump_revision();
commit;
