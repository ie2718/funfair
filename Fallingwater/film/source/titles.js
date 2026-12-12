const sm=(a,b,t)=>{let x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)}
export function titles(c,t){
 if(t>10.5&&t<56)return;
 c.save()
 const gold='#ecc68d',white='#fff9ed'
 function cover(col,alpha){
  c.globalAlpha=alpha;c.fillStyle=col;c.fillRect(0,0,1920,864)
 }
 function type(str,font,x,y,space,alpha,col=white,center=true){
  c.font=font;c.textAlign='left';c.textBaseline='middle'
  let widths=Array.from(str,ch=>c.measureText(ch).width)
  if(center)x-=(widths.reduce((a,b)=>a+b,0)+space*(widths.length-1))*.5
  c.globalAlpha=alpha;c.fillStyle=col;
  Array.from(str).forEach((ch,i)=>{c.fillText(ch,x,y);x+=widths[i]+space})
 }
 function mark(y,alpha,u){
  c.save();c.translate(960,y);c.globalAlpha=alpha;c.lineWidth=2.3;c.strokeStyle=gold;
  const lines=[[-22,25,-22,-29],[-22,-29,-9,-29,-9,23],[-49,4,49,4,49,11,-49,11,-49,4],[-34,-12,29,-12,29,-5,-34,-5,-34,-12],[-10,23,39,23]]
  for(let [j,arr] of lines.entries()){
   c.beginPath();c.setLineDash([300*sm(j*.055,.78+j*.055,u),330])
   for(let k=0;k<arr.length;k+=2)c.lineTo(arr[k],arr[k+1])
   c.stroke()
  }
  c.restore()
 }
 if(t<4.5){
  const m=1-sm(3.2,4.36,t),d=1-sm(.23,2.94,t)
  cover('#051613',.69*(1-sm(3.39,4.55,t)))
  mark(283+16*d,sm(.17,1.09,t)*m,t*.78)
  type('流水别墅','112px SimSun',960,433+19*d,33+4*t,m*sm(.4,1.52,t))
  type('FALLINGWATER','34px Baskerville, Georgia',960,559+24*d,13+1.3*t,m*sm(.88,1.87,t),gold)
  cover('#000',1-sm(0,1,t))
 }else if(t<10.5){
  let a=sm(5.13,6.09,t)*(1-sm(9.08,10.03,t))
  let g=c.createRadialGradient(138,799,32,138,799,640)
  g.addColorStop(0,'rgba(5,14,10,.84)');g.addColorStop(1,'rgba(5,14,10,0)')
  cover(g,a)
  c.fillStyle=gold;c.globalAlpha=a;c.fillRect(125,631,86*sm(5,6.5,t),3)
  type('宾夕法尼亚州 · 熊溪','40px SimSun',123,695+11*(1-a),4,a,white,false)
  type('BEAR RUN   /   PENNSYLVANIA','19px Arial',125,753+15*(1-a),5,a,gold,false)
 }else if(t>=56){
  let a=sm(56.74,57.77,t)
  cover('#091613',sm(56.09,58.18,t)*.97)
  mark(307,a,(t-56.55)*.95)
  type('FALLINGWATER','86px Baskerville, Georgia',960,445+15*(1-a),17+.9*(t-56),a)
  type('FRANK LLOYD WRIGHT    /    1935','21px Arial',960,545,5.7,sm(57.08,57.95,t),gold)
  cover('#000',sm(59.04,59.93,t))
 }
 c.restore()
}
