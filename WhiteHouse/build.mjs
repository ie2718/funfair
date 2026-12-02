import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { build } from 'esbuild';
import { zipSync } from 'three/addons/libs/fflate.module.js';

async function sources(dir) {
  const entries=await readdir(dir,{withFileTypes:true});
  const files=await Promise.all(entries.map(entry=>{
    const path=dir+'/'+entry.name;
    return entry.isDirectory()?sources(path):path;
  }));
  return files.flat().sort();
}

const files=[...await sources('src'),'build.mjs','README.md','package.json','package-lock.json','Start-LAN.py'];
const entries=await Promise.all(files.sort().map(async name=>[name,new Uint8Array(await readFile(name))]));
const zip=Buffer.from(zipSync(Object.fromEntries(entries),{level:6,mtime:new Date(2020,0,1)}));
await mkdir('dist/downloads',{recursive:true});
await writeFile('dist/downloads/White-House-ThreeJS.zip',zip);
const hasGLB=await stat('dist/downloads/White-House.glb').then(s=>s.isFile(),()=>false);

const bundle = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, legalComments: 'inline', format: 'iife', target: 'es2020' });
const [template, css, license, font, fontLicense] = await Promise.all([
  readFile('src/viewer.html', 'utf8'), readFile('src/viewer.css', 'utf8'),
  readFile('node_modules/three/LICENSE', 'utf8'), readFile('src/fonts/instrument-serif-italic.woff2'),
  readFile('src/fonts/Instrument-Serif-OFL.txt', 'utf8')
]);
const styles = css.replace('INSTRUMENT_FONT', 'data:font/woff2;base64,' + font.toString('base64'));
const posters = {};
for (const view of ['north', 'south', 'east', 'west', 'aerial']) {
  try {
    const img = await readFile('src/posters/' + view + '.webp');
    posters[view] = 'data:image/webp;base64,' + img.toString('base64');
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = template.replace('/* VIEWER_CSS */', () => styles).replace('/* VIEWER_JS */', () => script)
  .replace('SOURCE_ZIP_URL', () => 'data:application/zip;base64,'+zip.toString('base64'))
  .replace('GLB_AVAILABLE',String(hasGLB))
  .replace('id="poster-data">{}', () => 'id="poster-data">' + JSON.stringify(posters))
  .replace('<!-- THREE_LICENSE -->', () => '<!-- Three.js\n' + license + '\nInstrument Serif\n' + fontLicense + '\n-->');
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log('Built self-contained dist/index.html');
