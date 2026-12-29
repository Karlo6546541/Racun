# sf.py: plays notes of the free SoundFonts (FluidR3 GM/GS and MuseScore General, all MIT) through fluidsynth, and reads the CC0 samples of sonic-pi
import os,subprocess,tempfile,numpy as np,soundfile as sf,mido
B=os.environ.get('SND','/tmp/claude-0/s/893472022183/scratchpad/deb/x');GM=B+'/fluid-soundfont-gm/usr/share/sounds/sf2/FluidR3_GM.sf2';GS=B+'/fluid-soundfont-gs/usr/share/sounds/sf2/FluidR3_GS.sf2';MS=B+'/musescore-general-soundfont/usr/share/sounds/sf3/MuseScore_General_Full.sf3';SP=B+'/sonic-pi-samples/usr/share/sonic-pi/samples/'
SR=48000;TPB=960
def play(notes,font=GM,prog=0,bank=0,tail=1.5,gain=.5,drum=False,cc=()):
    """notes = [(start s, length s, midi key, velocity 0..1)] -> stereo float array"""
    m=mido.MidiFile(ticks_per_beat=TPB);t=mido.MidiTrack();m.tracks.append(t);ch=9 if drum else 0;E=[]
    t.append(mido.MetaMessage('set_tempo',tempo=500000,time=0));K=TPB*2
    t.append(mido.Message('control_change',channel=ch,control=0,value=bank if bank<128 else 0,time=0));t.append(mido.Message('control_change',channel=ch,control=32,value=0,time=0));t.append(mido.Message('program_change',channel=ch,program=prog,time=0))
    for c,v in cc: t.append(mido.Message('control_change',channel=ch,control=c,value=v,time=0))
    for a,d,k,v in notes: E.append((a,1,int(round(k)),max(1,min(127,int(v*127)))));E.append((a+max(d,.02),0,int(round(k)),0))
    E.sort();p=0
    for a,on,k,v in E: q=int(round(a*K));t.append(mido.Message('note_on' if on else 'note_off',channel=ch,note=k,velocity=v,time=q-p));p=q
    t.append(mido.MetaMessage('end_of_track',time=int(tail*K)));f=tempfile.mktemp('.mid');w=f+'.wav';m.save(f)
    subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g',str(gain),'-r',str(SR),'-o','synth.midi-bank-select=gs','-o','synth.dynamic-sample-loading=1','-O','float','-T','wav','-F',w,font,f],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    x,r=sf.read(w,always_2d=True);os.remove(f);os.remove(w);return x
_C={}
def smp(n,r=1.0):
    """CC0 sample of sonic-pi, r = playing speed"""
    if n not in _C:
        x,q=sf.read(SP+n+'.flac',always_2d=True);x=x if x.shape[1]==2 else np.repeat(x,2,1)
        if q!=SR: i=np.arange(int(len(x)*SR/q))*q/SR;x=np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in (0,1)],1)
        _C[n]=x
    x=_C[n]
    if r!=1: i=np.arange(int(len(x)/r))*r;x=np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in (0,1)],1)
    return x
def gs(bank,prog,key=60,d=2.0,v=.9): return play([(0,d,key,v)],GS,prog,bank,.8)
