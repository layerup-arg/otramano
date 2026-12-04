import numpy as np, sherpa_onnx, soundfile as sf, json
M='/tmp/sh/vits-piper-es_AR-daniela-high/'
cfg=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(
    model=M+'es_AR-daniela-high.onnx',tokens=M+'tokens.txt',data_dir=M+'espeak-ng-data'),num_threads=2))
tts=sherpa_onnx.OfflineTts(cfg)
lines={"s1":"Otra Mano: las familias del colegio se pasan los libros de un grado al otro.",
 "s2":"Entrás con tu cuenta de Gúguel y, la primera vez, elegís tu sede y dejás tu guásap.",
 "s3":"En Compro, tocás «lo quiero» en los libros que necesitás, o «quiero todos».",
 "s4":"En Vendo, marcás los libros que ya usaste y querés pasar.",
 "s5":"En el inicio, ves quién tiene tus libros y quién necesita los tuyos, primero los de tu sede.",
 "s6":"Abrís una familia, ves qué libros coinciden, y tocás el botón verde.",
 "s6b":"Se abre guásap con el mensaje listo, y la lista de libros.",
 "s7":"La charla queda en Conversaciones: marcás lo que compraste y, al terminar, la cerrás.",
 "outro":"Otra Mano. Los libros también pasan de grado."}
d={}
for k,t in lines.items():
    a=tts.generate(t,sid=0,speed=1.0); x=np.array(a.samples,dtype=np.float32); print(k,len(x),a.sample_rate)
    import wave; w=wave.open(f'/tmp/film/vo_{k}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(a.sample_rate); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close(); d[k]=len(x)/a.sample_rate
print(json.dumps(d,indent=0)); print(sum(d.values()))
json.dump(d,open('/tmp/film/vo.json','w'))
