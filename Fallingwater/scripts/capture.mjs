import {chromium} from 'playwright-core';
import {access,mkdir,writeFile,rename} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const candidates=[process.env.CHROME_BIN,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
let executablePath;
for(const path of candidates){try{await access(path);executablePath=path;break;}catch{}}
if(!executablePath)throw new Error('Set CHROME_BIN to a Chromium executable.');
const flags=new Set(process.argv.slice(2));
const browser=await chromium.launch({executablePath,headless:true,timeout:60000,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--disable-background-timer-throttling']});
try{
  const page=await browser.newPage({viewport:{width:1440,height:888},deviceScaleFactor:1,acceptDownloads:true});
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message);});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error('WEBGL',m.text());}});
  const url=pathToFileURL(resolve(root,'index.html'));url.searchParams.set('capture','1');
  await page.goto(url.href,{waitUntil:'load',timeout:120000});
  await page.waitForFunction(()=>Boolean(window.fallingwater)||document.querySelector('#startup a'));
  if(!await page.evaluate(()=>Boolean(window.fallingwater)))throw new Error(await page.locator('#startup').innerText());
  console.log('Viewer loaded through file://',JSON.stringify(await page.evaluate(()=>window.fallingwater.state())));
  await page.evaluate(()=>window.fallingwater.water(false));
  const previews=resolve(root,'previews');await mkdir(previews,{recursive:true});
  const chosen=process.argv.find(s=>s.startsWith('--views='))?.slice(8).split(',')||['classic','terrace'];
  for(const key of chosen){
    await page.evaluate(k=>window.fallingwater.setView(k),key);
    await page.locator('#view').screenshot({path:resolve(previews,key+'.jpg'),type:'jpeg',quality:93,timeout:120000,style:'.dock,.gesture { visibility:hidden !important; }'});
    console.log('Saved '+key+'.jpg');
  }
  if(flags.has('--check')){
    for(const key of ['terrace','stair','site','classic']){
      await page.locator('[data-view="'+key+'"]').click();
      await page.waitForFunction(()=>!window.fallingwater.state().transitioning);
      if(await page.locator('[data-view="'+key+'"]').getAttribute('aria-pressed')!=='true')throw new Error('Preset failed: '+key);
      console.log(key,JSON.stringify(await page.evaluate(()=>window.fallingwater.state().eye)));
    }
    await page.locator('#woods').click();
    if(await page.evaluate(()=>window.fallingwater.state().forest))throw new Error('Woodland visibility failed.');
    await page.locator('#woods').click();await page.locator('#flow').click();
    if(!await page.evaluate(()=>window.fallingwater.state().flowing))throw new Error('Stream animation failed.');
    await page.locator('#flow').click();await page.locator('#info').click();
    if(!await page.locator('#notes').isVisible())throw new Error('Model notes failed.');
    await page.keyboard.press('Escape');
    const before=await page.evaluate(()=>window.fallingwater.state().eye);
    await page.mouse.move(710,395);await page.mouse.down();await page.mouse.move(800,414,{steps:4});await page.mouse.up();await page.waitForTimeout(180);
    const after=await page.evaluate(()=>window.fallingwater.state().eye);
    if(Math.hypot(...before.map((v,i)=>v-after[i]))<.1)throw new Error('Orbit failed.');
    const distance=()=>page.evaluate(()=>{const s=window.fallingwater.state();return Math.hypot(...s.eye.map((v,i)=>v-s.look[i]));});
    const initialDistance=await distance();await page.mouse.wheel(0,-170);
    await page.waitForFunction(d=>{const s=window.fallingwater.state();return Math.hypot(...s.eye.map((v,i)=>v-s.look[i]))<d-.05;},initialDistance);
    const oldLook=await page.evaluate(()=>window.fallingwater.state().look);
    await page.mouse.down({button:'right'});await page.mouse.move(835,438,{steps:3});await page.mouse.up({button:'right'});
    await page.waitForFunction(prev=>Math.hypot(...window.fallingwater.state().look.map((v,i)=>v-prev[i]))>.015,oldLook);
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);
    const ok=await page.evaluate(()=>{const r=document.querySelector('.dock').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&document.querySelector('#view').height>0;});
    if(!ok)throw new Error('Portrait viewport failed.');
    await page.setViewportSize({width:1440,height:888});
  }
  if(flags.has('--export')){
    for(const [kind,file] of [['architecture','Fallingwater-Architecture.glb'],['site','Fallingwater.glb']]){
      const data=await page.evaluateHandle(k=>window.fallingwater.binary(k),kind);
      const length=await data.evaluate(v=>v.byteLength),buffer=Buffer.alloc(length);
      for(let i=0;i<length;i+=2**20){
        const encoded=await data.evaluate((v,start)=>new Promise((done,fail)=>{
          const reader=new FileReader();reader.onload=()=>done(reader.result.split(',')[1]);reader.onerror=()=>fail(reader.error);
          reader.readAsDataURL(new Blob([v.subarray(start,start+2**20)]));
        }),i);
        Buffer.from(encoded,'base64').copy(buffer,i);
      }
      await data.dispose();
      if(buffer.toString('ascii',0,4)!=='glTF'||buffer.readUInt32LE(8)!==length)throw new Error('Incomplete GLB '+file);
      const dest=resolve(root,file);await writeFile(dest+'.partial',buffer);await rename(dest+'.partial',dest);
      console.log('Saved '+file);
    }
  }
  if(errors.length)throw new Error(errors.join('\n'));
}finally{await browser.close();}
