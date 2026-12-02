import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildWhiteHouse } from './scene.js';

// Bake instance tints into ordinary PBR materials for glTF readers.
export function exportScene() {
  const {root}=buildWhiteHouse(),tinted=new Map();
  const matrix=new T.Matrix4(),color=new T.Color(),nodes=[];
  root.traverse(node=>{if(node.isInstancedMesh&&node.instanceColor)nodes.push(node);});
  for(const node of nodes){
    const batches=new Map();
    for(let i=0;i<node.count;i++){
      node.getColorAt(i,color);
      const hex=color.getHex();
      if(!batches.has(hex))batches.set(hex,[]);
      batches.get(hex).push(i);
    }
    for(const [hex,indices] of batches){
      const key=node.material.uuid+'/'+hex;
      if(!tinted.has(key)){
        const mat=node.material.clone();mat.color.multiply(new T.Color(hex));
        mat.name=node.material.name+' '+hex.toString(16).padStart(6,'0');tinted.set(key,mat);
      }
      const batch=new T.InstancedMesh(node.geometry,tinted.get(key),indices.length);
      indices.forEach((source,i)=>{node.getMatrixAt(source,matrix);batch.setMatrixAt(i,matrix);});
      batch.name=batch.material.name;batch.computeBoundingSphere();node.parent.add(batch);
    }
    node.removeFromParent();
  }
  // glTF animations require TRS on nodes, including static meshes whose
  // transforms were batched directly as matrices during model construction.
  root.traverse(node=>{
    if(!node.matrixAutoUpdate)node.matrix.decompose(node.position,node.quaternion,node.scale);
  });
  root.updateMatrixWorld(true);
  return root;
}

export function writeGLB(root) {
  return new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,animations:root.animations});
}
