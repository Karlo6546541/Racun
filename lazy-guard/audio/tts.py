# tts.py <model dir> [voice] [speed]: reads every line of script.py with the free Kokoro voice -> audio/lines/<id>.wav (24 kHz, silence trimmed)
import sys,os,numpy as np,soundfile as sf
sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))));from script import S;from kokoro_onnx import Kokoro
D,V,SP=sys.argv[1],(sys.argv[2:] or ['bm_george'])[0],float((sys.argv[3:] or ['1.12'])[0]);k=Kokoro(D+'/kokoro.onnx',D+'/voices.bin');O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'lines_'+V);os.makedirs(O,exist_ok=True)
part=[int(x) for x in (sys.argv[4:] or ['0/1'])[0].split('/')]
T=0
for n,(i,t,p) in enumerate(S):
    if n%part[1]!=part[0] or os.environ.get('ONLY') and i not in os.environ['ONLY'].split(','): continue
    a,r=k.create(t,voice=V,speed=SP,lang='en-gb' if V[0]=='b' else 'en-us');a=np.asarray(a,float);e=np.abs(a);q=np.where(e>.012)[0];a=a[max(q[0]-int(.03*r),0):q[-1]+int(.08*r)];sf.write(f'{O}/{i}.wav',a,r);T+=len(a)/r
print(V,round(T,1),'s speech')
