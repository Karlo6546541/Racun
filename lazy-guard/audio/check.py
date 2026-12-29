# check.py <asr dir> <lines dir> [k/n]: whisper reads every recorded line back; prints lines whose words differ
import sys,os,re,numpy as np,soundfile as sf,sherpa_onnx
from scipy.signal import resample_poly
sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))));from script import S
A,D=sys.argv[1:3];k,n=map(int,(sys.argv[3:] or ['0/1'])[0].split('/'))
R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=A+'/base.en-encoder.int8.onnx',decoder=A+'/base.en-decoder.int8.onnx',tokens=A+'/base.en-tokens.txt',num_threads=1)
N=lambda t:re.sub(r"[^a-z0-9 ]","",t.lower().replace('-',' ')).split()
for q,(i,t,p) in enumerate(S):
    if q%n!=k: continue
    x,r=sf.read(f'{D}/{i}.wav');x=np.concatenate([np.zeros(4000),resample_poly(x,2,3),np.zeros(8000)]).astype('float32');s=R.create_stream();s.accept_waveform(16000,x);R.decode_stream(s);h=s.result.text
    if N(h)!=N(t): print(i,'|',t,'|',h.strip())
