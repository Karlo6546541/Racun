# vox.py <model dir>: shouts, gasps and crowd voices with the free Kokoro voices (never the narrator's voice) -> audio/vox/<name>.wav (24 kHz)
import sys,os,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
D=sys.argv[1];k=Kokoro(D+'/kokoro.onnx',D+'/voices.bin');O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'vox');M=['am_puck','am_michael','am_eric','am_liam','am_echo','am_adam','bm_george','bm_lewis','am_onyx','am_fenrir'];W=['af_bella','af_nova','bf_emma','af_kore','bf_lily','af_sky','bf_alice','af_sarah']
J=[]
for i,v in enumerate(['am_puck','am_michael','am_fenrir','am_eric']): J+=[(f'achoo{i}',v,1.0,'Achoo!'),(f'choo{i}',v,1.0,'Ah-choo!')]
for i in range(10): J.append((f'no{i}',(M[:5]+W[:5])[i],1.05,'No!'))
for i in range(8): J.append((f'ooh{i}',(M[:4]+W[:4])[i],.7,'Oooooh!'));J.append((f'yay{i}',(M[2:6]+W[:4])[i],1.0,'Hooray!'));J.append((f'yeah{i}',(M[:4]+W[4:8])[i],1.0,'Yeah!'));J.append((f'ty{i}',(M[1:5]+W[2:6])[i],1.05,'Thank you, Barry!'));J.append((f'me{i}',M[i],1.1,['Me!','I am!','Me!','I am Barry!','Me!','I am!','Here!','Me!'][i]))
for i,s in enumerate(['Oof!','Ow!','Ugh!','Ouch!','Whoa!','Argh!','Oof!','Ow!']): J.append((f'oof{i}',M[i],1.15,s))
for i,s in enumerate(['Push!','Heave!','Push!','Heave!','Harder!','Push!']): J.append((f'push{i}',['am_fenrir','am_onyx','am_adam','bm_george','am_echo','am_eric'][i],1.0,s))
J+=[('nooo0','bm_george',.6,'Nooooooo!'),('nooo1','am_onyx',.6,'Noooooooo!'),('hm0','am_puck',.7,'Hmmmm.'),('hm1','am_michael',.7,'Hmm.'),('uhoh','am_eric',.9,'Uh-oh.'),('huh0','am_echo',1,'Huh?'),('huh1','am_adam',1,'Huh?'),('huh2','bm_lewis',1,'What?'),('mine0','am_liam',1,'Hey!'),('mine1','am_echo',1,'Hey!'),('hi','am_puck',.95,'Hi.'),('hi2','am_michael',.95,'Hi.'),('waa','am_fenrir',.6,'Waaaaah!'),('oops','am_puck',.9,'Oops.'),('hello','am_onyx',.95,'Hello?'),('police','bm_lewis',1.05,'Police!'),('bye','am_liam',1,'Bye!'),('moo','am_echo',.8,'Whoooo!')]
T=['Did you see that? I have no idea what is happening here.','He was asleep the whole time, I am telling you.','I just want my money back, please, thank you very much.','Where is the end of this line? Is this the line?','My cousin works at a bank and he says it is fine.','No no no, you go first, I will wait here.','Is that a shark? Why is there a shark in the bank?','I heard it was somebody very old. Or very young.','Excuse me, sorry, can I get through, thank you.','It said open at nine and now it is almost ten.']
for i,s in enumerate(T): J.append((f'talk{i}',(M[:5]+W[:5])[i],1.0,s))
a,b=[int(x) for x in (sys.argv[2:] or ['0/1'])[0].split('/')]
for n,(name,v,sp,s) in enumerate(J):
    if n%b!=a: continue
    x,r=k.create(s,voice=v,speed=sp,lang='en-gb' if v[0]=='b' else 'en-us');x=np.asarray(x,float);q=np.where(abs(x)>.012)[0]
    if len(q)<50: print('silent',name);continue
    x=x[max(q[0]-int(.01*r),0):q[-1]+int(.04*r)];sf.write(f'{O}/{name}.wav',x/abs(x).max()*.9,r)
print('done',a,len(J))
