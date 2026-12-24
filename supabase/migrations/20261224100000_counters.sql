-- Daily totals of how the site is used: which pages are opened, from what kind of place,
-- and which features are used. A row says "this happened n times on this day" and nothing
-- about who: no visitor id, no address, no time of day. Sent by client/src/track.js.

create table private.daily_counts (
  day    date   not null,
  event  text   not null,
  page   text   not null,
  detail text   not null default '',
  n      bigint not null default 0,
  primary key (day, event, page, detail)
);

revoke all on private.daily_counts from public, anon, authenticated;

-- Adds one to a counter. Anyone may call it, so it accepts a fixed vocabulary only and
-- never fails: what does not fit is dropped. A total can be pushed up by someone who calls
-- this on purpose; it cannot be made to hold free text or to grow without bound.
--   p_event   what happened
--   p_page    the page's path, without query or fragment, and without a share token
--   p_detail  for a view: the kind of place the visitor came from; otherwise which feature
create function public.track(p_event text, p_page text, p_detail text default '')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_day    date := (now() at time zone 'utc')::date;
  v_page   text := coalesce(p_page, '');
  v_detail text := coalesce(p_detail, '');
begin
  if p_event is null or p_event not in ('view', 'export', 'open', 'tool', 'signup_start', 'share_created') then
    return;
  end if;
  if v_page !~ '^/[a-z0-9/-]{0,60}$' or v_detail !~ '^[a-z0-9-]{0,24}$' then
    return;
  end if;
  -- At most 400 different counters a day (ordinary use needs about 150); the rest of that
  -- day's new ones are added up in one row.
  if (select count(*) from private.daily_counts c where c.day = v_day) >= 400
     and not exists (select 1 from private.daily_counts c
                     where c.day = v_day and c.event = p_event and c.page = v_page and c.detail = v_detail) then
    v_page := '/other';
    v_detail := '';
  end if;
  insert into private.daily_counts as c (day, event, page, detail, n)
  values (v_day, p_event, v_page, v_detail, 1)
  on conflict (day, event, page, detail) do update set n = c.n + 1;
end $$;

revoke execute on function public.track(text, text, text) from public, anon, authenticated;
grant execute on function public.track(text, text, text) to anon, authenticated;
