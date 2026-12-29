# hear.py <asr dir> <mix.wav> [k/n]: whisper listens to the finished mix, line by line: is every word still understood?
import sys,os,re,json,numpy as np,soundfile as sf,sherpa_onnx
from scipy.signal import resample_poly
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A,F=sys.argv[1:3];k,n=map(int,(sys.argv[3:] or ['0/1'])[0].split('/'));L=json.load(open(H+'/data/words.json'))['L']
R=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=A+'/base.en-encoder.int8.onnx',decoder=A+'/base.en-decoder.int8.onnx',tokens=A+'/base.en-tokens.txt',num_threads=1)
NU={'1':'one','2':'two','3':'three','4':'four','5':'five','6':'six','7':'seven','8':'eight','9':'nine','11':'eleven','20':'twenty','40':'forty','12':'twelve','24':'twentyfour','100':'onehundred','1000':'athousand','4000':'fourthousand','41000':'fortyonethousand','96':'ninetysix','97':'ninetyseven','98':'ninetyeight','99':'ninetynine','1973':'nineteenseventythree','10':'ten','400':'fourhundred','1000000000':'onebillion'}
def nm(t): t=t.lower().replace(',','').replace('$',' ');t=re.sub(r'\d+',lambda m:NU.get(m[0],m[0]),t);return re.sub(r'[^a-z]','',t)
import difflib;bad=0
for q,l in enumerate(L):
    if q%n!=k: continue
    a=max(0,int((l['t']-.12)*48000));x,r=sf.read(F,start=a,stop=int((l['e']+.25)*48000));x=x.mean(1);x=np.concatenate([np.zeros(4000),resample_poly(x,1,3),np.zeros(8000)]).astype('float32');s=R.create_stream();s.accept_waveform(16000,x);R.decode_stream(s);h=s.result.text;t=' '.join(w[0] for w in l['w']);u=difflib.SequenceMatcher(None,nm(t),nm(h),False).ratio()
    if u<.93: bad+=1;print(f"{l['id']:4s}{u:.2f} | {t[:110]} | {h.strip()[:110]}",flush=True)
print(k,'done, unclear:',bad)
