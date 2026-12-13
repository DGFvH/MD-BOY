-- Share-link safeguards against link spam.
--
-- A share link is the only way a document becomes public, so the rules sit here, in the
-- database, where they hold for every way of creating or reading one (the app, the
-- connector, the raw API):
--   * blocked accounts (flagged, or signed up with a throwaway email address) cannot
--     share, and their existing links stop working;
--   * accounts that have not been reviewed can share up to 3 documents, not documents
--     that look like link spam, and links on their shared pages are shown as plain text;
--   * reviewed ("trusted") accounts share without those limits;
--   * nobody creates more than 20 links a day.
-- The word list and the email-domain list live in private tables and are filled directly
-- in the database, not from this (public) repository.

-- ---- Tables (private schema: not reachable through the API) --------------------------
-- A decision about one account. Without a row, an account is "new" (not reviewed).
create table private.account_flags (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  share_status text not null check (share_status in ('trusted', 'blocked')),
  note         text,
  set_at       timestamptz not null default now()
);

-- Email domains that may not sign up or share; a row also covers its subdomains.
create table private.blocked_email_domains (
  domain text primary key check (domain ~ '^[a-z0-9-]+(\.[a-z0-9-]+)+$')
);

-- Lower-case phrases that mark a document as spam.
create table private.spam_terms (
  term text primary key check (term = lower(term) and char_length(term) >= 3)
);

-- Views of shared documents per day. No visitor data.
create table private.share_views (
  document_id uuid not null references public.documents (id) on delete cascade,
  day         date not null,
  views       integer not null default 0,
  primary key (document_id, day)
);

-- "Report this document" messages from readers.
create table private.reports (
  id          bigint generated always as identity primary key,
  document_id uuid not null references public.documents (id) on delete cascade,
  reason      text not null check (char_length(reason) between 1 and 1000),
  created_at  timestamptz not null default now(),
  handled_at  timestamptz
);
create index on private.reports (document_id);

-- Accounts that asked to be reviewed.
create table private.review_requests (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  handled_at timestamptz
);

revoke all on private.account_flags, private.blocked_email_domains, private.spam_terms,
  private.share_views, private.reports, private.review_requests from public, anon, authenticated;

-- When the current link was created (for the daily limit). Set by the trigger below only.
alter table public.documents add column shared_at timestamptz;
update public.documents set shared_at = updated_at where share_token is not null;

-- ---- Rules ---------------------------------------------------------------------------
create function private.email_blocked(p_email text) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select 1
    from (select lower(split_part(coalesce(p_email, ''), '@', 2)) as dom) e, private.blocked_email_domains b
    where e.dom = b.domain or right(e.dom, char_length(b.domain) + 1) = '.' || b.domain
  )
$$;

-- 'blocked', 'trusted' or 'new'. A flag wins over the email-domain list.
create function private.share_status(p_user uuid) returns text
language sql stable set search_path = '' as $$
  select coalesce(
    (select f.share_status from private.account_flags f where f.user_id = p_user),
    (select 'blocked' from auth.users u where u.id = p_user and private.email_blocked(u.email)),
    'new')
$$;

-- Links to other sites in a text (https://…, http://…, www.…). Links to Hashlite itself
-- and to images uploaded to Hashlite do not count.
create function private.external_links(p_content text) returns integer
language sql immutable set search_path = '' as $$
  select (select count(*) from regexp_matches(coalesce(p_content, ''), '(?:https?://(?:www\.)?|\mwww\.)', 'gi'))::integer
       - (select count(*) from regexp_matches(coalesce(p_content, ''),
            'https?://(?:(?:www\.)?hashlite\.io(?=[/?#\s)\]"''<>]|$)|vqyhrsjyyuespscyjzpd\.supabase\.co/)', 'gi'))::integer
$$;

create function private.looks_like_spam(p_title text, p_content text) returns boolean
language sql stable set search_path = '' as $$
  select private.external_links(p_content) >= 5
      or exists (
        select 1
        from (select lower(coalesce(p_title, '') || ' ' || coalesce(p_content, '')) as txt) d, private.spam_terms t
        where position(t.term in d.txt) > 0
      )
$$;

-- ---- Creating a link -----------------------------------------------------------------
-- Runs for every write to documents.share_token, whichever way it arrives.
create function public.documents_share_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  status text;
  live integer;
  today integer;
begin
  if new.share_token is null then
    new.shared_at := null;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.share_token is not distinct from old.share_token then
    new.shared_at := old.shared_at; -- the same link, written again; only this function sets the time
    return new;
  end if;
  status := private.share_status(new.user_id);
  if status = 'blocked' then
    raise exception using errcode = 'HL403', detail = 'blocked',
      message = 'Sharing is switched off for this account under our rules against link spam.';
  end if;
  -- Links on documents in the trash count too, so trashing and restoring gains nothing.
  select count(*), count(*) filter (where shared_at > now() - interval '1 day') into live, today
    from public.documents where user_id = new.user_id and share_token is not null and id <> new.id;
  if today >= 20 then
    raise exception using errcode = 'HL403', detail = 'daily',
      message = 'You can create up to 20 share links a day. Try again tomorrow.';
  end if;
  if status <> 'trusted' then
    if live >= 3 then
      raise exception using errcode = 'HL403', detail = 'limit',
        message = 'Until your account has been reviewed you can share up to 3 documents. Stop sharing one of them, or ask for a review.';
    end if;
    if private.external_links(new.content) >= 5 then
      raise exception using errcode = 'HL403', detail = 'links',
        message = 'To keep link spam out, documents with 5 or more links to other sites can only be shared from a reviewed account.';
    end if;
    if private.looks_like_spam(new.title, new.content) then
      raise exception using errcode = 'HL403', detail = 'terms',
        message = 'This document matches our automatic check for link spam, so it can only be shared from a reviewed account.';
    end if;
  end if;
  new.shared_at := now();
  return new;
end $$;
create trigger documents_share_guard before insert or update of share_token, shared_at on public.documents
  for each row execute function public.documents_share_guard();

-- ---- Reading a link ------------------------------------------------------------------
-- The document behind a link, or nothing when the link is unknown, the owner is blocked,
-- or the text has turned into something a new account may not share.
create function private.shared_document(p_token text)
returns table (id uuid, title text, content text, updated_at timestamptz, links_ok boolean)
language plpgsql stable set search_path = '' as $$
declare
  d public.documents;
  status text;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{22}$' then return; end if;
  select * into d from public.documents where share_token = p_token and deleted_at is null;
  if not found then return; end if;
  status := private.share_status(d.user_id);
  if status = 'blocked' then return; end if;
  if status <> 'trusted' and private.looks_like_spam(d.title, d.content) then return; end if;
  return query select d.id, d.title, d.content, d.updated_at, status = 'trusted';
end $$;

-- The only way signed-out visitors can read anything: one shared document. links_ok says
-- whether its links may be clickable. Each call counts as one view.
create function public.shared_page(p_token text)
returns table (title text, content text, updated_at timestamptz, links_ok boolean)
language plpgsql volatile security definer set search_path = '' as $$
declare s record;
begin
  select * into s from private.shared_document(p_token);
  if not found then return; end if;
  insert into private.share_views as v (document_id, day, views) values (s.id, current_date, 1)
    on conflict (document_id, day) do update set views = v.views + 1;
  return query select s.title, s.content, s.updated_at, s.links_ok;
end $$;

-- The function share pages called before this change. A page that still calls it cannot
-- show links as plain text, so it only gets documents whose links may be clickable.
create or replace function public.get_shared_document(p_token text)
returns table (title text, content text, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.title, s.content, s.updated_at from private.shared_document(p_token) s where s.links_ok
$$;

-- Whether a link works, without reading or counting it (the web server answers 404 with it).
create function public.share_link_ok(p_token text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.shared_document(p_token))
$$;

-- ---- Reports and reviews -------------------------------------------------------------
create function public.report_document(p_token text, p_reason text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  doc uuid;
  reason text := left(btrim(coalesce(p_reason, '')), 1000);
begin
  select id into doc from public.documents where share_token = p_token and deleted_at is null;
  if doc is null then
    raise exception using errcode = 'HL404', message = 'This link is not shared (any more).';
  end if;
  if reason = '' then
    raise exception using errcode = 'HL400', message = 'Please say what is wrong with this document.';
  end if;
  -- Twenty reports a day are enough to look at one document.
  if (select count(*) from private.reports where document_id = doc and created_at > now() - interval '1 day') < 20 then
    insert into private.reports (document_id, reason) values (doc, reason);
  end if;
end $$;

-- The caller's own status: 'new', 'trusted' or 'blocked'.
create function public.share_status() returns text
language sql stable security definer set search_path = '' as $$
  select private.share_status(auth.uid())
$$;

-- Asks for the caller's account to be reviewed (once; again a week after an answer).
create function public.request_share_review() returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception using errcode = 'HL401', message = 'Please sign in.';
  end if;
  insert into private.review_requests as r (user_id) values (auth.uid())
    on conflict (user_id) do update set created_at = now(), handled_at = null
    where r.handled_at < now() - interval '7 days';
end $$;

-- ---- Sign-up -------------------------------------------------------------------------
-- Supabase Auth hook "Before user created" (switched on in the dashboard): refuses
-- throwaway email addresses.
create function public.hook_before_user_created(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.email_blocked(event->'user'->>'email') then
    return jsonb_build_object('error', jsonb_build_object('http_code', 400,
      'message', 'Please sign up with a permanent email address. Temporary email services are not accepted.'));
  end if;
  return '{}'::jsonb;
end $$;

-- ---- Who may call what ---------------------------------------------------------------
revoke execute on function
  private.email_blocked(text), private.share_status(uuid), private.external_links(text),
  private.looks_like_spam(text, text), private.shared_document(text),
  public.documents_share_guard(), public.shared_page(text), public.get_shared_document(text), public.share_link_ok(text),
  public.report_document(text, text), public.share_status(), public.request_share_review(),
  public.hook_before_user_created(jsonb)
  from public, anon, authenticated;

grant execute on function public.shared_page(text), public.get_shared_document(text), public.share_link_ok(text), public.report_document(text, text)
  to anon, authenticated;
grant execute on function public.share_status(), public.request_share_review() to authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
