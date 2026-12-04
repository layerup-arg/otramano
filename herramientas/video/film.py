import json, urllib.parse as up, datetime, sys
from playwright.sync_api import sync_playwright
OUT='/tmp/film/shots/'
CAMP={1:'Pilar',2:'Martínez',3:'Puertos'}
S1={'id':'s1','name':"St John's",'campuses':[{'id':i,'name':n,'sort_order':i} for i,n in CAMP.items()]}
grades=[{'id':g,'school_id':'s1','name':f'{g}° grado','sort_order':g} for g in range(1,7)]
cat={301:('Aprender a Ser 3','Equipo editorial','Santillana',24000,'es'),302:('Matemática en acción 3','Equipo editorial','Kapelusz',21500,'es'),
     303:('Oxford Discover 3','Kathleen Kampa','Oxford',32000,'en'),304:("Charlie and the Chocolate Factory",'Roald Dahl','Puffin',15000,'en'),
     305:('El Principito','Antoine de Saint-Exupéry','Salamandra',9800,'es'),306:('Cuentos de la selva','Horacio Quiroga','Losada',8500,'es'),
     201:('Aprender a Ser 2','Equipo editorial','Santillana',23000,'es'),202:('Oxford Discover 2','Kathleen Kampa','Oxford',31000,'en'),
     203:('Fantastic Mr Fox','Roald Dahl','Puffin',13500,'en'),204:('Matemática en acción 2','Equipo editorial','Kapelusz',20500,'es')}
B={i:{'id':i,'grade_id':i//100,'title':t,'author':a,'publisher':p,'estimated_price':pr,'language':l,'active':True} for i,(t,a,p,pr,l) in cat.items()}
names={'u1':'Sofía Herrera','a':'Ana Martínez','b':'Bea López','c':'Carla Ruiz','d':'Dora Paz','e':'Eva Gómez','f':'Flor Díaz'}
campus_of={'u1':1,'a':1,'b':1,'c':2,'d':3,'e':1,'f':2}
wants=[{'user_id':'e','book_id':i} for i in (201,202,203)]+[{'user_id':'f','book_id':202},{'user_id':'c','book_id':201}]+[{'user_id':'b','book_id':303},{'user_id':'d','book_id':301}]
offers=[]; oid=[0]
def off(s,ids):
    for i in ids: oid[0]+=1; offers.append({'id':oid[0],'book_id':i,'seller_id':s,'status':'available','created_at':'2026-12-01T10:00:00+00:00'})
off('a',[301,302,303,305]); off('b',[301,306]); off('c',[302,304,306]); off('d',[303]); off('e',[204])
convs=[]
ME={'auth':True,'profile':True}
now=lambda: datetime.datetime.utcnow().isoformat()+'+00:00'
def ok(row,q):
    for k,v in q.items():
        if k in('select','order','limit','on_conflict'): continue
        op,_,val=v[0].partition('.')
        x=row.get(k); x=str(x).lower() if isinstance(x,bool) else str(x)
        if op=='eq' and x!=val: return False
        if op=='neq' and x==val: return False
        if op=='in' and x not in val[1:-1].split(','): return False
    return True
def side(c): return 0 if c['buyer_id']=='u1' else 1
def ser(c):
    return {k:v for k,v in c.items() if k!='books'} | {'buyer':{'full_name':names[c['buyer_id']]},'seller':{'full_name':names[c['seller_id']]},
        'books':[{'book_id':b,'buyer_status':s[0],'seller_status':s[1],'added_at':c['created_at'],'book':B[b]} for b,s in c['books'].items()]}
def handler(route):
    req=route.request; u=up.urlparse(req.url); q=up.parse_qs(u.query); path=u.path; m=req.method
    J=lambda b,s=200: route.fulfill(status=s, content_type='application/json', body=json.dumps(b))
    if path.endswith('/auth/v1/user'): return J({'id':'u1'})
    if path.endswith('/profiles'): return J([{'id':'u1','full_name':names['u1']}])
    if path.endswith('/profile_contact'):
        return J([{'whatsapp':'5491140000000'}] if ME['profile'] else ([] if m=='GET' else [{'whatsapp':'1'}]), 200 if m=='GET' else 201)
    if path.endswith('/school_members'):
        if 'user_id' in q: return J([{'role':'member','campus_id':1 if ME['profile'] else None,'school':S1}])
        return J([{'user_id':k,'campus':{'id':v,'name':CAMP[v]}} for k,v in campus_of.items()])
    if path.endswith('/grades'): return J(grades)
    if path.endswith('/books'): return J(sorted([b for b in B.values() if ok(b,q)], key=lambda b:b['title']))
    if path.endswith('/wants'):
        if m=='GET': return J([{**w,'user':{'full_name':names[w['user_id']]},'book':B[w['book_id']]} for w in wants if ok(w,q)])
        if m=='POST':
            for r in json.loads(req.post_data): wants.append({'user_id':'u1',**r})
            return route.fulfill(status=201)
        if m=='DELETE':
            ids=q['book_id'][0][4:-1].split(','); wants[:]=[w for w in wants if not (w['user_id']=='u1' and str(w['book_id']) in ids)]; return route.fulfill(status=204)
    if path.endswith('/offers'):
        if m=='GET': return J([{**o,'seller':{'full_name':names[o['seller_id']]},'book':B[o['book_id']]} for o in reversed(offers) if ok(o,q)])
        if m=='POST':
            body=json.loads(req.post_data); body=body if isinstance(body,list) else [body]; out=[]
            for r in body: oid[0]+=1; r={'id':oid[0],'status':'available','seller_id':'u1','created_at':now(),**r}; offers.append(r); out.append(r)
            return J(out,201)
    if path.endswith('/conversations'): return J([ser(c) for c in sorted(convs,key=lambda c:c['updated_at'],reverse=True)])
    if '/rpc/' in path:
        fn=path.split('/')[-1]; a=json.loads(req.post_data or '{}')
        if fn=='contact_seller':
            os_=[o for o in offers if o['id'] in a['p_offers']]; s=os_[0]['seller_id']
            convs.append({'id':1,'buyer_id':'u1','seller_id':s,'created_at':now(),'updated_at':now(),'buyer_closed_at':None,'seller_closed_at':None,
                          'books':{o['book_id']:['pending','pending'] for o in os_}})
            return J([{'seller_name':names[s],'whatsapp':'5491155554444'}])
        c=next((c for c in convs if c['id']==a.get('p_conv')),None)
        if fn=='mark_conversation_book':
            c['books'][a['p_book']][side(c)]=('bought' if side(c)==0 else 'sold') if a['p_done'] else 'pending'; c['updated_at']=now(); return J(None)
        if fn=='mark_conversation_all':
            for b in c['books']: c['books'][b][side(c)]='bought'
            return J(None)
        if fn=='close_conversation': c['buyer_closed_at']=now(); return J(None)
        if fn=='conversation_contact': return J([{'name':names[c['seller_id']],'whatsapp':'5491155554444'}])
        if fn=='set_my_campus': return J(None)
    return J([])
FONTCSS="""@font-face{font-family:'Nunito';font-weight:200 1000;src:url(/__f/nunito.woff2) format('woff2')}
@font-face{font-family:'Fraunces';font-weight:100 900;src:url(/__f/fraunces.woff2) format('woff2')}"""
FONTS={'nunito':'/tmp/fontsdl/fontsource-variable-nunito/files/nunito-latin-wght-normal.woff2','fraunces':'/tmp/fontsdl/fontsource-variable-fraunces/files/fraunces-latin-wght-normal.woff2'}
taps={}
with sync_playwright() as p:
    b=p.chromium.launch()
    UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
    def newpage():
        ctx=b.new_context(viewport={'width':390,'height':780},device_scale_factor=2,user_agent=UA,has_touch=True,is_mobile=True)
        pg=ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/*.supabase.co/**', handler); pg.route('https://api.github.com/**', lambda r: r.fulfill(status=404))
        pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body=FONTCSS, content_type='text/css'))
        pg.route('**/__f/*', lambda r: r.fulfill(path=FONTS[r.request.url.split('/')[-1].split('.')[0]], content_type='font/woff2'))
        pg.errs=errs; return pg
    def shot(pg,name,tap=None,wait=700):
        pg.wait_for_timeout(wait)
        t=None
        if tap:
            el=pg.locator(tap).first; el.scroll_into_view_if_needed(); pg.wait_for_timeout(250)
            bb=el.bounding_box(); t=[bb['x']+bb['width']/2, bb['y']+bb['height']/2]
        pg.screenshot(path=OUT+name+'.jpg', type='jpeg', quality=92)
        taps[name]=t
        if tap: el.click()
    def login(pg):
        pg.goto('http://localhost:8765/'); pg.evaluate("localStorage.clear(); localStorage.setItem('otramano.session', JSON.stringify({access_token:'T',refresh_token:'R',expires_at: Math.floor(Date.now()/1000)+3600, user:{id:'u1',email:'m@x',user_metadata:{}}}))")
        pg.reload(); pg.wait_for_timeout(1200)
    # 1 portada
    pg=newpage(); pg.goto('http://localhost:8765/'); pg.evaluate('localStorage.clear()'); pg.reload()
    shot(pg,'01_landing',wait=1500); shot(pg,'01b_landing'); 
    taps['01_landing']=None
    lb=pg.locator('[data-action=login]').first.bounding_box(); taps['01b_landing']=[lb['x']+lb['width']/2, lb['y']+lb['height']/2]
    # 2 bienvenida
    ME['profile']=False; pg=newpage(); login(pg)
    shot(pg,'02_welcome',wait=800)
    pg.locator('form[data-action=save] input[type=tel], form[data-action=save] input[name=phone]').first.fill('11 4000 0000')
    sel=pg.locator('form[data-action=save] [name=campus], form[data-action=save] input[type=radio]').first
    try: pg.locator('form[data-action=save] label:has-text("Pilar")').first.click()
    except Exception as e: print('campus', e)
    shot(pg,'02b_welcome',tap='form[data-action=save] button[type=submit]')
    ME['profile']=True
    # 3 compro
    pg=newpage(); login(pg)
    pg.goto('http://localhost:8765/#/compro'); pg.wait_for_timeout(900); pg.click('.tab >> text=3°')
    shot(pg,'03_compro',tap='[data-action=want][data-id="301"]')
    shot(pg,'03b_compro',tap='[data-action=want][data-id="303"]')
    shot(pg,'03c_compro',tap='[data-action=want-all]')
    shot(pg,'03d_compro',wait=900)
    # 4 vendo
    pg.goto('http://localhost:8765/#/vendo'); pg.wait_for_timeout(900); pg.click('.tab >> text=2°')
    shot(pg,'04_vendo',tap='[data-action=offer][data-id="201"]')
    shot(pg,'04b_vendo',tap='[data-action=offer][data-id="202"]')
    shot(pg,'04c_vendo',wait=900)
    # 5 inicio
    pg.goto('http://localhost:8765/#/'); pg.wait_for_timeout(1400)
    shot(pg,'05_home',wait=300)
    pg.evaluate("document.querySelector('.home-matches')?.scrollIntoView({block:'start'}); window.scrollBy(0,-70)")
    shot(pg,'05b_home',tap='.hm-card[data-mode=tienen]')
    # 6 coincidencias + contacto
    shot(pg,'06_match',wait=1300)
    shot(pg,'06b_match',tap='[data-action=contact]')
    shot(pg,'06c_modal',wait=900)
    href=pg.locator('[data-wa-open]').get_attribute('href'); open('/tmp/film/wa_text.txt','w').write(up.parse_qs(up.urlparse(href).query).get('text',[''])[0])
    pg.keyboard.press('Escape')
    # 7 conversación
    pg.goto('http://localhost:8765/#/'); pg.wait_for_timeout(1400)
    shot(pg,'07_home_conv',tap='.conv-card')
    shot(pg,'07b_conv',tap='[data-action=mark][data-done=true] >> nth=0',wait=1100)
    shot(pg,'07c_conv',tap='[data-action=mark][data-done=true] >> nth=0',wait=900)
    shot(pg,'07d_conv',tap='[data-action=close]',wait=900)
    shot(pg,'07e_close',wait=600)
    print('errs', pg.errs)
    json.dump(taps,open('/tmp/film/taps.json','w'),indent=0)
    b.close()
