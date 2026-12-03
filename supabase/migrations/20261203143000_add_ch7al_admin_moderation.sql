create table if not exists public.ch7al_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.ch7al_admins enable row level security;

create or replace function public.is_ch7al_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.ch7al_admins
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_ch7al_admin() from public;
grant execute on function public.is_ch7al_admin() to authenticated;

create policy "CH7AL admins can read admin roster"
on public.ch7al_admins for select to authenticated
using (public.is_ch7al_admin());

create policy "CH7AL admins can manage catalog categories"
on public.ch7al_categories for all to authenticated
using (public.is_ch7al_admin())
with check (public.is_ch7al_admin());

create policy "CH7AL admins can manage catalog items"
on public.ch7al_items for all to authenticated
using (public.is_ch7al_admin())
with check (public.is_ch7al_admin());

create policy "CH7AL admins can manage price observations"
on public.ch7al_price_observations for all to authenticated
using (public.is_ch7al_admin())
with check (public.is_ch7al_admin());

grant select, insert, update, delete on public.ch7al_categories, public.ch7al_items, public.ch7al_price_observations to authenticated;
