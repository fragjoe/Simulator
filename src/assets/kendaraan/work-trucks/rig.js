// ❓ Ukuran perlengkapan kerja dalam meter dan urutan demo ilustratif (§211).
import * as THREE from 'three';
import { M } from '../../../core/materials.js';
import { shadowAll } from '../../../core/helpers.js';
import { group,box,batch,sides,step } from './parts.js';
import { bulk, freight } from './catalog.js';
import { buildBulk } from './bulk.js';
import { buildGoods } from './goods.js';
import { buildMachines } from './machines.js';

const paint=color=>new THREE.MeshStandardMaterial({color,roughness:0.45,metalness:0.23});

export function buildWorkTruck(a,id,spec,deckParent,mats,chassis,trailer,params) {
  const isBulk=!!bulk[id];
  const title=(bulk[id]??freight[id])[0];
  const length=spec.deckX1-spec.deckX0, d=length/2, h=spec.deckHeight;
  const center=(spec.deckX1+spec.deckX0)/2-spec.fifthX;
  const base=group(deckParent,'workDeck',center,h,0);
  const frame=group(base,'deckFrame');
  const mat={steel:M.steel,dark:M.darkSteel,black:M.rubber,wood:mats.palletWood,
    red:paint(0xad3425),gold:paint(0xf2aa15),blue:paint(0x15628c),white:paint(0xe3e8e9),
    grain:paint(params.cargoType==='Jagung'?0xe3a52e:0xc99b53),canvas:paint(0x194d6b)};
  const {dark,gold,red}=mat;
  const isContainer=id.startsWith('iso');
  if (!isContainer && id!=='lowbed' && id!=='extend' && id!=='dolly') box(frame,'platform',0,-0.072,0,length,0.144,2.46,dark,0.018);
  if (!spec.isSemi) for(const s of sides) box(frame,'subframe',0,-0.17,s*0.44,length-0.25,0.19,0.11,dark);
  if (!isContainer && !['lowbed','extend','dolly'].includes(id)) for(const s of sides) {
    box(frame,'sideChannel',0,-0.083,1.21*s,length,0.155,0.075,mat.blue);
    for(let x=-d+0.23;x<d;x+=0.62) box(frame,'reflector',x,-0.07,s*1.251,0.29,0.046,0.008,x<0?gold:mat.white);
  }
  if (isContainer) {
    for(const x of [-d+.64,d-.27]) box(frame,'crossMember',x,-0.083,0,0.16,0.16,1.16,dark);
  }
  batch(frame);
  const ctx={base,id,d,h,mat,mats,spec,trailer,deckParent};
  const rig=isBulk?buildBulk(ctx):['knuckle','telescope','lowbed','extend','dolly'].includes(id)?buildMachines(ctx):buildGoods(ctx);
  let steer=0,spin=0;
  function sync(){
    chassis.wheelSet.sync(steer,spin);
    trailer?.wheelSet.sync(0,spin);
  }
  const control=(name,label,min,max,value,apply,unit='',pivots=[])=>a.addJoint(name,{
    type:'fn',group:'Operasi · '+title,label,min,max,value,apply,unit,pivots});
  control('steerAngle','Kemudi',-35,35,0,v=>{steer=v*Math.PI/180;sync();},'°');
  control('wheelRoll','Putar roda',0,360,0,v=>{spin=-v*Math.PI/180;sync();},'°');
  if(spec.isSemi) a.addJoint('articulateYaw',{label:'Belokan trailer',obj:deckParent,axis:'y',min:-45,max:45,value:0});
  let load=params.showCargo===false?0:1, phase=0;
  const options=Object.fromEntries((rig.controls??[]).map(([key,,,,initial])=>[key,initial]));
  const update=()=>rig.move(phase,load,options);
  for(const [key,label,min,max,value] of rig.controls??[]){
    control(key,label,min,max,value,v=>{options[key]=v;update();});
  }
  control('cargoLoad',rig.loadLabel??'Isi awal',0,1,load,v=>{load=v;update();});
  control('workCycle',rig.label,0,1,0,v=>{phase=v;update();},'',rig.pivots);
  a.addSocket('wheelCenter',a.root,0,0,0,{type:'truck_lane'});
  a.addSocket('deckCenter',base,0,0,0,{type:'cargo_deck'});
  for(const s of sides)a.addSocket(s<0?'sideLoadLeft':'sideLoadRight',base,0,-h,s*1.45,{type:'forklift_dock'});
  if(rig.outlet)a.addSocket('workPoint',rig.outlet,0,0,0,{type:'work_point'});
  a.demoDuration=16;
  a.demo=t=>a.set('workCycle',step(t,0.04,0.95));
  a.info={length:spec.totalLength,width:spec.bodyW,height:+new THREE.Box3().setFromObject(a.root,true).max.y.toFixed(2)};
  const tip=id==='endDump'||id==='scrap';
  const target=id==='lowbed'?-4:0;
  const dist=id==='lowbed'?22:id==='iso20'?12:tip?(spec.isSemi?21:15):spec.isSemi?16:13;
  a.views={
    'Keseluruhan':{cam:[target+dist,dist*.57,id==='feedAuger'?-dist:dist],target:[target,tip?4.3:2,0]},
    'Sisi kerja':{cam:[-1,4,dist*1.35],target:[-1,1.8,0]},
    'Belakang':{cam:[-dist,6,dist*0.65],target:[-d,1.5,0]},
    'Sisi kiri':{cam:[-1,4,-dist*1.35],target:[-1,1.8,0]},
  };
  shadowAll(a.root);
  return a;
}
