-- ============================================================================
-- Optional: Supabase Auth Domain Gate (Defense in Depth)
-- Configure in Supabase Dashboard -> Authentication -> Hooks -> Before User Created
-- Or skip for local testing if you use ALLOW_DEV_TEST_EMAILS=true in .env.local.
-- ============================================================================

create or replace function public.enforce_neduet_email_hook(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(coalesce(event->'user'->>'email', ''));
begin
  if v_email not like '%@cloud.neduet.edu.pk' then
    return jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 403,
        'message', 'Sirf @cloud.neduet.edu.pk email allowed hai.'
      )
    );
  end if;

  return '{}'::jsonb;
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.enforce_neduet_email_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.enforce_neduet_email_hook(jsonb) from authenticated, anon, public;
