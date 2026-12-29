# tag.py <dir of the tagging model>: what does a machine hear in every sound? (AudioSet labels) : a listening test for syn.py
import sys,os,glob,numpy as np,sherpa_onnx as so
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import syn as s
from scipy.signal import resample_poly
D=glob.glob(sys.argv[1]+'/*/')[0];t=so.AudioTagging(so.AudioTaggingConfig(model=so.AudioTaggingModelConfig(ced=D+'model.int8.onnx',num_threads=1),labels=D+'class_labels_indices.csv',top_k=4))
def tag(x):
    x=s.nl(s.st(x),-16).mean(1);x=np.pad(x,(s.N(.25),s.N(.35)));y=resample_poly(x,1,3).astype('float32');q=t.create_stream();q.accept_waveform(16000,y);return ', '.join(f'{e.name} {e.prob:.2f}' for e in t.compute(q))
if __name__=='__main__':
    for e in sys.argv[2:]:
        try: x=eval(e,{k:getattr(s,k) for k in dir(s)});print(f'{e:26.26s} {tag(x)}')
        except Exception as ex: print(e,repr(ex)[:160])
