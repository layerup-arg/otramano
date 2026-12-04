import json
from playwright.sync_api import sync_playwright
F='/tmp/fontsdl/'
import base64
u=lambda f: 'data:font/woff2;base64,'+base64.b64encode(open(F+f,'rb').read()).decode()
FACES="@font-face{font-family:'Nunito';font-weight:200 1000;src:url(%s)} @font-face{font-family:'Fraunces';font-weight:100 900;src:url(%s)}" % (u('fontsource-variable-nunito/files/nunito-latin-wght-normal.woff2'), u('fontsource-variable-fraunces/files/fraunces-latin-wght-normal.woff2'))
caps=json.load(open('/tmp/film/captions.json'))
wa=open('/tmp/film/wa_text.txt').read()
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':1080,'height':300})
    for k,t in caps.items():
        pg.set_content(f"""<style>{FACES} html,body{{margin:0;background:transparent}}
        .c{{width:1080px;height:300px;display:flex;align-items:center;justify-content:center;padding:0 70px;box-sizing:border-box;
        font-family:Fraunces;font-weight:700;font-size:52px;line-height:1.18;color:#1F2A44;text-align:center}} b{{color:#E85D3F;font-weight:800}}</style>
        <div class=c><div>{t}</div></div>""")
        pg.wait_for_timeout(200); pg.screenshot(path=f'/tmp/film/gfx/cap_{k}.png', omit_background=True)
    # chat genérico
    pg=b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
    msg=wa.replace('&','&amp;').replace('<','&lt;').replace('\n','<br>')
    pg.set_content(f"""<style>{FACES} body{{margin:0;font-family:Nunito;background:#EDE6DA}}
    .h{{background:#1F2A44;color:#fff;padding:54px 18px 16px;display:flex;align-items:center;gap:12px;font-weight:800;font-size:18px}}
    .av{{width:40px;height:40px;border-radius:50%;background:#F2B33D;color:#1F2A44;display:grid;place-items:center;font-weight:800}}
    .s{{font-size:13px;font-weight:600;opacity:.7}}
    .m{{margin:26px 14px 0 60px;background:#D9FDD3;border-radius:16px 4px 16px 16px;padding:12px 14px 22px;font-size:16px;line-height:1.4;color:#1F2A44;position:relative;box-shadow:0 1px 1px rgba(0,0,0,.1)}}
    .t{{position:absolute;right:10px;bottom:4px;font-size:11px;opacity:.55}}
    .bar{{position:fixed;bottom:0;left:0;right:0;background:#F6F2EA;padding:12px 12px 30px;display:flex;gap:10px}}
    .in{{flex:1;background:#fff;border-radius:22px;padding:11px 16px;color:#8A8F9C}} .sd{{width:44px;height:44px;border-radius:50%;background:#2F8F6B;color:#fff;display:grid;place-items:center;font-size:20px}}
    </style><div class=h><div class=av>A</div><div>Ana Martínez<div class=s>en línea</div></div></div>
    <div class=m>{msg}<span class=t>21:14 ✓✓</span></div><div class=bar><div class=in>Mensaje</div><div class=sd>➤</div></div>""")
    pg.wait_for_timeout(300); pg.screenshot(path='/tmp/film/shots/06d_chat.jpg',type='jpeg',quality=92)
    # cierre
    pg=b.new_page(viewport={'width':1080,'height':1920})
    pg.set_content(f"""<style>{FACES} body{{margin:0;width:1080px;height:1920px;background:#1F2A44;color:#fff;font-family:Nunito;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}}
    .mk{{width:190px;height:190px;border-radius:52px;background:#FBF7EF;display:grid;place-items:center;font-size:110px;transform:rotate(-6deg);box-shadow:14px 14px 0 #F2B33D;margin-bottom:70px}}
    .n{{font-family:Fraunces;font-weight:800;font-size:120px}} .n span{{color:#E85D3F}}
    .t{{font-family:Fraunces;font-weight:700;font-size:62px;line-height:1.2;margin-top:40px}} .t em{{font-style:normal;color:#F2B33D}}
    .f{{font-size:36px;opacity:.75;margin-top:70px;line-height:1.45;padding:0 120px}}</style>
    <div class=mk>📚</div><div class=n>Otra<span>Mano</span></div><div class=t>Los libros también<br><em>pasan de grado.</em></div>
    <div class=f>Para las familias de St John's.<br>Los precios son de referencia: el final lo acuerdan entre ustedes.</div>""")
    pg.wait_for_timeout(300); pg.screenshot(path='/tmp/film/gfx/outro.png')
    b.close()
