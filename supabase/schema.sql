create extension if not exists "pgcrypto";

create table if not exists public.monsters (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  cr text not null,
  cr_value numeric not null,
  xp integer not null,
  type text not null,
  subtypes text[] not null default '{}',
  size text not null,
  environment text[] not null default '{}',
  ac integer not null,
  hp integer not null,
  fort integer not null,
  reflex integer not null,
  will integer not null,
  attacks jsonb not null default '[]'::jsonb,
  skills jsonb not null default '[]'::jsonb,
  special_abilities text[] not null default '{}',
  roles text[] not null default '{}',
  source_book text not null,
  source_page text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.monster_tags (
  id uuid primary key default gen_random_uuid(),
  monster_id uuid not null references public.monsters(id) on delete cascade,
  tag text not null,
  tag_type text not null default 'manual',
  created_at timestamptz not null default now(),
  unique (monster_id, tag)
);

create table if not exists public.encounter_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null,
  party_size integer not null,
  party_level integer not null,
  adjusted_apl integer not null,
  encounter_count integer not null,
  difficulty_curve text not null,
  theme text not null,
  monster_type text not null,
  terrain text not null,
  resource_pressure text not null,
  combat_simulator_mode boolean not null default true,
  seed text not null,
  share_token text not null unique,
  snapshot jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.encounters (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.encounter_sessions(id) on delete cascade,
  encounter_index integer not null,
  title text not null,
  theme text not null,
  target_cr text not null,
  target_cr_value numeric not null,
  xp_budget integer not null,
  xp_used integer not null,
  over_budget boolean not null default false,
  terrain_features jsonb not null default '[]'::jsonb,
  starting_positions jsonb not null default '[]'::jsonb,
  tactics jsonb not null default '[]'::jsonb,
  scaling_notes jsonb not null default '[]'::jsonb,
  resource_pressure_notes jsonb not null default '[]'::jsonb,
  budget_notes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.encounter_monsters (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  monster_id uuid references public.monsters(id) on delete set null,
  monster_slug text not null,
  monster_name text not null,
  cr text not null,
  cr_value numeric not null,
  xp integer not null,
  locked boolean not null default false,
  role text not null default 'support',
  notes text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.custom_hazards (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  name text not null,
  cr text not null,
  cr_value numeric not null,
  xp integer not null,
  terrain_tags text[] not null default '{}',
  skill_checks jsonb not null default '[]'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.saved_skill_checks (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  skill text not null,
  dc integer not null,
  purpose text not null,
  success text not null,
  failure text not null,
  created_at timestamptz not null default now()
);

create index if not exists monsters_cr_idx on public.monsters (cr_value);
create index if not exists monsters_type_idx on public.monsters (type);
create index if not exists monsters_environment_idx on public.monsters using gin (environment);
create index if not exists monster_tags_tag_idx on public.monster_tags (tag);
create index if not exists encounter_sessions_user_idx on public.encounter_sessions (user_id);
create index if not exists encounters_session_idx on public.encounters (session_id);
create index if not exists encounter_monsters_encounter_idx on public.encounter_monsters (encounter_id);
create index if not exists custom_hazards_encounter_idx on public.custom_hazards (encounter_id);
create index if not exists saved_skill_checks_encounter_idx on public.saved_skill_checks (encounter_id);

alter table public.monsters enable row level security;
alter table public.monster_tags enable row level security;
alter table public.encounter_sessions enable row level security;
alter table public.encounters enable row level security;
alter table public.encounter_monsters enable row level security;
alter table public.custom_hazards enable row level security;
alter table public.saved_skill_checks enable row level security;

create policy "Public can read monsters" on public.monsters for select using (true);
create policy "Public can read monster tags" on public.monster_tags for select using (true);

create policy "Owners can read sessions" on public.encounter_sessions
  for select using (auth.uid() = user_id or is_public);
create policy "Owners can insert sessions" on public.encounter_sessions
  for insert with check (auth.uid() = user_id or user_id is null);
create policy "Owners can update sessions" on public.encounter_sessions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Owners can delete sessions" on public.encounter_sessions
  for delete using (auth.uid() = user_id);

create policy "Owners can read encounters" on public.encounters
  for select using (
    exists (
      select 1 from public.encounter_sessions s
      where s.id = session_id and (s.user_id = auth.uid() or s.is_public)
    )
  );
create policy "Owners can insert encounters" on public.encounters
  for insert with check (
    exists (
      select 1 from public.encounter_sessions s
      where s.id = session_id and (s.user_id = auth.uid() or s.user_id is null)
    )
  );
create policy "Owners can update encounters" on public.encounters
  for update using (
    exists (
      select 1 from public.encounter_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.encounter_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );
create policy "Owners can delete encounters" on public.encounters
  for delete using (
    exists (
      select 1 from public.encounter_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

create policy "Owners can read encounter monsters" on public.encounter_monsters
  for select using (
    exists (
      select 1
      from public.encounters e
      join public.encounter_sessions s on s.id = e.session_id
      where e.id = encounter_id and (s.user_id = auth.uid() or s.is_public)
    )
  );
create policy "Owners can insert encounter monsters" on public.encounter_monsters
  for insert with check (
    exists (
      select 1
      from public.encounters e
      join public.encounter_sessions s on s.id = e.session_id
      where e.id = encounter_id and (s.user_id = auth.uid() or s.user_id is null)
    )
  );
create policy "Owners can update encounter monsters" on public.encounter_monsters
  for update using (
    exists (
      select 1
      from public.encounters e
      join public.encounter_sessions s on s.id = e.session_id
      where e.id = encounter_id and s.user_id = auth.uid()
    )
  ) with check (
    exists (
      select 1
      from public.encounters e
      join public.encounter_sessions s on s.id = e.session_id
      where e.id = encounter_id and s.user_id = auth.uid()
    )
  );
create policy "Owners can delete encounter monsters" on public.encounter_monsters
  for delete using (
    exists (
      select 1
      from public.encounters e
      join public.encounter_sessions s on s.id = e.session_id
      where e.id = encounter_id and s.user_id = auth.uid()
    )
  );

create policy "Owners can read hazards" on public.custom_hazards
  for select using (
    exists (
      select 1
      from public.encounters e
      join public.encounter_sessions s on s.id = e.session_id
      where e.id = encounter_id and (s.user_id = auth.uid() or s.is_public)
    )
  );
create policy "Owners can read skill checks" on public.saved_skill_checks
  for select using (
    exists (
      select 1
      from public.encounters e
      join public.encounter_sessions s on s.id = e.session_id
      where e.id = encounter_id and (s.user_id = auth.uid() or s.is_public)
    )
  );
