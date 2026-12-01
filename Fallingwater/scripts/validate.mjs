import {readFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import validator from 'gltf-validator';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
for(const name of ['Fallingwater-Architecture.glb','Fallingwater.glb']){
  const file=await readFile(resolve(root,name));
  const report=await validator.validateBytes(file,{uri:name,maxIssues:250});
  const {numErrors,numWarnings,messages}=report.issues;
  const doc=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString('utf8'));
  const external=[...doc.buffers,...doc.images].filter(x=>x.uri);
  console.log(name,JSON.stringify({bytes:file.length,meshes:doc.meshes.length,materials:doc.materials.length,cameras:doc.cameras?.length,externalResources:external.length,errors:numErrors,warnings:numWarnings}));
  if(messages.some(x=>x.severity<2))console.log(messages.filter(x=>x.severity<2).slice(0,8));
  if(numErrors||numWarnings||external.length||doc.cameras?.length!==4)process.exitCode=1;
}
