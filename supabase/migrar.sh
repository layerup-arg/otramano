#!/usr/bin/env bash
# OtraMano · Aplica en una base las migraciones (supabase/0NN_*.sql) que todavía no se corrieron.
#
# Uso:
#   DATABASE_URL='postgresql://...' supabase/migrar.sh            → aplica y guarda
#   DATABASE_URL='postgresql://...' supabase/migrar.sh --probar   → corre todo y deshace (para ver si anda)
#
# Cómo funciona:
#   - La tabla migraciones.aplicadas anota qué archivos ya se corrieron en ESA base.
#   - Todas las pendientes se corren juntas en UNA transacción: si una falla, no queda aplicada ninguna.
#   - Por eso un script de migración no puede tener su propio begin/commit (el script lo chequea).
#   - Línea de base: producción ya tenía corridos 001–014 a mano antes de este sistema. Si la base ya tiene
#     la app (existe public.schools) y la tabla de control está vacía, se marcan 001–014 como aplicadas sin correrlas.
#
# Lo usa el proceso automático (.github/workflows/publicar.yml), pero también se puede correr a mano.
set -euo pipefail
cd "$(dirname "$0")"

LINEA_DE_BASE=14   # último script corrido a mano en producción antes del sistema de migraciones
PROBAR=0
[[ "${1:-}" == "--probar" ]] && PROBAR=1
: "${DATABASE_URL:?Falta DATABASE_URL (la conexión a la base)}"

PSQL=(psql "$DATABASE_URL" -X -q -v ON_ERROR_STOP=1 -v VERBOSITY=terse)   # terse: sin DETAIL (los logs son públicos)

# 1. Scripts de migración, en orden
mapfile -t TODOS < <(ls [0-9][0-9][0-9]_*.sql | sort)
BASE=()
for f in "${TODOS[@]}"; do
  (( 10#${f:0:3} <= LINEA_DE_BASE )) && BASE+=("'$f'")
done

# 2. Tabla de control (y línea de base la primera vez en una base que ya tenía la app)
BOOT=$(cat <<SQL
create schema if not exists migraciones;
create table if not exists migraciones.aplicadas (
  archivo      text primary key,
  aplicada_en  timestamptz not null default now()
);
alter table migraciones.aplicadas enable row level security;  -- sin políticas: solo la ve el dueño de la base
insert into migraciones.aplicadas (archivo)
select unnest(array[$(IFS=,; echo "${BASE[*]}")]::text[])
where to_regclass('public.schools') is not null
  and not exists (select 1 from migraciones.aplicadas);
SQL
)

# 3. Cuáles faltan
if (( PROBAR )); then
  # En modo prueba no se escribe NADA: la tabla de control se crea dentro de la transacción que se deshace
  EXISTE=$("${PSQL[@]}" -At -c "select to_regclass('migraciones.aplicadas') is not null")
  if [[ "$EXISTE" == t ]]; then
    mapfile -t HECHAS < <("${PSQL[@]}" -At -c "select archivo from migraciones.aplicadas")
  elif [[ $("${PSQL[@]}" -At -c "select to_regclass('public.schools') is not null") == t ]]; then
    HECHAS=("${BASE[@]//\'/}")
  else
    HECHAS=()
  fi
else
  printf 'set client_min_messages = warning;\n%s\n' "$BOOT" | "${PSQL[@]}"
  mapfile -t HECHAS < <("${PSQL[@]}" -At -c "select archivo from migraciones.aplicadas")
fi
PENDIENTES=()
for f in "${TODOS[@]}"; do
  [[ " ${HECHAS[*]} " == *" $f "* ]] || PENDIENTES+=("$f")
done

if (( ${#PENDIENTES[@]} == 0 )); then
  echo "✓ La base está al día: no hay migraciones pendientes."
  exit 0
fi

# 4. Un script no puede abrir/cerrar su propia transacción (rompería el "todo o nada")
for f in "${PENDIENTES[@]}"; do
  if grep -Eiq '^[[:space:]]*(begin|commit|rollback|start transaction)[[:space:]]*;' "$f"; then
    echo "✗ $f tiene su propio begin/commit: sacalo, el script ya corre todo en una transacción." >&2
    exit 1
  fi
done

# 5. Correr todas las pendientes en una sola transacción
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT
{
  echo "set client_min_messages = warning;"
  echo "begin;"
  (( PROBAR )) && printf '%s\n' "$BOOT"
  for f in "${PENDIENTES[@]}"; do
    echo "\\echo '→ $f'"
    echo "\\i $PWD/$f"
    echo "insert into migraciones.aplicadas (archivo) values ('$f');"
  done
  if (( PROBAR )); then echo "rollback;"; else echo "commit;"; fi
} > "$TMP"

echo "Migraciones pendientes: ${PENDIENTES[*]}"
"${PSQL[@]}" -f "$TMP"

if (( PROBAR )); then
  echo "✓ Prueba OK: las migraciones corren sin error (no se guardó nada)."
else
  echo "✓ Aplicadas: ${PENDIENTES[*]}"
fi
