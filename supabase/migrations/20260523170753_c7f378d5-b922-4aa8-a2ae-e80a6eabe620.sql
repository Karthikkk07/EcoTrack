
-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  eco_points integer not null default 0,
  current_streak integer not null default 0,
  last_activity_date date,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select using (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);

-- Activities
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('transport','diet','digital','home')),
  emitted_kg numeric not null default 0,
  saved_kg numeric not null default 0,
  details jsonb,
  created_at timestamptz not null default now()
);
alter table public.activities enable row level security;
create policy "own activities select" on public.activities for select using (auth.uid() = user_id);
create policy "own activities insert" on public.activities for insert with check (auth.uid() = user_id);
create policy "own activities delete" on public.activities for delete using (auth.uid() = user_id);
create index activities_user_created_idx on public.activities (user_id, created_at desc);

-- Quest completions
create table public.quest_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id text not null,
  points integer not null default 0,
  saved_kg numeric not null default 0,
  completed_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, quest_id, completed_date)
);
alter table public.quest_completions enable row level security;
create policy "own quests select" on public.quest_completions for select using (auth.uid() = user_id);
create policy "own quests insert" on public.quest_completions for insert with check (auth.uid() = user_id);
create policy "own quests delete" on public.quest_completions for delete using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
