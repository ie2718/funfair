import { Model } from './geometry.js';
import { materials } from './materials.js';
import { architecture, makeFlag } from './architecture.js';
import { modelWings } from './wings.js';
import { gardens } from './gardens.js';
import { buildInteriors } from './interiors.js';
import { createDoors } from './doors.js';
import { rooms } from './exhibit-layout.js';

export function buildWhiteHouse() {
  const model=new Model(),m=materials();
  architecture(model,m);modelWings(model,m);
  const buildingGroups=model.groups.length;
  gardens(model,m);
  const interiors=buildInteriors(model);
  const root=model.finish(),flag=makeFlag();
  root.add(flag.mesh);
  const doors=createDoors(root,m);
  const roomGroups=new Map(rooms.map(r=>[r.id,root.getObjectByName('Exhibit_'+r.id)]));
  return {root,materials:m,flag,doors,interiors,roomGroups,pickable:root.children.slice(0,buildingGroups)};
}
