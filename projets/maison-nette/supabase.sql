-- Maison nette : base Supabase (à coller une fois dans SQL Editor puis Run)
-- Aucun compte : chaque foyer a une clé secrète (dans le lien partagé).
-- Les tables sont fermées (RLS sans règle) : on passe uniquement par les fonctions ci-dessous.

create table if not exists public.mn_foyers (
  id uuid primary key default gen_random_uuid(),
  cle text unique not null,
  donnees jsonb not null default '{}'::jsonb,   -- nom, personnes, pièces
  cree timestamptz not null default now(),
  maj timestamptz not null default now()
);

create table if not exists public.mn_taches (
  foyer uuid not null references public.mn_foyers(id) on delete cascade,
  id text not null,
  donnees jsonb not null,
  maj timestamptz not null default now(),
  primary key (foyer, id)
);

create table if not exists public.mn_faits (
  foyer uuid not null references public.mn_foyers(id) on delete cascade,
  tache text not null,
  jour date not null,                 -- date prévue de l'occurrence
  etat text not null check (etat in ('fait','saute')),
  par text,                           -- id de la personne
  quand timestamptz not null default now(),
  primary key (foyer, tache, jour)
);

alter table public.mn_foyers enable row level security;
alter table public.mn_taches enable row level security;
alter table public.mn_faits  enable row level security;
revoke all on public.mn_foyers, public.mn_taches, public.mn_faits from anon, authenticated;

-- retrouve le foyer à partir de la clé
create or replace function public.mn__foyer(p_cle text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.mn_foyers where cle = p_cle and length(p_cle) >= 32
$$;
revoke all on function public.mn__foyer(text) from public, anon, authenticated;

create or replace function public.mn_creer(p_donnees jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare k text := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
begin
  if octet_length(p_donnees::text) > 20000 then raise exception 'trop gros'; end if;
  insert into public.mn_foyers(cle, donnees) values (k, coalesce(p_donnees,'{}'::jsonb));
  return k;
end $$;

create or replace function public.mn_charger(p_cle text, p_depuis date default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f uuid := public.mn__foyer(p_cle); r jsonb;
begin
  if f is null then raise exception 'foyer introuvable'; end if;
  select jsonb_build_object(
    'foyer', (select donnees from public.mn_foyers where id = f),
    'taches', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'd', donnees)) from public.mn_taches where foyer = f), '[]'::jsonb),
    'faits', coalesce((select jsonb_agg(jsonb_build_object('t', tache, 'j', jour, 'e', etat, 'p', par, 'q', quand))
                       from public.mn_faits where foyer = f and jour >= coalesce(p_depuis, current_date - 400)), '[]'::jsonb)
  ) into r;
  return r;
end $$;

create or replace function public.mn_foyer_sauver(p_cle text, p_donnees jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.mn__foyer(p_cle);
begin
  if f is null then raise exception 'foyer introuvable'; end if;
  if octet_length(p_donnees::text) > 20000 then raise exception 'trop gros'; end if;
  update public.mn_foyers set donnees = p_donnees, maj = now() where id = f;
end $$;

create or replace function public.mn_tache_sauver(p_cle text, p_id text, p_donnees jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.mn__foyer(p_cle);
begin
  if f is null then raise exception 'foyer introuvable'; end if;
  if length(p_id) > 40 or octet_length(p_donnees::text) > 8000 then raise exception 'trop gros'; end if;
  if (select count(*) from public.mn_taches where foyer = f) >= 400
     and not exists (select 1 from public.mn_taches where foyer = f and id = p_id) then
    raise exception 'trop de tâches';
  end if;
  insert into public.mn_taches(foyer, id, donnees) values (f, p_id, p_donnees)
  on conflict (foyer, id) do update set donnees = excluded.donnees, maj = now();
end $$;

create or replace function public.mn_tache_suppr(p_cle text, p_id text) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.mn__foyer(p_cle);
begin
  if f is null then raise exception 'foyer introuvable'; end if;
  delete from public.mn_faits where foyer = f and tache = p_id;
  delete from public.mn_taches where foyer = f and id = p_id;
end $$;

-- p_etat : 'fait', 'saute' ou null (= annuler)
create or replace function public.mn_marquer(p_cle text, p_tache text, p_jour date, p_etat text, p_par text) returns void
language plpgsql security definer set search_path = public as $$
declare f uuid := public.mn__foyer(p_cle);
begin
  if f is null then raise exception 'foyer introuvable'; end if;
  if p_etat is null then
    delete from public.mn_faits where foyer = f and tache = p_tache and jour = p_jour;
  else
    if length(p_tache) > 40 or length(coalesce(p_par,'')) > 40 then raise exception 'trop gros'; end if;
    insert into public.mn_faits(foyer, tache, jour, etat, par) values (f, p_tache, p_jour, p_etat, p_par)
    on conflict (foyer, tache, jour) do update set etat = excluded.etat, par = excluded.par, quand = now();
  end if;
end $$;

revoke all on function public.mn_creer(jsonb), public.mn_charger(text, date), public.mn_foyer_sauver(text, jsonb),
  public.mn_tache_sauver(text, text, jsonb), public.mn_tache_suppr(text, text), public.mn_marquer(text, text, date, text, text)
  from public;
grant execute on function public.mn_creer(jsonb), public.mn_charger(text, date), public.mn_foyer_sauver(text, jsonb),
  public.mn_tache_sauver(text, text, jsonb), public.mn_tache_suppr(text, text), public.mn_marquer(text, text, date, text, text)
  to anon, authenticated;
