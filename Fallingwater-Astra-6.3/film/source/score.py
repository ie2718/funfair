import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path
import time
rng=np.random.default_rng(1935)
sr=48000
N=60*sr
def track(): return np.zeros((2,N),np.float32)
keys,pads,pulse,air=track(),track(),track(),track()
def grid(d):return np.arange(int(d*sr))/sr
def freq(n):return 440*2**((n-69)/12)
def filt(a,hz,kind='lowpass',order=2):
 return signal.sosfilt(signal.butter(order,hz,kind,fs=sr,output='sos'),a).astype(np.float32)
def unit(x):return x/(np.std(x)+1e-10)
def mix(bus,a,start,vol,pan):
 i=int(start*sr)
 if i>=N:return
 n=min(len(a),N-i)
 if n<=0:return
 bus[:,i:i+n]+=a[:n]*vol*np.array([[np.cos((1+pan)*np.pi/4)],[np.sin((1+pan)*np.pi/4)]])
def noise(t):return rng.standard_normal(len(t)).astype('f')
def nkey(ts,n,v,hold=2.45,soft=0):
 f=freq(n);t=grid(hold+2.4);tau=2.23*(245/f)**.28
 sig=np.zeros_like(t)
 # coupled unisons, a short wooden attack and an evolving spectrum
 for k,amp in enumerate([1,.42,.236,.13,.086,.045,.038,.023,.016,.013],1):
  if k*f>9800:break
  a=amp*(1-soft*.26)**(k-1)*np.exp(-t*(.64+.43*k)/tau)
  ph=2*np.pi*f*k*np.sqrt(1+.000139*k*k)*t
  phase=rng.uniform(-.18,.18)
  sig+=a*(.49*np.sin(ph+phase)+.28*np.sin(1.00091*ph+phase)+.23*np.sin(.99886*ph+phase))
 sig*=1-np.exp(-t*172)
 sig+=unit(filt(noise(t),[80,min(f*6,2100)],'bandpass'))*.038*np.exp(-t*63)
 sig*=np.exp(-3.2*np.maximum(t-hold,0))
 mix(keys,sig,ts,v*(230/f)**.132,.29*np.tanh((n-57)/15)+rng.uniform(-.12,.12))
def string(start,n,d,v,pan):
 f=freq(n);t=grid(d)
 env=np.sin(np.pi*(t/d))**1.51
 for j in [-1,1]:
  fo=f*(1+rng.uniform(.0009,.0038)*j)
  ph=2*np.pi*fo*t+.00039*fo*np.sin(2*np.pi*rng.uniform(.52,.83)*t+rng.uniform(0,6))+.03*np.sin(t*29)
  sig=np.sin(ph)+.36*np.sin(2*ph+.3)+.217*np.sin(3*ph-.44)+.11*np.sin(4*ph)*(.6+.3*np.cos(1.7*t))+.076*np.sin(5*ph+.51)
  mix(pads,sig*env,start,v*.61,pan+.28*j)
def bloom(t0,d,v):
 t=grid(d);a=unit(filt(noise(t),[310,2600],'bandpass'))
 mix(pulse,a*np.sin(np.pi*t/d)**3,t0,v,0)
def hit(t0,v):
 t=grid(1.8)
 a=(1-np.exp(-t*72))*np.exp(-4.8*t)*np.sin(2*np.pi*(48*t-1.67*np.exp(-25*t)))
 mix(pulse,a,t0,v,0)
# Twenty bars in D, 80 bpm. The pickup resolves at the first wide view.
harmony=[
 [38,45,52,57,61],[38,45,54,57,64],[35,42,50,54,61],[31,38,47,50,57],
 [33,40,50,52,61],[30,37,45,52,57],[31,38,47,54,57],[33,40,47,52,59],
 [35,42,50,57,61],[31,38,47,50,54],[26,45,50,54,64],[30,37,45,52,57],
 [31,38,47,50,57],[33,40,47,52,62],[35,42,50,54,61],[30,37,45,52,57],
 [31,38,47,54,57],[33,40,50,52,59],[38,45,52,54,61],[26,45,50,54,61]]
for i,ch in enumerate(harmony):
 tm=i*3
 dyn=np.interp(i,[0,2,6,8,10,13,16,18,19],[.22,.6,.79,.66,.36,.59,1,.72,.29])
 for j,n in enumerate(ch):
  if j==0:
   nkey(tm+.045,n,.204*dyn,3.5,1)
  elif i!=0:
   nkey(tm+.067*j,n,.102*dyn,2.6,1)
  string(max(0,tm-1.47),n,6.2,dyn*[.137,.056,.049,.052,.043][j],[0,-.15,.33,-.42,.13][j])
 if i in (2,3,4,5,6,7,8,12,13,14,15,16,17):
  for j,k in enumerate([2,3,4,3,2,3,4,3]):
   if j==0 or (i<=4 and j in [3,7]):continue
   nkey(tm+.375*j+rng.uniform(-.014,.014),ch[k]+(12 if j in [2,6] else 0),dyn*rng.uniform(.043,.076),1.1,1)
  hit(tm,.126*dyn)
  if i in (4,5,6,7,14,15,16,17):hit(tm+1.5,.082*dyn)
 if i in (5,6,7,8,14,15,16,17):
  for j,n in enumerate([ch[3]+12,ch[4]+12]):
   string(tm-.83+j*.75,n,4.44,dyn*.034,j-.55)
for end in [4.5,10.5,18,25.5,33,40.5,48,54]:
 bloom(end-1.7,2.28,.018 if end!=33 else .009)
 if end in [4.5,10.5,25.5,40.5,48,54]:hit(end,.135)
melody=[
 (1.48,76,.113),(2.25,73,.101),(3.02,69,.141),(4.49,74,.217),(5.58,76,.123),(6.04,78,.192),(7.49,73,.136),(8.29,69,.106),
 (9.01,71,.181),(10.48,66,.184),(11.59,69,.12),(12.04,76,.162),(13.55,74,.138),(14.27,73,.106),
 (15,69,.178),(16.47,66,.133),(17.25,64,.114),(18.01,62,.189),(19.18,66,.129),(19.51,71,.148),(20.26,74,.122),(21.06,73,.161),
 (22.51,69,.141),(23.24,64,.082),(24,66,.129),(25.49,74,.177),(26.62,73,.078),(27.02,71,.139),(28.55,66,.087),
 (30.04,57,.117),(30.77,64,.091),(31.52,69,.123),(33.02,73,.165),(34.49,69,.123),(35.22,66,.083),(36.04,62,.147),(37.48,64,.095),(38.27,66,.118),(39.07,69,.158),
 (40.49,76,.18),(41.28,73,.126),(42,78,.196),(43.19,76,.128),(43.51,74,.158),(44.28,69,.104),(45.02,73,.17),(46.48,76,.134),(47.23,78,.154),
 (48.02,81,.193),(49.51,78,.17),(50.17,76,.138),(51.03,74,.217),(52.18,73,.119),(52.52,71,.114),(53.26,69,.128),
 (54,74,.222),(55.53,66,.125),(56.23,64,.086),(57.01,62,.166)]
for ts,n,v in melody:nkey(ts,n,v,2.57,0)
print("orchestration ready",flush=True)
def verb(dry):
 t=grid(4.7);rv=track()
 for c in range(2):
  ir=filt(noise(t),[146,5400],'bandpass')*(1-np.exp(-t*28))*np.exp(-t*1.78)
  ir[:1350]=0;ir=ir/(np.linalg.norm(ir)+1e-9)
  for k in [1450,2290,3788,6241,8024]:ir[k+c*165]+=.15
  rv[c]=signal.oaconvolve(.6*dry[c]+.4*dry[1-c],ir.astype('f'))[:N]
 return rv
music=keys+.46*verb(keys)+pads+.32*verb(pads)+pulse
t=grid(60)
# Independent pink/brown noise bands for the creek, close spray and distant forest
for c in (0,1):
 low=unit(filt(noise(t),[62,550],'bandpass'))
 mid=unit(filt(noise(t),[380,2300],'bandpass'))
 high=unit(filt(noise(t),[1700,8900],'bandpass'))
 level=np.interp(t,[0,2.6,5,9,11,14,15.7,17.2,19,24,26.6,31,37,39,41,47,50,53,55,58,60],[.045,.042,.02,.013,.015,.014,.033,.034,.013,.014,.003,.002,.003,.007,.013,.01,.014,.013,.02,.023,.004])
 air[c]=(low*.7+mid*.45+high*.32)*level*(1+.073*np.sin(t*4.17+c)+.05*np.cos(6.05*t+.8*c))
for ts,pan in [(6.11,.52),(11.57,-.51),(20.47,.55),(38.37,-.49),(44.72,.38),(55.12,.5)]:
 for j in range(3):
  tt=grid([.24,.138,.188][j]);freq0=[1999,2600,2150][j]*rng.uniform(.93,1.1)
  a=np.sin(2*np.pi*(tt*freq0+tt**2*1120+.88*np.sin(35*tt)))*np.sin(np.pi*tt/tt[-1])**2
  mix(air,a,ts+[0,.32,.505][j],.007,pan)
final=(music+air)*np.clip(t/.6,0,1)*np.clip((60-t)/2.58,0,1)**1.55
final=np.tanh(final*.88)
final*=.891/np.max(abs(final))
print('rms',np.std(final),flush=True)
wavfile.write('score.wav',sr,(final.T*32767).astype(np.int16))