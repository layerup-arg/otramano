# Testing de punta a punta (local)

Prueba la app real de `develop` contra una base Postgres local con **todas** las migraciones y RLS de verdad,
con familias inventadas en 2 escuelas. **No toca dev ni producción.** Se usó para el testing completo del 8/12/2026.

| Archivo | Qué hace |
|---|---|
| `mock_e2e.sql` | Simula lo mínimo de Supabase: roles, `auth.users`, `auth.uid()` (lee el token) |
| `stubs.sql` | Simula `cron`, `net` (pg_net) y `vault` para que corran las migraciones de reportes |
| `seed.sql`, `seed2.sql` | 2 escuelas (St John's y "Colegio Ejemplo") y 6 familias inventadas (Ana admin, Beto, Caro, Dani sin escuela, Eli de la otra escuela, Fede en las dos) |
| `reset.sql` | Borra publicaciones, búsquedas y conversaciones para volver a empezar |
| `rls.sql` | Chequeos de permisos directo en la base (aislamiento entre escuelas, WhatsApp privado, anon) |
| `shim.py` | Mini PostgREST + Auth en `:54321`: corre cada pedido como `authenticated` con RLS. Token = `uid:<uuid>` |
| `h.js` | Ayudante Playwright: abre la app como una familia (celular o compu) y desvía `*.supabase.co` al shim |
| `ejemplo_*.js` | Ejemplos de recorridos (uniformes; dos escuelas) |

## Cómo se arma
```bash
mkdir -p /tmp/e2e/shots && cp herramientas/testing/* /tmp/e2e/
service postgresql start            # Postgres 16; usuario postgres con clave "pg"
export PGHOST=localhost PGUSER=postgres PGPASSWORD=pg
psql -c "create database e2e"; psql -d e2e -f /tmp/e2e/mock_e2e.sql -f /tmp/e2e/stubs.sql
cp -r supabase /tmp/mig && sed -i -E '/create extension if not exists (pg_cron|pg_net)/d' /tmp/mig/0*.sql
DATABASE_URL=postgresql://postgres:pg@localhost/e2e /tmp/mig/migrar.sh
psql -d e2e -f /tmp/e2e/seed.sql -f /tmp/e2e/seed2.sql
pip install psycopg2-binary && (cd /tmp/e2e && python3 shim.py &)
python3 -m http.server 8765 &       # en la raíz del repo
node /tmp/e2e/ejemplo_uniformes.js  # capturas en /tmp/e2e/shots
```
Notas: el binario oficial de PostgREST no se puede bajar desde el contenedor de Claude, por eso existe `shim.py`
(soporta lo que usan los repositorios: select con embebidos, filtros eq/neq/in/is, order, insert/upsert/patch/delete, rpc).
Todo con datos inventados: nunca poner datos reales acá (el repo es público).
