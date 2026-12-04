-- Cerita IBUK: let the feed also carry the "Meet the Author" stories of the book Rumah di Rantau.
-- Book stories have no member account behind them (author_id is null) until an author claims hers.
alter table stories add column title  text check (length(title) <= 140);
alter table stories add column source text not null default 'member' check (source in ('member','book'));
alter table stories add column slug   text unique;
alter table stories add column photo  text;
alter table stories alter column author_id drop not null;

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
    new.source := 'member'; new.slug := null; new.photo := null;
    new.title := nullif(btrim(new.title), '');
    new.status := case when p.member_status = 'verified' then 'published' else 'pending' end;
    new.published_at := case when new.status = 'published' then now() end;
    new.created_at := now();
  else
    new.id := old.id; new.author_id := old.author_id; new.author_name := old.author_name;
    new.author_city := old.author_city; new.created_at := old.created_at;
    new.source := old.source; new.slug := old.slug; new.photo := old.photo;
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

drop view stories_feed;
create view stories_feed with (security_invoker = true) as
  select s.id, s.author_id, s.author_name, s.author_city, s.title, s.body, s.topic, s.source, s.slug, s.photo,
         s.status, s.created_at, s.published_at, s.edited_at,
    (select count(*) from story_hugs h where h.story_id = s.id)::int as hug_count,
    (select count(*) from story_replies r where r.story_id = s.id and not r.hidden)::int as reply_count
  from stories s;
grant select on stories_feed to anonymous, authenticated;
