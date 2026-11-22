-- 포포톡 수신함 동기화를 5분마다 — Supabase pg_cron 이 직접 부른다.
--
-- 왜
--   · vercel.json 크론은 Hobby 플랜이라 «하루 1회»(09:00 KST)뿐이고, 게스트 메시지 회신 주소
--     (Reply-To)는 오래 못 기다린다. .env.example 은 «외부 스케줄러에서 5분마다» 부르라고 했지만
--     그 스케줄러가 없었다 → 2026-10-20 이후 수신함에 한 통도 안 들어왔다(메일함에는 계속 왔다).
--   · GitHub Actions 예약은 몇 시간씩 늦는다. pg_cron 은 DB 안에서 정시에 돈다.
--
-- 먼저 할 것
--   1) Vercel → 프로젝트 ab → Settings → Environment Variables 에 CRON_SECRET 이 있어야 한다
--      (없으면 /api/airbnb/inbox/sync 가 늘 401). 넣거나 바꿨으면 Redeploy.
--   2) 같은 값을 Vault 에 넣는다(저장소에는 넣지 않는다):
--        select vault.create_secret('<CRON_SECRET 값>', 'popotalk_cron_secret');
--   3) 대시보드 Database → Extensions 에서 pg_cron · pg_net 이 꺼져 있으면 켠다.
--
-- 시험:  select public.popotalk_inbox_sync();   -- 요청 id(숫자)가 나오면 보낸 것
--        결과는  select status_code, left(content, 300) from net._http_response order by id desc limit 3;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.popotalk_inbox_sync()
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  secret text;
begin
  select decrypted_secret into secret
    from vault.decrypted_secrets where name = 'popotalk_cron_secret' limit 1;
  if secret is null or secret = '' then
    raise exception 'popotalk_cron_secret 이 Vault 에 없음';
  end if;

  return net.http_post(
    url                  := 'https://popotalk.vercel.app/api/airbnb/inbox/sync',
    body                 := '{}'::jsonb,
    headers              := jsonb_build_object(
                              'Content-Type', 'application/json',
                              'Authorization', 'Bearer ' || secret),
    timeout_milliseconds := 120000   -- 동기화는 최대 120초(maxDuration) 걸린다
  );
end;
$$;

revoke all on function public.popotalk_inbox_sync() from public, anon, authenticated;

-- 5분마다. 같은 이름이면 덮어쓴다.
select cron.schedule('popotalk-inbox-sync', '*/5 * * * *', $$select public.popotalk_inbox_sync()$$);
