import {readFile,rename,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {draco} from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder':await draco3d.createDecoderModule(),
  'draco3d.encoder':await draco3d.createEncoderModule(),
});
const settings={
  quantizePosition:16,
  quantizeNormal:16,
  quantizeColor:16,
  quantizeTexcoord:16,
  quantizeGeneric:16,
};
const force=process.argv.includes('--force');
for(const name of ['Fallingwater-Architecture.glb','Fallingwater.glb']){
  const file=resolve(root,name),before=await readFile(file);
  const json=JSON.parse(before.subarray(20,20+before.readUInt32LE(12)).toString('utf8'));
  if(json.extensionsRequired?.includes('KHR_draco_mesh_compression')&&!force){
    console.log(name+' is already Draco compressed; skipped.');
    continue;
  }
  const document=await io.readBinary(new Uint8Array(before));
  await document.transform(draco(settings));
  const data=Buffer.from(await io.writeBinary(document));
  if(data.length>=before.length){
    console.log(name+' compression did not reduce size; left unchanged.');
    continue;
  }
  await writeFile(file+'.partial',data);
  await rename(file+'.partial',file);
  console.log(name+': '+(before.length/1e6).toFixed(2)+' MB -> '+(data.length/1e6).toFixed(2)+' MB');
}
