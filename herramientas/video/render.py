import json, subprocess, os, sys
from PIL import Image, ImageDraw, ImageFilter
D='/tmp/film/'; W,H=1080,1920; FPS=30; XF=0.3
taps=json.load(open(D+'taps.json')); taps['06c_modal']=[195,735]; taps['07e_close']=[283,724]
scenes=[('s1',[('01_landing',2.6),('01b_landing',2.6)]),
 ('s2',[('02_welcome',2.2),('02b_welcome',2.8)]),
 ('s3',[('03_compro',1.9),('03b_compro',1.9),('03c_compro',2.0),('03d_compro',2.2)]),
 ('s4',[('04_vendo',2.0),('04b_vendo',2.0),('04c_vendo',2.0)]),
 ('s5',[('05_home',3.4),('05b_home',3.4)]),
 ('s6',[('06_match',2.2),('06b_match',2.6),('06c_modal',2.4)]),
 ('s6b',[('06d_chat',4.2)]),
 ('s7',[('07_home_conv',2.0),('07b_conv',1.6),('07c_conv',1.6),('07d_conv',1.8),('07e_close',2.2)]),
 ('outro',[('OUTRO',5.0)])]
SX,SY,SW,SH=150,330,780,1560
mask=Image.new('L',(SW,SH),0); ImageDraw.Draw(mask).rounded_rectangle((0,0,SW-1,SH-1),44,fill=255)
shadow=Image.new('RGBA',(W,H),(0,0,0,0)); ImageDraw.Draw(shadow).rounded_rectangle((SX+6,SY+14,SX+SW+6,SY+SH+14),48,fill=(31,42,68,70)); shadow=shadow.filter(ImageFilter.GaussianBlur(18))
cache={}
def base(shot,cap):
    k=(shot,cap)
    if k in cache: return cache[k]
    if shot=='OUTRO': im=Image.open(D+'gfx/outro.png').convert('RGB')
    else:
        im=Image.new('RGB',(W,H),(243,236,221)); im.paste(shadow,(0,0),shadow)
        s=Image.open(D+'shots/'+shot+'.jpg').convert('RGB').resize((SW,SH),Image.LANCZOS); im.paste(s,(SX,SY),mask)
        c=Image.open(D+f'gfx/cap_{cap}.png').convert('RGBA'); im.paste(c,(0,20),c)
    cache[k]=im; return im
def ring(im,pt,ph):
    im=im.copy(); o=Image.new('RGBA',(W,H),(0,0,0,0)); d=ImageDraw.Draw(o)
    x,y=SX+pt[0]*2, SY+pt[1]*2; r=34+30*ph; a=int(200*(1-ph*0.6))
    d.ellipse((x-34,y-34,x+34,y+34),fill=(255,255,255,int(120*(1-ph*0.5))))
    d.ellipse((x-r,y-r,x+r,y+r),outline=(232,93,63,a),width=7)
    im.paste(o,(0,0),o); return im
def frame(cap,shot,dur,t):
    im=base(shot,cap); tp=taps.get(shot)
    TP=0.6
    if tp and t>dur-TP: im=ring(im,tp,(t-(dur-TP))/TP)
    return im
os.makedirs(D+'scenes',exist_ok=True)
prev_last=None; listing=[]
for si,(cap,shots) in enumerate(scenes):
    out=D+f'scenes/{si:02d}_{cap}.mp4'; tmp=out[:-4]+'.tmp.mp4'
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
        '-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p',tmp],stdin=subprocess.PIPE)
    seq=[(cap,s,d) for s,d in shots]; n=0
    for i,(c,s,d) in enumerate(seq):
        nf=round(d*FPS)
        for f in range(nf):
            t=f/FPS; im=frame(c,s,d,t)
            # fundido de entrada: desde la toma anterior (o la escena anterior)
            src=None
            if i>0: src=frame(*seq[i-1],seq[i-1][2]-1e-6)
            elif prev_last is not None: src=prev_last
            if src is not None and t<XF: im=Image.blend(src.convert('RGB'),im.convert('RGB'),t/XF)
            if si==len(scenes)-1 and t>d-0.6: im=Image.blend(im,Image.new('RGB',(W,H),(31,42,68)),(t-(d-0.6))/0.6*0.0)
            p.stdin.write(im.convert('RGB').tobytes()); n+=1
    p.stdin.close(); assert p.wait()==0; os.rename(tmp,out)
    prev_last=frame(*seq[-1],seq[-1][2]-1e-6) if seq[-1][1]!='OUTRO' else None
    prev_last=base(seq[-1][1],cap) if seq[-1][1] in taps and taps.get(seq[-1][1]) is None else prev_last
    listing.append(f"file '{out}'"); print(cap,n,'frames',flush=True)
open(D+'list.txt','w').write('\n'.join(listing)+'\n')
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',D+'list.txt','-c','copy','-movflags','+faststart',D+'OtraMano_como_funciona.tmp.mp4'],check=True)
os.rename(D+'OtraMano_como_funciona.tmp.mp4',D+'OtraMano_como_funciona.mp4')
