begin;

create table if not exists public.encuestas_entrega_calendarios_2027 (
  id uuid primary key default gen_random_uuid(),
  nombre text check (char_length(nombre) <= 500),
  local text check (char_length(local) <= 500),
  telefono text check (char_length(telefono) <= 12),
  mail text check (char_length(mail) <= 320),
  calendario_entregado boolean,
  created_at timestamptz not null default now()
);

alter table public.encuestas_entrega_calendarios_2027
  drop constraint if exists encuestas_entrega_calendarios_2027_telefono_check;
alter table public.encuestas_entrega_calendarios_2027
  add constraint encuestas_entrega_calendarios_2027_telefono_check
  check (telefono is null or telefono ~ '^\+56[29][0-9]{8}$') not valid;

alter table public.encuestas_entrega_calendarios_2027
  drop constraint if exists encuestas_entrega_calendarios_2027_mail_check;
alter table public.encuestas_entrega_calendarios_2027
  add constraint encuestas_entrega_calendarios_2027_mail_check
  check (mail is null or (
    char_length(mail) <= 320
    and mail ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  )) not valid;

alter table public.encuestas_entrega_calendarios_2027 enable row level security;
revoke all on public.encuestas_entrega_calendarios_2027 from public, anon, authenticated;
grant insert (nombre, local, telefono, mail, calendario_entregado)
  on public.encuestas_entrega_calendarios_2027 to anon;

drop policy if exists encuestas_entrega_calendarios_2027_insert_anon
  on public.encuestas_entrega_calendarios_2027;
create policy encuestas_entrega_calendarios_2027_insert_anon
  on public.encuestas_entrega_calendarios_2027 for insert to anon
  with check (true);

commit;
