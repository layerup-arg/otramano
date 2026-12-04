-- OtraMano · 011 · La app se llamaba PasaLibro: la tabla de configuración pasa a llamarse app_config.
-- (001_base.sql ya la crea con el nombre nuevo; esto es para la base que ya existía.)
-- Se puede volver a correr.

do $$ begin
  if to_regclass('public.pasalibro_config') is not null and to_regclass('public.app_config') is null then
    alter table public.pasalibro_config rename to app_config;
  end if;
end $$;
