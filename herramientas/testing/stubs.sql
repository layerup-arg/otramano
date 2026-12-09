create schema cron; create table cron.jobs(name text primary key, sched text, cmd text);
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ insert into cron.jobs values (n,s,c) on conflict (name) do update set sched=excluded.sched, cmd=excluded.cmd; select 1::bigint $$;
create function cron.unschedule(n text) returns boolean language sql as $$ delete from cron.jobs where name=n; select true $$;
create schema net; create table net.calls(id serial, url text, body text, headers jsonb);
create function net.http_post(url text, body text default null, headers jsonb default null, params jsonb default null, timeout_milliseconds int default null) returns bigint language sql as $$ insert into net.calls(url,body,headers) values (url,body,headers); select 1::bigint $$;
create schema vault; create table vault.decrypted_secrets(name text, decrypted_secret text); insert into vault.decrypted_secrets values ('ntfy_topic','prueba-local');
