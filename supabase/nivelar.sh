#!/usr/bin/env bash
# OtraMano · "Nivelar": copia la base de PRODUCCIÓN sobre la de DESARROLLO.
# Después de esto, el proceso corre supabase/migrar.sh en desarrollo: así se prueban las migraciones
# pendientes sobre datos reales, antes de pasarlas a producción.
#
# Uso (lo corre el proceso automático .github/workflows/nivelar.yml cuando Lucho lo pide):
#   DATABASE_URL_PROD='postgresql://...' DATABASE_URL_DEV='postgresql://...' supabase/nivelar.sh
#
# Qué copia: los esquemas public (la app) y migraciones (el registro), y los usuarios de Auth
# (auth.users y auth.identities, para poder entrar con Google y ver lo mismo que en producción).
# Qué NO copia: el Vault (el tema de ntfy) ni los cron → desarrollo no manda reportes.
# Producción solo se LEE. En desarrollo se BORRA todo antes de copiar.
#
# ⚠️  El repo es público y los logs de GitHub Actions también: este script nunca imprime datos.
#     Los errores se muestran recortados (sin valores) y sin DETAIL.
set -euo pipefail
cd "$(dirname "$0")"

: "${DATABASE_URL_PROD:?Falta DATABASE_URL_PROD}"
: "${DATABASE_URL_DEV:?Falta DATABASE_URL_DEV}"
BIN="${PG_BIN:-}"   # carpeta de pg_dump/pg_restore/psql si hay que usar una versión específica (ej. /usr/lib/postgresql/17/bin/)

# Seguro: que nunca se borre producción por confundir las variables
REF_PROD=ncodklvyclrcshlxeqqp
REF_DEV="${REF_DEV:-yeviyusanydiatlbisdy}"   # proyecto otramano-dev (se puede cambiar solo para pruebas locales)
if [[ "$DATABASE_URL_DEV" == *"$REF_PROD"* || "$DATABASE_URL_DEV" == "$DATABASE_URL_PROD" ]]; then
  echo "✗ DATABASE_URL_DEV apunta a producción. No hago nada." >&2
  exit 1
fi
if [[ "$DATABASE_URL_DEV" != *"$REF_DEV"* ]]; then
  echo "✗ DATABASE_URL_DEV no es el proyecto otramano-dev ($REF_DEV). No hago nada." >&2
  exit 1
fi

D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT

# Corre un comando sin mostrar su salida; si falla, muestra el error sin datos.
callado() {
  local paso="$1"; shift
  if ! "$@" >"$D/out" 2>"$D/err"; then
    echo "✗ Falló: $paso" >&2
    grep -Ei 'error|fatal' "$D/err" | grep -v DETAIL | sed -E 's/\([^)]*\)/(…)/g; s/"[^"]*"/"…"/g' | head -5 >&2
    exit 1
  fi
}
psql_prod() { "${BIN}psql" "$DATABASE_URL_PROD" -X -q -v ON_ERROR_STOP=1 -v VERBOSITY=terse "$@"; }
psql_dev()  { "${BIN}psql" "$DATABASE_URL_DEV"  -X -q -v ON_ERROR_STOP=1 -v VERBOSITY=terse "$@"; }

echo "1/5 Copiando producción (solo lectura)…"
callado "copia de la app" "${BIN}pg_dump" "$DATABASE_URL_PROD" -Fc --no-owner \
  --schema=public --schema=migraciones -f "$D/app.dump"
callado "copia de usuarios" "${BIN}pg_dump" "$DATABASE_URL_PROD" -Fc --data-only \
  --table=auth.users --table=auth.identities -f "$D/auth.dump"
# Triggers propios sobre auth.users (ej. on_auth_user_created): se recrean al final
callado "triggers de usuarios" psql_prod -At -o "$D/triggers.sql" -c "
  select pg_get_triggerdef(t.oid) || ';'
  from pg_trigger t
  join pg_proc p on p.oid = t.tgfoid
  join pg_namespace n on n.oid = p.pronamespace
  where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal and n.nspname = 'public'"

echo "2/5 Vaciando desarrollo…"
callado "vaciar desarrollo" psql_dev <<'SQL'
set client_min_messages = warning;
drop schema if exists migraciones cascade;
drop schema if exists public cascade;   -- primero la app (sus triggers frenarían el borrado de usuarios)
delete from auth.identities;
delete from auth.users;
create schema public;
grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres;
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
SQL

echo "3/5 Copiando usuarios…"
callado "restaurar usuarios" "${BIN}pg_restore" --exit-on-error --data-only -d "$DATABASE_URL_DEV" "$D/auth.dump"

echo "4/5 Copiando la app…"
# Se saltean el esquema public (ya lo creamos) y los permisos por defecto (de roles internos de Supabase)
"${BIN}pg_restore" -l "$D/app.dump" | grep -Ev ' SCHEMA - public | COMMENT - SCHEMA public | ACL - SCHEMA public | DEFAULT ACL ' > "$D/lista"
callado "restaurar la app" "${BIN}pg_restore" --exit-on-error --no-owner -L "$D/lista" -d "$DATABASE_URL_DEV" "$D/app.dump"

echo "5/5 Recreando triggers de usuarios…"
callado "triggers" psql_dev -f "$D/triggers.sql"

N=$(psql_dev -At -c "select count(*) from public.profiles")
echo "✓ Desarrollo nivelado con producción ($N perfiles copiados)."
