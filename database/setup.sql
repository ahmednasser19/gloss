-- Gloss database. Paste this whole file into Supabase > SQL Editor and press Run.
-- Safe to run again: it never deletes your data.

create table if not exists public.sources (
  user_id    uuid   not null default auth.uid() references auth.users on delete cascade,
  id         uuid   not null,
  title      text   not null default '',
  author     text   not null default '',
  kind       text   not null default 'article' check (kind in ('book','article','note')),
  url        text   not null default '',
  cover      text   not null default '',
  created_at bigint not null,
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  bigint not null default 0,
  primary key (user_id, id)
);

create table if not exists public.highlights (
  user_id     uuid   not null default auth.uid() references auth.users on delete cascade,
  id          uuid   not null,
  source_id   uuid   not null,
  text        text   not null default '',
  note        text   not null default '',
  color       text   not null default 'yellow' check (color in ('yellow','pink','blue','green','orange')),
  tags        text[] not null default '{}',
  location    text   not null default '',
  favorite    boolean not null default false,
  review_at   bigint not null default 0,   -- 0 = new, -1 = never show in review
  review_step int    not null default 0,
  created_at  bigint not null,
  updated_at  bigint not null,
  deleted     boolean not null default false,
  synced_at   bigint not null default 0,
  primary key (user_id, id)
);

-- Added later, so they also reach a database that already exists.
alter table public.sources add column if not exists collections text[] not null default '{}';
-- Where the highlights of a merged source went. New ones for the old name follow them.
alter table public.sources add column if not exists merged_into uuid;

-- Codes that let the extension and iPhone shortcut add highlights without your password.
-- Only a fingerprint of each code is stored.
create table if not exists public.capture_codes (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  code_hash  text primary key,
  label      text not null default '',
  created_at timestamptz not null default now()
);
-- Shows in Settings whether a connection works.
alter table public.capture_codes add column if not exists last_used_at timestamptz;

-- Devices that want a daily reminder. endpoint is the address their browser gave for it.
create table if not exists public.reminders (
  endpoint   text primary key check (endpoint like 'https://%'),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  at_minute  int  not null check (at_minute between 0 and 1439), -- minutes after midnight
  time_zone  text not null,
  last_sent  date,
  created_at timestamptz not null default now()
);
create index if not exists reminders_user on public.reminders (user_id);

-- The one key pair that signs reminders. Only the server function can read it.
create table if not exists public.push_keys (
  id          boolean primary key default true check (id),
  public_key  text  not null,
  private_key jsonb not null
);

create index if not exists sources_sync    on public.sources    (user_id, synced_at, id);
create index if not exists highlights_sync on public.highlights (user_id, synced_at, id);

-- Newest edit wins; every accepted write gets a server stamp the devices sync from.
create or replace function public.gloss_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then return null; end if;
  new.synced_at := (extract(epoch from clock_timestamp()) * 1000000)::bigint;
  return new;
end $$;

drop trigger if exists gloss_stamp on public.sources;
drop trigger if exists gloss_stamp on public.highlights;
create trigger gloss_stamp before insert or update on public.sources    for each row execute function public.gloss_stamp();
create trigger gloss_stamp before insert or update on public.highlights for each row execute function public.gloss_stamp();

-- Each person can only ever see their own rows.
alter table public.sources       enable row level security;
alter table public.highlights    enable row level security;
alter table public.capture_codes enable row level security;
alter table public.reminders     enable row level security;
alter table public.push_keys     enable row level security; -- and no policy: nobody signed in may read it
drop policy if exists own on public.sources;
drop policy if exists own on public.highlights;
drop policy if exists own on public.capture_codes;
drop policy if exists own on public.reminders;
create policy own on public.sources       for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.highlights    for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.capture_codes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.reminders     for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.sources, public.highlights, public.capture_codes, public.reminders from anon;
revoke all on public.push_keys from anon, authenticated;
grant select, insert, update, delete on public.sources, public.highlights, public.capture_codes, public.reminders to authenticated;
grant select, insert on public.push_keys to service_role;
grant select, update, delete on public.reminders to service_role;
grant select on public.highlights to service_role;

-- Stable ids, so importing the same thing twice never makes duplicates.
-- app/src/lib/ids.ts computes the same values. Keep both the same.
create or replace function public.gloss_id(k text) returns uuid
language sql immutable set search_path = '' as $$
  select substr(encode(sha256(convert_to(k, 'UTF8')), 'hex'), 1, 32)::uuid
$$;

create or replace function public.gloss_squash(t text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(coalesce(t, ''), '[ \t\n\r\f\v]+', ' ', 'g'))
$$;

create or replace function public.gloss_source_key(kind text, title text, url text) returns text
language plpgsql immutable set search_path = '' as $$
declare u text := btrim(coalesce(url, ''));
begin
  if kind = 'book' then
    -- Leaves out words in brackets, such as an edition, but keeps a volume number.
    return 'book:' || public.gloss_squash(regexp_replace(lower(title),
      '\((?![^)]*(?:vol|volume|book|part|#)[. ]*[0-9])(?! *[0-9]{1,3} *\))[^)]*\)', ' ', 'g'));
  end if;
  if u = '' then return 'title:' || lower(public.gloss_squash(title)); end if;
  u := regexp_replace(u, '#.*$', '');
  u := regexp_replace(u, '^https?://(www\.)?', '');
  u := regexp_replace(u, '([?&])(utm_[^=&]*|source|sk|gi|fbclid|gclid|mc_cid|mc_eid)=[^&]*', '\1', 'g');
  u := regexp_replace(u, '&+', '&', 'g');
  u := regexp_replace(u, '\?&', '?');
  u := regexp_replace(u, '[?&]+$', '');
  u := regexp_replace(u, '/+$', '');
  return 'url:' || u;
end $$;

-- Called by the extension. live = you just did this by hand, so it may restore or change
-- an existing highlight. Bulk imports never bring back something you deleted.
create or replace function public.capture(p_code text, p_items jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid; it jsonb; s jsonb; sid uuid; hid uuid; target uuid; n int := 0;
  ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  k text; ttl text; link text; pic text; body text; nt text; col text; live boolean; at bigint; tg text[];
begin
  update public.capture_codes set last_used_at = now()
   where code_hash = encode(sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex')
  returning user_id into uid;
  if uid is null then raise exception 'This connection code is no longer valid' using errcode = '28000'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 500 then
    raise exception 'Send up to 500 highlights at a time' using errcode = '22023';
  end if;

  for it in select value from jsonb_array_elements(p_items) loop
    s    := coalesce(it->'source', '{}');
    k    := case when s->>'kind' in ('book','article','note') then s->>'kind' else 'article' end;
    -- Only web addresses, so a link can never run code.
    link := case when s->>'url'   ~* '^https?://' then s->>'url'   else '' end;
    pic  := case when s->>'cover' ~* '^https?://' then s->>'cover' else '' end;
    ttl  := left(coalesce(nullif(public.gloss_squash(s->>'title'), ''), nullif(link, ''), 'Quick notes'), 500);
    body := left(btrim(coalesce(it->>'text', '')), 20000);
    nt   := left(btrim(coalesce(it->>'note', '')), 20000);
    col  := case when it->>'color' in ('yellow','pink','blue','green','orange') then it->>'color' else 'yellow' end;
    live := coalesce((it->>'live')::boolean, false);
    at   := least(greatest(coalesce((it->>'created_at')::bigint, ms), 0), ms);
    tg   := case when jsonb_typeof(it->'tags') = 'array'
                 then array(select left(btrim(t.tag), 100) from jsonb_array_elements_text(it->'tags') as t(tag)
                             where btrim(t.tag) <> '' limit 50) else '{}' end;
    continue when body = '' and nt = '';
    sid := public.gloss_id(public.gloss_source_key(k, ttl, link));
    hid := public.gloss_id(sid::text || '|' || case when body <> '' then public.gloss_squash(body) else 'note:' || public.gloss_squash(nt) end);

    if coalesce((it->>'deleted')::boolean, false) then
      update public.highlights h set deleted = true, updated_at = greatest(ms, h.updated_at + 1)
       where h.user_id = uid and h.id = hid;
    else
      insert into public.sources as x (user_id, id, title, author, kind, url, cover, created_at, updated_at)
      values (uid, sid, ttl, left(coalesce(s->>'author', ''), 300), k, left(link, 2000),
              left(pic, 2000), ms, ms)
      on conflict (user_id, id) do update
        set deleted = false, updated_at = greatest(ms, x.updated_at + 1),
            author = coalesce(nullif(x.author, ''), excluded.author),
            cover  = coalesce(nullif(x.cover, ''), excluded.cover)
        where (x.deleted and live) or (x.cover = '' and excluded.cover <> '');

      -- hid still comes from the old name, so nothing is saved twice after merging.
      select coalesce(x.merged_into, sid) into target from public.sources x where x.user_id = uid and x.id = sid;

      insert into public.highlights as h (user_id, id, source_id, text, note, color, tags, location, created_at, updated_at)
      values (uid, hid, target, body, nt, col, tg, left(coalesce(it->>'location', ''), 100), at, ms)
      on conflict (user_id, id) do update
        set updated_at = greatest(ms, h.updated_at + 1),
            deleted = case when live then false else h.deleted end,
            color   = case when live and it->>'color' in ('yellow','pink','blue','green','orange') then excluded.color else h.color end,
            note    = case when live and it ? 'note' then excluded.note
                           when h.note = '' then excluded.note else h.note end
        where live or (h.note = '' and excluded.note <> '');
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- A flat version that is easy to call from an iPhone or iPad shortcut.
-- p_image_text: the text read from a shared picture. Medium shares a highlight as a picture that shows
-- the author, the passage, "— Title" and "medium.com/...", each on its own lines.
drop function if exists public.quick_capture(text, text, text, text, text); -- the version without p_image_text
create or replace function public.quick_capture(
  p_code text, p_text text default '', p_url text default '', p_title text default '',
  p_note text default '', p_image_text text default '')
returns int language plpgsql security definer set search_path = '' as $$
declare
  has_picture boolean := btrim(coalesce(p_image_text, ''), E' \r\n\t') <> '';
  body text := coalesce(p_text, '');
  link text := coalesce(substring(p_url from 'https?://\S+'), substring(p_text from 'https?://\S+'), '');
  ttl text := btrim(coalesce(p_title, ''));
  author text := '';
  lines text[]; total int; site_at int; title_at int; author_at int := 1;
  handle text; name text;
begin
  -- iPhones may glue other letters to a Medium address, which ends in 12 fixed characters.
  link := regexp_replace(link, '^(https?://[^?#]*-[0-9a-f]{12})[a-z]+$', '\1');

  lines := array(
    select btrim(l.line)
      from regexp_split_to_table(case when has_picture then p_image_text else p_text end, '[\r\n]+')
           with ordinality as l(line, n)
     where btrim(l.line) <> '' and l.line !~* '^\s*(Image|https?://\S+)\s*$'
     order by l.n);
  total := cardinality(lines);

  -- The line with only the site's address, and above it the title, which starts with a dash.
  for i in reverse total .. 4 loop
    if lines[i] ~* '^medium\.com(/\S*)?$' or (has_picture and lines[i] ~* '^[a-z0-9.-]+\.[a-z]{2,}(/\S*)?$') then
      site_at := i; exit;
    end if;
  end loop;
  if site_at is not null then
    for i in reverse site_at - 1 .. greatest(3, site_at - 3) loop
      if lines[i] ~ '^[—–-]' then title_at := i; exit; end if;
    end loop;
    if title_at is null and lines[site_at] ~* '^medium\.com' then title_at := site_at - 1; end if;
  end if;

  if title_at is not null then
    -- Words inside the author's profile picture come first. The real name looks like the @name in the
    -- address, or else like the line above it.
    handle := regexp_replace(lower(coalesce(substring(lines[site_at] from '@(\S+)'), '')), '[^a-z0-9]', '', 'g');
    for i in 1 .. least(3, title_at - 2) loop
      name := regexp_replace(lower(lines[i]), '[^a-z0-9]', '', 'g');
      if length(name) >= 4 and length(handle) >= 4 and (starts_with(handle, name) or starts_with(name, handle)) and length(lines[i]) <= 60 then
        author_at := i;
      elsif i = 2 and author_at = 1 and length(name) between 4 and 40
        and left(name, 4) = left(regexp_replace(lower(lines[1]), '[^a-z0-9]', '', 'g'), 4) then
        author_at := 2;
      end if;
    end loop;
    author := lines[author_at];
    body := array_to_string(lines[author_at + 1:title_at - 1], ' ');
    if ttl = '' then
      ttl := regexp_replace(array_to_string(lines[title_at:site_at - 1], ' '), '^[—–-]+\s*', '');
    end if;
  elsif has_picture then
    body := array_to_string(lines, ' ');
  elsif total = 0 and link <> '' then
    raise exception 'Only a link was shared. Select or copy some text first.' using errcode = '22023';
  end if;

  return public.capture(p_code, jsonb_build_array(jsonb_build_object(
    'text', body, 'live', true,
    'source', jsonb_build_object('title', ttl, 'author', author, 'url', link,
      'kind', case when link = '' and title_at is null then 'note' else 'article' end))
    -- only when there is a note, so saving a passage again keeps the note it already has
    || case when coalesce(p_note, '') = '' then '{}'::jsonb else jsonb_build_object('note', p_note) end));
end $$;

-- The devices whose reminder time came within the last hour, each once a day, and only when there is
-- something to review. Called by the server function.
create or replace function public.claim_reminders() returns table (endpoint text)
language sql set search_path = '' as $$
  update public.reminders r set last_sent = (now() at time zone r.time_zone)::date
   where r.last_sent is distinct from (now() at time zone r.time_zone)::date
     and extract(epoch from (now() at time zone r.time_zone)::time) / 60 - r.at_minute between 0 and 60
     and exists (select 1 from public.highlights h
                  where h.user_id = r.user_id and not h.deleted
                    and h.review_at between 0 and extract(epoch from now()) * 1000)
  returning r.endpoint
$$;
revoke execute on function public.claim_reminders() from public, anon, authenticated;
grant execute on function public.claim_reminders() to service_role;

-- Helpers for the functions above. Nobody needs to call them from outside.
revoke execute on function public.gloss_id(text), public.gloss_squash(text), public.gloss_source_key(text, text, text)
  from public, anon, authenticated;

revoke execute on function public.capture(text, jsonb) from public;
revoke execute on function public.quick_capture(text, text, text, text, text, text) from public;
grant execute on function public.capture(text, jsonb) to anon, authenticated;
grant execute on function public.quick_capture(text, text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
