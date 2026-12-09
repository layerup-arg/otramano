# Mini "PostgREST + Supabase Auth" local, solo para probar OtraMano de punta a punta contra un Postgres real con RLS.
# Token = "uid:<uuid>". Corre cada pedido como rol authenticated (o anon) con request.jwt.claims.
import json, re, sys, urllib.parse as up
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
import psycopg2, psycopg2.extras

DSN = 'host=localhost dbname=e2e user=postgres password=pg'
LOG = open('/tmp/e2e/shim.log', 'a')

def conn():
    c = psycopg2.connect(DSN); c.autocommit = False; return c

META = conn()
def q0(sql, *a):
    with META.cursor() as cur:
        cur.execute(sql, a); r = cur.fetchall(); META.rollback(); return r

FKS = q0("""select con.conname, cl.relname, a.attname, fcl.relname, fa.attname
  from pg_constraint con join pg_class cl on cl.oid=con.conrelid join pg_namespace n on n.oid=cl.relnamespace
  join pg_class fcl on fcl.oid=con.confrelid
  join pg_attribute a on a.attrelid=con.conrelid and a.attnum=con.conkey[1]
  join pg_attribute fa on fa.attrelid=con.confrelid and fa.attnum=con.confkey[1]
  where con.contype='f' and n.nspname='public' and array_length(con.conkey,1)=1""")
PKS = {r[0]: r[1] for r in q0("""select cl.relname, array_agg(a.attname::text order by a.attnum) from pg_index i join pg_class cl on cl.oid=i.indrelid
  join pg_namespace n on n.oid=cl.relnamespace join pg_attribute a on a.attrelid=cl.oid and a.attnum=any(i.indkey)
  where i.indisprimary and n.nspname='public' group by cl.relname""")}

def split_top(s):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch == '(': d += 1
        if ch == ')': d -= 1
        if ch == ',' and d == 0: out.append(cur); cur = ''
        else: cur += ch
    if cur: out.append(cur)
    return [x.strip() for x in out if x.strip()]

def ident(x):
    if not re.fullmatch(r'[a-z_][a-z0-9_]*', x): raise ValueError('ident ' + x)
    return '"' + x + '"'

def find_rel(src, tgt, hint):
    cands = []
    for con, t, c, ft, fc in FKS:
        if hint and con != hint and c != hint: continue
        if t == src and ft == tgt: cands.append(('one', c, fc))      # src.c -> tgt.fc
        elif t == tgt and ft == src: cands.append(('many', fc, c))   # tgt.c -> src.fc
    if len(cands) != 1: raise ValueError(f'embed ambiguo/no encontrado {src}->{tgt}!{hint}: {cands}')
    return cands[0]

N = [0]
def build_obj(table, alias, select):
    parts = []
    for item in split_top(select or '*'):
        m = re.fullmatch(r'(?:([a-z_]+):)?([a-z_]+)(?:!([a-z_]+))?\((.*)\)', item, re.S)
        if m:
            name, tgt, hint, sub = m.groups(); name = name or tgt
            kind, lc, rc = find_rel(table, tgt, hint)
            N[0] += 1; a2 = f't{N[0]}'
            inner = build_obj(tgt, a2, sub)
            if kind == 'one':
                sq = f'(select {inner} from {ident(tgt)} {a2} where {a2}.{ident(rc)} = {alias}.{ident(lc)})'
            else:
                sq = f"(select coalesce(json_agg({inner}), '[]'::json) from {ident(tgt)} {a2} where {a2}.{ident(rc)} = {alias}.{ident(lc)})"
            parts.append(f"'{name}', {sq}")
        elif item == '*':
            return f'to_json({alias}.*)'
        else:
            name, _, col = item.rpartition(':'); name = name or col
            parts.append(f"'{name}', {alias}.{ident(col)}")
    return 'json_build_object(' + ', '.join(parts) + ')'

OPS = {'eq': '=', 'neq': '<>', 'gt': '>', 'gte': '>=', 'lt': '<', 'lte': '<='}
def where(alias, q):
    conds, args = [], []
    for k, vs in q.items():
        if k in ('select', 'order', 'limit', 'on_conflict', 'columns'): continue
        for v in vs:
            op, _, val = v.partition('.')
            col = f'{alias}.{ident(k)}'
            if op in OPS: conds.append(f'{col}::text {OPS[op]} %s'); args.append(val)
            elif op == 'in': conds.append(f'{col}::text = any(%s)'); args.append([x.strip('"') for x in val[1:-1].split(',') if x != ''])
            elif op == 'is': conds.append(f'{col} is ' + {'null': 'null', 'true': 'true', 'false': 'false'}[val])
            else: raise ValueError('op ' + op)
    return (' where ' + ' and '.join(conds)) if conds else '', args

def order(alias, q):
    if 'order' not in q: return ''
    out = []
    for o in q['order'][0].split(','):
        p = o.split('.'); s = f'{alias}.{ident(p[0])}'
        if len(p) > 1 and p[1] == 'desc': s += ' desc'
        out.append(s)
    return ' order by ' + ', '.join(out)

def run(token, fn):
    c = conn()
    try:
        with c.cursor() as cur:
            if token and token.startswith('uid:'):
                cur.execute("set local role authenticated")
                cur.execute("select set_config('request.jwt.claims', %s, true)", (json.dumps({'sub': token[4:], 'role': 'authenticated'}),))
            else:
                cur.execute("set local role anon")
            r = fn(cur)
        c.commit(); return r
    except Exception:
        c.rollback(); raise
    finally:
        c.close()

FUNCS = {}
def func_info(name):
    if name not in FUNCS:
        r = q0("""select p.proretset, format_type(p.prorettype,null), coalesce(p.proargnames,'{}'),
                  array(select format_type(t,null) from unnest(p.proargtypes) t)
                  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname=%s""", name)
        if not r: raise ValueError('no existe la función ' + name)
        FUNCS[name] = r[0]
    return FUNCS[name]

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, status, body=None):
        data = b'' if body is None else json.dumps(body, default=str).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers(); self.wfile.write(data)
    def do_OPTIONS(self):
        self.send_response(204)
        for h, v in [('Access-Control-Allow-Origin', '*'), ('Access-Control-Allow-Headers', '*'), ('Access-Control-Allow-Methods', '*')]:
            self.send_header(h, v)
        self.end_headers()
    def do_GET(self): self.handle_any('GET')
    def do_POST(self): self.handle_any('POST')
    def do_PATCH(self): self.handle_any('PATCH')
    def do_DELETE(self): self.handle_any('DELETE')

    def handle_any(self, m):
        u = up.urlparse(self.path); q = up.parse_qs(u.query, keep_blank_values=True)
        tok = (self.headers.get('Authorization') or '').removeprefix('Bearer ').strip()
        n = int(self.headers.get('Content-Length') or 0); raw = self.rfile.read(n) if n else b''
        body = json.loads(raw) if raw else None
        prefer = self.headers.get('Prefer') or ''
        path = u.path
        try:
            if path.startswith('/auth/v1/'):
                return self.auth(path, tok, body)
            assert path.startswith('/rest/v1/')
            rest = path[len('/rest/v1/'):]
            if rest.startswith('rpc/'):
                return self.send(200, self.rpc(tok, rest[4:], body or {}))
            table = rest
            ident(table)
            if m == 'GET':
                obj = build_obj(table, 't0', q.get('select', ['*'])[0])
                w, a = where('t0', q)
                lim = f" limit {int(q['limit'][0])}" if 'limit' in q else ''
                sql = f"select coalesce(json_agg(r), '[]'::json) from (select {obj} r from {ident(table)} t0{w}{order('t0', q)}{lim}) s"
                return self.send(200, run(tok, lambda cur: (cur.execute(sql, a), cur.fetchone()[0])[1]))
            if m == 'POST':
                rows = body if isinstance(body, list) else [body]
                cols = list(rows[0].keys())
                cl = ', '.join(ident(c) for c in cols)
                sql = f"insert into {ident(table)} ({cl}) select {cl} from json_populate_recordset(null::{ident(table)}, %s)"
                if 'merge-duplicates' in prefer:
                    pk = PKS[table]
                    sets = ', '.join(f'{ident(c)} = excluded.{ident(c)}' for c in cols if c not in pk)
                    sql += f" on conflict ({', '.join(ident(c) for c in pk)}) do update set {sets}"
                sql += f" returning to_json({ident(table)}.*)"
                res = run(tok, lambda cur: (cur.execute(sql, (json.dumps(rows),)), [r[0] for r in cur.fetchall()])[1])
                return self.send(201, res if 'return=representation' in prefer else None)
            if m == 'PATCH':
                cols = list(body.keys()); cl = ', '.join(ident(c) for c in cols)
                w, a = where(ident(table), q)
                sql = f"update {ident(table)} set ({cl}) = (select {cl} from json_populate_record(null::{ident(table)}, %s)){w} returning to_json({ident(table)}.*)"
                if len(cols) == 1:
                    sql = f"update {ident(table)} set {cl} = (select {cl} from json_populate_record(null::{ident(table)}, %s)){w} returning to_json({ident(table)}.*)"
                res = run(tok, lambda cur: (cur.execute(sql, [json.dumps(body)] + a), [r[0] for r in cur.fetchall()])[1])
                return self.send(200, res)
            if m == 'DELETE':
                w, a = where(ident(table), q)
                run(tok, lambda cur: cur.execute(f"delete from {ident(table)}{w}", a))
                return self.send(204)
        except psycopg2.Error as e:
            code = e.pgcode or ''
            st = 403 if code == '42501' else 409 if code in ('23505', '23503') else 400
            msg = e.diag.message_primary if e.diag else str(e)
            print(m, self.path, st, code, msg, file=LOG, flush=True)
            return self.send(st, {'message': msg, 'code': code})
        except Exception as e:
            print('SHIM', m, self.path, repr(e), file=LOG, flush=True)
            return self.send(500, {'message': 'shim: ' + str(e)})

    def rpc(self, tok, name, args):
        retset, rettype, names, types = func_info(ident(name).strip('"'))
        parts, vals = [], []
        for k, v in args.items():
            t = types[names.index(k)]
            parts.append(f'{ident(k)} => %s::{t}')
            vals.append(v if not isinstance(v, list) else v)
        call = f"public.{ident(name)}({', '.join(parts)})"
        if retset or rettype == 'record':
            sql = f"select coalesce(json_agg(t), '[]'::json) from {call} t"
        elif rettype == 'void':
            sql = f"select {call}, null::json"
        else:
            sql = f"select to_json({call})"
        def f(cur):
            cur.execute(sql, vals); r = cur.fetchone(); return r[-1]
        return run(tok, f)

    def auth(self, path, tok, body):
        if path.endswith('/user'):
            uid = tok[4:]
            r = q0("select email, raw_user_meta_data from auth.users where id::text=%s", uid)
            if not r: return self.send(401, {'message': 'no user'})
            return self.send(200, {'id': uid, 'email': r[0][0], 'user_metadata': r[0][1] or {}})
        if path.endswith('/token'):
            rt = (body or {}).get('refresh_token', '')
            if not rt.startswith('uid:'): return self.send(400, {'message': 'bad'})
            import time
            return self.send(200, {'access_token': rt, 'refresh_token': rt, 'expires_in': 3600, 'expires_at': int(time.time()) + 3600})
        return self.send(204)

if __name__ == '__main__':
    ThreadingHTTPServer(('127.0.0.1', 54321), H).serve_forever()
