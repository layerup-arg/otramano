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
