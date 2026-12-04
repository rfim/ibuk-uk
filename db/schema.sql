-- IBUK · Neon Postgres schema (project ibuk-uk, London, database "ibuk")
-- Auth: Neon Auth (Better Auth). Browser access: Neon Data API + row-level security.
-- Stirring in Joy is NOT here: it runs on its own Supabase.
--
-- Every column below maps to a question in the Google Form it replaces:
--   profiles               ← "Selamat Datang di IBUK✨" (form join WA komunitas, bit.ly/ibuberdaya.uk)
--   volunteer_applications ← "Formulir Pendaftaran Volunteer Komunitas IBUK 2026/2027" (bit.ly/DaftarVolunteerIBUK)
--   book_orders            ← "Pemesanan Buku Rumah di Rantau" (bit.ly/PesanRumahdiRantau)
--   rsvps                  ← "RSVP: Year-End Gathering dan Peringatan Hari Ibu" (bit.ly/YearEndGatheringIBUK-PPIUK)
--   stories / story_*      ← Cerita IBUK, the members' microblog (new)

grant usage on schema public to anonymous, authenticated;

-- ───────────────────────── roles & helpers ─────────────────────────
create table member_roles (
  user_id text not null,
  role    text not null check (role in ('super_admin','membership','events','content','stories')),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

create or replace function public.has_role(r text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.user_id() is not null and exists (
    select 1 from public.member_roles
    where user_id = auth.user_id() and role in ('super_admin', r));
$$;

-- ───────────────────────── profiles (join form) ─────────────────────────
create table profiles (
  user_id      text primary key default auth.user_id(),
  email        text,
  -- Section A · Identitas & Domisili
  name         text not null check (length(name) between 1 and 120),
  whatsapp     text check (length(whatsapp) <= 30),
  instagram    text check (length(instagram) <= 60),
  home_city_id text check (length(home_city_id) <= 80),
  uk_city      text check (length(uk_city) <= 80),
  london_area  text check (london_area in (
    'West Inner Areas: Postcodes W, W10, W11, W12, W14, parts of SW, W1',
    'West Outer (Ealing–Hounslow): UB, TW, W5, W7, W13, parts of W',
    'North West (Harrow / Wembley / Brent): HA, NW2, NW9, NW10, NW4 (some areas)',
    'North / North East: N, EN, parts of NW (NW4, NW7, NW11)',
    'Central / Inner London: WC, EC, W1, SW1, NW1, parts of W',
    'East/Inner East: E, E14, IG, RM, parts of SE16, E6',
    'South West: SW, KT, TW',
    'South / South East: SE, CR, BR, parts of DA')),
  arrival_year int check (arrival_year between 1950 and 2100),
  -- Section B · Keluarga
  children_count      int check (children_count between 0 and 20),
  eldest_birth_year   int check (eldest_birth_year between 1950 and 2100),
  youngest_birth_year int check (youngest_birth_year between 1950 and 2100),
  -- Section C · Pendidikan, Aktivitas & Minat
  education       text check (length(education) <= 500),
  work_background text check (length(work_background) <= 500),
  hobbies         text check (length(hobbies) <= 1000),
  study_status    text not null check (length(study_status) <= 120),
    -- "Ya, Master's degree" | "Ya, PhD" | "Tidak (dependent)" | "Tidak (bekerja)" | other text
  -- Section D · Student mums
  university     text check (length(university) <= 160),
  course         text check (length(course) <= 160),
  research_topic text check (length(research_topic) <= 300),
  study_start    int check (study_start between 1950 and 2100),
  study_end      int check (study_end between 1950 and 2100),
  funding        text check (length(funding) <= 160),
  -- Section E · Peran dalam komunitas
  community_roles text[] not null check (cardinality(community_roles) >= 1
    and community_roles <@ array['Peserta','Moderator / host','Narasumber / sharer']),
  sharer_topics   text check (length(sharer_topics) <= 1000),
  sharer_skills   text check (length(sharer_skills) <= 1000),
  topic_ideas     text check (length(topic_ideas) <= 1000),
  core_team_interest    boolean not null,
  book_writing_interest boolean not null,
  -- Section F · Persetujuan
  privacy_consent boolean not null check (privacy_consent),
  data_consent    boolean not null check (data_consent),
  -- membership + microblog profile
  member_status text not null default 'pending' check (member_status in ('pending','verified','rejected')),
  bio           text check (length(bio) <= 280),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create or replace function public.is_verified() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where user_id = auth.user_id() and member_status = 'verified');
$$;

create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.has_role('membership') then
      new.user_id := auth.user_id();
      new.member_status := 'pending';
    end if;
    select u.email into new.email from neon_auth."user" u where u.id::text = new.user_id;
  else
    new.user_id := old.user_id;
    new.email := old.email;
    new.created_at := old.created_at;
    if not public.has_role('membership') then
      new.member_status := old.member_status;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_guard before insert or update on profiles
  for each row execute function public.profiles_guard();

alter table profiles enable row level security;
create policy profiles_own_select on profiles for select to authenticated
  using (user_id = auth.user_id() or public.has_role('membership'));
create policy profiles_own_insert on profiles for insert to authenticated
  with check (user_id = auth.user_id() or public.has_role('membership'));
create policy profiles_own_update on profiles for update to authenticated
  using (user_id = auth.user_id() or public.has_role('membership'))
  with check (user_id = auth.user_id() or public.has_role('membership'));
create policy profiles_admin_delete on profiles for delete to authenticated
  using (user_id = auth.user_id() or public.has_role('super_admin'));
grant select, insert, update, delete on profiles to authenticated;

-- Links only verified members may see (the WhatsApp group links).
create table member_links (
  key   text primary key,
  label text not null,
  url   text not null,
  sort  int not null default 0
);
alter table member_links enable row level security;
create policy member_links_verified on member_links for select to authenticated
  using (public.is_verified() or public.has_role('membership'));
create policy member_links_admin on member_links for all to authenticated
  using (public.has_role('membership')) with check (public.has_role('membership'));
grant select, insert, update, delete on member_links to authenticated;

-- ───────────────────────── Cerita IBUK (microblog) ─────────────────────────
create table stories (
  id           bigint generated always as identity primary key,
  author_id    text not null default auth.user_id(),
  author_name  text not null default '',
  author_city  text,
  body         text not null check (length(btrim(body)) between 1 and 1000),
  topic        text not null default 'Cerita' check (topic in (
    'Cerita','Merantau','Pengasuhan','Sekolah anak','Studi','Kerja','Dapur','Kesehatan','Tips')),
  status       text not null default 'pending' check (status in ('pending','published','hidden')),
  created_at   timestamptz not null default now(),
  published_at timestamptz,
  edited_at    timestamptz
);
create index stories_feed_idx on stories (status, published_at desc);

create or replace function public.stories_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  if tg_op = 'INSERT' then
    new.author_id := auth.user_id();
    select name, uk_city, member_status into p from public.profiles where user_id = new.author_id;
    if p is null then raise exception 'Lengkapi profil anggota dulu sebelum menulis cerita'; end if;
    new.author_name := p.name;
    new.author_city := p.uk_city;
    -- verified members publish straight away; everyone else waits for moderation
    new.status := case when p.member_status = 'verified' then 'published' else 'pending' end;
    new.published_at := case when new.status = 'published' then now() end;
    new.created_at := now();
  else
    new.id := old.id; new.author_id := old.author_id; new.author_name := old.author_name;
    new.author_city := old.author_city; new.created_at := old.created_at;
    if not public.has_role('stories') then
      new.status := old.status;
      new.published_at := old.published_at;
    elsif new.status = 'published' and old.status <> 'published' then
      new.published_at := coalesce(old.published_at, now());
    end if;
    if new.body is distinct from old.body then new.edited_at := now(); end if;
  end if;
  return new;
end $$;
create trigger stories_guard before insert or update on stories
  for each row execute function public.stories_guard();

alter table stories enable row level security;
create policy stories_public_read on stories for select to anonymous, authenticated
  using (status = 'published');
create policy stories_own_read on stories for select to authenticated
  using (author_id = auth.user_id() or public.has_role('stories'));
create policy stories_insert on stories for insert to authenticated
  with check (author_id = auth.user_id());
create policy stories_update on stories for update to authenticated
  using (author_id = auth.user_id() or public.has_role('stories'))
  with check (author_id = auth.user_id() or public.has_role('stories'));
create policy stories_delete on stories for delete to authenticated
  using (author_id = auth.user_id() or public.has_role('stories'));
grant select on stories to anonymous;
grant select, insert, update, delete on stories to authenticated;

-- "Peluk" (hug) reactions
create table story_hugs (
  story_id   bigint not null references stories(id) on delete cascade,
  user_id    text not null default auth.user_id(),
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);
alter table story_hugs enable row level security;
create policy hugs_read on story_hugs for select to anonymous, authenticated using (true);
create policy hugs_insert on story_hugs for insert to authenticated
  with check (user_id = auth.user_id()
    and exists (select 1 from stories s where s.id = story_id and s.status = 'published'));
create policy hugs_delete on story_hugs for delete to authenticated using (user_id = auth.user_id());
grant select on story_hugs to anonymous;
grant select, insert, delete on story_hugs to authenticated;

-- Replies
create table story_replies (
  id          bigint generated always as identity primary key,
  story_id    bigint not null references stories(id) on delete cascade,
  author_id   text not null default auth.user_id(),
  author_name text not null default '',
  body        text not null check (length(btrim(body)) between 1 and 500),
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index story_replies_story_idx on story_replies (story_id, created_at);

create or replace function public.replies_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if tg_op = 'INSERT' then
    new.author_id := auth.user_id();
    select name into n from public.profiles where user_id = new.author_id;
    if n is null then raise exception 'Lengkapi profil anggota dulu sebelum membalas'; end if;
    new.author_name := n; new.hidden := false; new.created_at := now();
  else
    new.story_id := old.story_id; new.author_id := old.author_id;
    new.author_name := old.author_name; new.created_at := old.created_at;
    if not public.has_role('stories') then new.hidden := old.hidden; end if;
  end if;
  return new;
end $$;
create trigger replies_guard before insert or update on story_replies
  for each row execute function public.replies_guard();

alter table story_replies enable row level security;
create policy replies_read on story_replies for select to anonymous, authenticated
  using (not hidden and exists (select 1 from stories s where s.id = story_id and s.status = 'published'));
create policy replies_mod_read on story_replies for select to authenticated using (public.has_role('stories'));
create policy replies_insert on story_replies for insert to authenticated
  with check (author_id = auth.user_id()
    and exists (select 1 from stories s where s.id = story_id and s.status = 'published'));
create policy replies_update on story_replies for update to authenticated
  using (author_id = auth.user_id() or public.has_role('stories'))
  with check (author_id = auth.user_id() or public.has_role('stories'));
create policy replies_delete on story_replies for delete to authenticated
  using (author_id = auth.user_id() or public.has_role('stories'));
grant select on story_replies to anonymous;
grant select, insert, update, delete on story_replies to authenticated;

-- Feed view with counts (security_invoker so the policies above still apply)
create view stories_feed with (security_invoker = true) as
  select s.*,
    (select count(*) from story_hugs h where h.story_id = s.id)::int as hug_count,
    (select count(*) from story_replies r where r.story_id = s.id and not r.hidden)::int as reply_count
  from stories s;
grant select on stories_feed to anonymous, authenticated;

-- ───────────────────────── volunteer applications ─────────────────────────
create table volunteer_applications (
  id          bigint generated always as identity primary key,
  user_id     text,
  full_name   text not null check (length(full_name) between 1 and 120),
  nickname    text check (length(nickname) <= 60),
  whatsapp    text not null check (length(whatsapp) between 6 and 30),
  arrival_year int check (arrival_year between 1950 and 2100),
  uk_city     text not null check (length(uk_city) between 1 and 80),
  activities  text[] not null check (cardinality(activities) >= 1),  -- Dependant mums | Student mums | Working mums | other
  divisions   text[] not null check (cardinality(divisions) >= 1
    and divisions <@ array['MomCast','MomTalk','MomMeetUp','MomGuides','Membership','Creative Team']),
  status      text not null default 'new' check (status in ('new','reviewing','accepted','not_now')),
  assigned_team text check (assigned_team in ('MomCast','MomTalk','MomMeetUp','MomGuides','Membership','Creative Team')),
  admin_notes text,
  created_at  timestamptz not null default now()
);
alter table volunteer_applications enable row level security;
create policy vol_own_read on volunteer_applications for select to authenticated
  using (user_id = auth.user_id() or public.has_role('membership'));
create policy vol_admin_update on volunteer_applications for update to authenticated
  using (public.has_role('membership')) with check (public.has_role('membership'));
create policy vol_admin_delete on volunteer_applications for delete to authenticated
  using (public.has_role('super_admin'));
grant select, update, delete on volunteer_applications to authenticated;

create or replace function public.submit_volunteer(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r volunteer_applications;
begin
  insert into volunteer_applications (user_id, full_name, nickname, whatsapp, arrival_year, uk_city, activities, divisions)
  values (auth.user_id(), btrim(p->>'full_name'), nullif(btrim(p->>'nickname'),''), btrim(p->>'whatsapp'),
          nullif(p->>'arrival_year','')::int, btrim(p->>'uk_city'),
          array(select jsonb_array_elements_text(p->'activities')),
          array(select jsonb_array_elements_text(p->'divisions')))
  returning * into r;
  return jsonb_build_object('id', r.id, 'divisions', r.divisions);
end $$;

-- ───────────────────────── books & orders ─────────────────────────
create table books (
  id          bigint generated always as identity primary key,
  slug        text unique not null,
  title       text not null,
  subtitle    text,
  price_idr   int not null,
  ships_from  text,
  ships_to    text,
  preorder_open boolean not null default true
);
alter table books enable row level security;
create policy books_read on books for select to anonymous, authenticated using (true);
create policy books_admin on books for all to authenticated
  using (public.has_role('content')) with check (public.has_role('content'));
grant select on books to anonymous;
grant select, insert, update, delete on books to authenticated;

create sequence book_order_ref_seq start 1;
create table book_orders (
  id                 bigint generated always as identity primary key,
  ref                text unique not null default 'BK-' || lpad(nextval('book_order_ref_seq')::text, 4, '0'),
  user_id            text,
  book_id            bigint not null references books(id),
  buyer_name         text not null check (length(buyer_name) between 1 and 120),
  buyer_whatsapp     text not null check (length(buyer_whatsapp) between 6 and 30),
  buyer_email        text not null check (buyer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  qty                int not null check (qty between 1 and 100),
  recipient_name     text not null check (length(recipient_name) between 1 and 120),
  recipient_whatsapp text not null check (length(recipient_whatsapp) between 6 and 30),
  address            text not null check (length(address) between 10 and 600),
  via_author         text check (length(via_author) <= 120),
  confirmed          boolean not null check (confirmed),
  unit_price_idr     int not null,
  shipping_idr       int,
  status             text not null default 'new'
    check (status in ('new','awaiting_payment','paid','printing','shipped','cancelled')),
  admin_notes        text,
  created_at         timestamptz not null default now()
);
alter table book_orders enable row level security;
create policy orders_own_read on book_orders for select to authenticated
  using (user_id = auth.user_id() or public.has_role('content'));
create policy orders_admin_update on book_orders for update to authenticated
  using (public.has_role('content')) with check (public.has_role('content'));
grant select, update on book_orders to authenticated;

create or replace function public.place_book_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b books; r book_orders;
begin
  select * into b from books where slug = coalesce(p->>'book', 'rumah-di-rantau');
  if b is null or not b.preorder_open then raise exception 'Pre-order buku sedang ditutup'; end if;
  if coalesce((p->>'confirmed')::boolean, false) is not true then
    raise exception 'Mohon centang persetujuan data pemesanan';
  end if;
  insert into book_orders (user_id, book_id, buyer_name, buyer_whatsapp, buyer_email, qty,
                           recipient_name, recipient_whatsapp, address, via_author, confirmed, unit_price_idr)
  values (auth.user_id(), b.id, btrim(p->>'buyer_name'), btrim(p->>'buyer_whatsapp'), lower(btrim(p->>'buyer_email')),
          (p->>'qty')::int, btrim(p->>'recipient_name'), btrim(p->>'recipient_whatsapp'), btrim(p->>'address'),
          nullif(btrim(p->>'via_author'),''), true, b.price_idr)
  returning * into r;
  return jsonb_build_object('ref', r.ref, 'qty', r.qty, 'unit_price_idr', r.unit_price_idr,
                            'subtotal_idr', r.qty * r.unit_price_idr);
end $$;

-- ───────────────────────── events & RSVPs ─────────────────────────
create table events (
  id          bigint generated always as identity primary key,
  slug        text unique not null,
  title       text not null,
  description text,
  partner     text,
  starts_at   timestamptz not null,
  ends_at     timestamptz,
  venue       text,
  address     text,
  zoom_url    text,
  zoom_meeting_id text,
  potluck     boolean not null default false,
  rsvp_open   boolean not null default true
);
alter table events enable row level security;
create policy events_read on events for select to anonymous, authenticated using (true);
create policy events_admin on events for all to authenticated
  using (public.has_role('events')) with check (public.has_role('events'));
grant select on events to anonymous;
grant select, insert, update, delete on events to authenticated;

create table rsvps (
  id          bigint generated always as identity primary key,
  event_id    bigint not null references events(id) on delete cascade,
  user_id     text,
  full_name   text not null check (length(full_name) between 1 and 120),
  attendance  text not null check (attendance in ('in_person','online','not_attending')),
  party_size  int not null check (party_size between 0 and 20),   -- ibu + pasangan + anak
  potluck     text check (length(potluck) <= 200),
  checked_in_at timestamptz,
  created_at  timestamptz not null default now()
);
alter table rsvps enable row level security;
create policy rsvps_own_read on rsvps for select to authenticated
  using (user_id = auth.user_id() or public.has_role('events'));
create policy rsvps_admin_update on rsvps for update to authenticated
  using (public.has_role('events')) with check (public.has_role('events'));
create policy rsvps_admin_delete on rsvps for delete to authenticated
  using (public.has_role('events'));
grant select, update, delete on rsvps to authenticated;

create or replace function public.submit_rsvp(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare e events; r rsvps;
begin
  select * into e from events where slug = p->>'event';
  if e is null or not e.rsvp_open then raise exception 'RSVP untuk acara ini sudah ditutup'; end if;
  insert into rsvps (event_id, user_id, full_name, attendance, party_size, potluck)
  values (e.id, auth.user_id(), btrim(p->>'full_name'), p->>'attendance',
          case when p->>'attendance' = 'in_person' then coalesce(nullif(p->>'party_size','')::int, 1)
               else coalesce(nullif(p->>'party_size','')::int, 0) end,
          nullif(btrim(p->>'potluck'),''))
  returning * into r;
  return jsonb_build_object('id', r.id, 'attendance', r.attendance, 'party_size', r.party_size,
    'title', e.title, 'starts_at', e.starts_at, 'venue', e.venue, 'address', e.address,
    'zoom_url', case when r.attendance = 'online' then e.zoom_url end,
    'zoom_meeting_id', case when r.attendance = 'online' then e.zoom_meeting_id end);
end $$;

-- Public, aggregate-only headcount for an event (no names)
create or replace function public.event_headcount(slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'in_person_people', coalesce(sum(r.party_size) filter (where r.attendance = 'in_person'), 0),
    'online', count(*) filter (where r.attendance = 'online'))
  from rsvps r join events e on e.id = r.event_id where e.slug = event_headcount.slug;
$$;

-- RPC permissions: only the form functions are callable by guests
revoke execute on all functions in schema public from public;
grant execute on function public.submit_volunteer(jsonb), public.place_book_order(jsonb),
  public.submit_rsvp(jsonb), public.event_headcount(text) to anonymous, authenticated;
grant execute on function public.has_role(text), public.is_verified() to anonymous, authenticated;
grant execute on function public.profiles_guard(), public.stories_guard(), public.replies_guard()
  to anonymous, authenticated;
grant select on member_roles to authenticated;
alter table member_roles enable row level security;
create policy roles_read on member_roles for select to authenticated
  using (user_id = auth.user_id() or public.has_role('super_admin'));
create policy roles_admin on member_roles for all to authenticated
  using (public.has_role('super_admin')) with check (public.has_role('super_admin'));
grant insert, update, delete on member_roles to authenticated;
grant usage on sequence book_order_ref_seq to anonymous, authenticated;

-- ───────────────────────── seed (from the live forms) ─────────────────────────
insert into books (slug, title, subtitle, price_idr, ships_from, ships_to) values
  ('rumah-di-rantau', 'Rumah di Rantau',
   'Cerita Menjadi Ibu, Merantau, dan Bertumbuh di Inggris Raya', 135000, 'Surabaya, Indonesia', 'Indonesia');

insert into events (slug, title, description, partner, starts_at, ends_at, venue, address, zoom_url, zoom_meeting_id, potluck) values
  ('year-end-gathering-2026', 'Year-End Gathering dan Peringatan Hari Ibu',
   'Tutup tahun dengan berkumpul dan berbagi kebersamaan bersama keluarga IBUK, sekaligus merayakan Hari Ibu.',
   'PPI UK', '2026-12-20 14:00+00', '2026-12-20 17:00+00', 'Nansen Village',
   '21 Woodside Ave, London N12 8AQ', 'https://ucl.zoom.us/j/98767886874', '987 6788 6874', true);
