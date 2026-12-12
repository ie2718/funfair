import cv2,numpy as np
v=cv2.VideoCapture('./Fallingwater-Film.mp4')
means=[];delta=[]
last=None
while True:
 ok,im=v.read()
 if not ok:break
 x=cv2.resize(im[108:-108],(224,100),interpolation=cv2.INTER_AREA)
 means.append(x.mean())
 delta.append(0 if last is None else cv2.absdiff(x,last).mean())
 last=x
cuts=[int(30*x) for x in [4.5,10.5,15,18,21,25.5,30,33,37.5,40.5,45,48,54]]
print("decoded",len(means),"fade to black",means[0],means[-1],"inside film minimum mean",min(means[40:1690]))
print("largest changes outside edits",[(int(i),round(delta[i],2)) for i in np.argsort(delta)[::-1] if i not in cuts][:9])
print("still", [i for i,d in enumerate(delta) if d<.035 and 30<i<1680][:25])
print("edits", [round(delta[i],2) for i in cuts])
