# 5. Mezcla la voz (vo_*.wav) con el video mudo: cada frase entra 0,25 s después de que empieza su escena.
import json, subprocess, os
os.chdir('/tmp/film')
vo=json.load(open('vo.json'))
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'render.py')).read()
scenes=eval(src.split('scenes=')[1].split('\nSX,SY')[0])
t=0; inputs=[]; parts=[]
for i,(cap,shots) in enumerate(scenes):
    d=sum(x[1] for x in shots); assert vo[cap]+0.45<=d, f'la escena {cap} es más corta que su frase'
    ms=int((t+0.25)*1000); inputs+=['-i',f'vo_{cap}.wav']; parts.append(f'[{i}:a]adelay={ms}|{ms}[a{i}]'); t+=d
fc=';'.join(parts)+';'+''.join(f'[a{i}]' for i in range(len(scenes)))+f'amix=inputs={len(scenes)}:normalize=0,loudnorm=I=-16:TP=-1.5,apad=whole_dur={t}[out]'
subprocess.run(['ffmpeg','-y','-v','error',*inputs,'-filter_complex',fc,'-map','[out]','-ar','48000','-ac','2','-t',str(t),'vo_full.wav'],check=True)
subprocess.run(['ffmpeg','-y','-v','error','-i','OtraMano_como_funciona.mp4','-i','vo_full.wav','-map','0:v','-map','1:a','-c:v','copy',
                '-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart','tmp_con_voz.mp4'],check=True)
os.rename('tmp_con_voz.mp4','OtraMano_como_funciona_con_voz.mp4'); print('Listo: /tmp/film/OtraMano_como_funciona_con_voz.mp4')
