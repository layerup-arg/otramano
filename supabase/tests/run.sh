#!/usr/bin/env bash
# Crea una base temporal, aplica los scripts y corre el escenario de prueba de permisos.
# Uso: PGHOST=/tmp PGPORT=5432 PGUSER=postgres supabase/tests/run.sh
set -e
cd "$(dirname "$0")/.."
DB=otramano_test
psql -q -c "drop database if exists $DB" -c "create database $DB"
psql -q -d $DB -c "do \$\$ begin create role anon nologin; exception when duplicate_object then null; end \$\$;" \
           -c "do \$\$ begin create role authenticated nologin; exception when duplicate_object then null; end \$\$;"
sed '/^create role/d' tests/mock_supabase.sql | psql -q -v ON_ERROR_STOP=1 -d $DB
psql -q -v ON_ERROR_STOP=1 -d $DB -f 001_base.sql 2>/dev/null
psql -q -v ON_ERROR_STOP=1 -d $DB -f 002_modelo.sql
psql -q -d $DB -f tests/rls_test.sql

# Uniformes (015): base aparte, para no mezclar con el escenario de libros
DB=otramano_test_uniformes
psql -q -c "drop database if exists $DB" -c "create database $DB"
sed '/^create role/d' tests/mock_supabase.sql | psql -q -v ON_ERROR_STOP=1 -d $DB
psql -q -v ON_ERROR_STOP=1 -d $DB -f 001_base.sql 2>/dev/null
psql -q -v ON_ERROR_STOP=1 -d $DB -f 002_modelo.sql
psql -q -v ON_ERROR_STOP=1 -d $DB -f 015_uniformes.sql
psql -q -d $DB -f tests/uniformes_test.sql
psql -q -v ON_ERROR_STOP=1 -d $DB -f 018_vendo_uniformes.sql
psql -q -d $DB -f tests/vendo_uniformes_test.sql
psql -q -v ON_ERROR_STOP=1 -d $DB -f 019_compro_uniformes.sql
psql -q -d $DB -f tests/compro_uniformes_test.sql
psql -q -v ON_ERROR_STOP=1 -d $DB -f 020_contacto_uniformes.sql
psql -q -d $DB -f tests/contacto_uniformes_test.sql
for f in 003_datos_st_johns 005_autor_editorial 007_contactar_vendedor 008_idioma 009_sedes 010_contactar_comprador 012_conversaciones; do
  psql -q -v ON_ERROR_STOP=1 -d $DB -f $f.sql >/dev/null 2>&1 || true
done
psql -q -v ON_ERROR_STOP=1 -d $DB -f 012_conversaciones.sql
psql -q -v ON_ERROR_STOP=1 -d $DB -f 021_conversaciones_uniformes.sql
psql -q -d $DB -f tests/conversaciones_uniformes_test.sql
