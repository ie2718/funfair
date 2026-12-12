const fs=require('fs'),pw=require('playwright-core'),build=require('esbuild'),path=require('path'),http=require('http')
const mode=process.argv[2]||'board'
;(async()=>{
 const js=build.buildSync({entryPoints:['stage.js'],bundle:true,format:'iife',minify:true,write:false}).outputFiles[0].text
 const dest=process.env.PREFIX||'take'
 fs.mkdirSync(dest,{recursive:true})
 const server=http.createServer((req,res)=>{
 if(req.method==='POST'&&/^\/\d+\.jpg$/.test(req.url)){
 const out=fs.createWriteStream(dest+req.url);req.pipe(out);out.on('finish',()=>{res.end('ok')})
 }else if(req.url==='/stage.js'){res.setHeader('Content-Type','text/javascript');res.end(js)}
 else res.end('<html><meta charset=utf-8><body><script src="/stage.js"></script></body></html>')
 })
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const browser=await pw.chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--disable-background-timer-throttling']})
 try{
 let p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log(e));p.on('console',e=>console.log(e.text().slice(0,1600)))
 await p.goto('http://127.0.0.1:'+server.address().port,{timeout:90000})
 await p.evaluate(async ({mode,fps,from,to})=>{
 const {shots,length,shoot}=window.film
 const save=(cv,key,q)=>new Promise((ok,bad)=>cv.toBlob(blob=>fetch('/'+key+'.jpg',{method:'POST',body:blob}).then(ok,bad),'image/jpeg',q))
 if(mode==='board'){
 let c=document.createElement('canvas'),w=464,h=208;c.width=3*w;c.height=7*h
 const ctx=c.getContext('2d')
 for(let i=0;i<shots.length;i++){
 let t=shots[i][0],d=(shots[i+1]?.[0]??length)-t
 for(let j=0;j<3;j++){
 let v=shoot(t+d*[.001,.5,.999][j],w,h)
 ctx.drawImage(v,j*w,i%7*h);ctx.fillStyle='#000b';ctx.fillRect(j*w,i%7*h,36,20);ctx.font='14px Arial';ctx.fillStyle='white';ctx.fillText(i+'.'+j,j*w+4,i%7*h+15)
 }
 if(i%7===6)await save(c,10000+Math.floor(i/7),.94)
 }
 }
 let t0=performance.now(),waiting=[]; let out=document.createElement("canvas");out.width=1920;out.height=864;let c2=out.getContext("2d",{alpha:false})
 for(let i=from;i<to;i++){if(mode==='titles' && i>=315&&i<1620)continue;
 c2.globalAlpha=1;c2.drawImage(shoot((i+.368)/fps,1920,864),0,0);c2.globalAlpha=.5;c2.drawImage(shoot((i+.632)/fps,1920,864),0,0);
 c2.globalAlpha=1; window.film.titles(c2,i/fps);waiting.push(save(out,i,.976));if(waiting.length>=4)await waiting.shift()
 if((i-from)%60===59)console.log('frame',i,'s',(performance.now()-t0)/1000)
 }
 await Promise.all(waiting)
 console.log('rendered',to-from,'frames at',(performance.now()-t0)/(to-from),'ms/f')
 },{mode,fps:30,from:+process.argv[3]||0,to:+process.argv[4]||(mode==='board'?12:1800)})
 }finally{await browser.close();server.close()}
})()