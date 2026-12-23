// ❓ Ukuran mekanisme peragaan, bukan diagram beban atau petunjuk operasi.
import * as THREE from 'three';
import { addRearBumperAndLights } from '../flatbed-truck/chassis.js';
import forklift from '../forklift/index.js';
import { group,box,bar,drum,batch,step,sides,link } from './parts.js';

function crane({base,d,h,id,mat}){
  const {gold,dark,red,steel,black,wood}=mat;
  const knuckle=id==='knuckle', x=d-.81;
  const feet=[];
  for(const s of sides){
    const jack=group(base,'stabilizer',x,0,s*1.02);
    box(jack,'slider',0,.155,-s*.82,.28,.24,1.88,dark);
    drum(jack,'jackHousing',0,.08,0,.125,1.27,red);
    const foot=group(jack,'jackFoot');
    drum(foot,'piston',0,.44,0,.075,.88,steel);
    drum(foot,'pad',0,.042,0,.21,.084,black);
    feet.push({jack,foot,s});
  }
  const tower=group(base,'slewRing',x,0,0);
  drum(tower,'bearing',0,.29,0,.53,.25,dark);
  drum(tower,'column',0,.92,0,.327,1.16,red);
  const arm=group(tower,'boomRoot',0,1.5);
  const paint=knuckle?red:gold;
  box(arm,'boom',-1.26,0,0,2.74,.336,.343,paint,.047);
  const extension=box(arm,'telescopicSection',-1.74,0,0,1.68,.27,.28,steel);
  const fore=group(arm,'elbow',-2.5);
  box(fore,'jib',-.88,0,0,1.96,.238,.25,knuckle?red:steel,.036);
  for(const g of [arm,fore])drum(g,'pin',0,0,0,.168,.42,dark).rotation.x=Math.PI/2;
  const ram=link(tower,'boomCylinder',.09,steel);
  const barrel=link(tower,'boomBarrel',.13,paint);
  const elbowRam=knuckle?link(arm,'elbowRam',.062,steel):null;
  const end=group(fore,'boomTip',-1.83);
  drum(end,'sheave',0,0,0,.13,.29,gold).rotation.x=Math.PI/2;
  const line=link(tower,'winchRope',.016,black);
  const hook=group(tower,'hookBlock');
  box(hook,'hoist',0,.04,0,.15,.21,.165,gold,.039);
  const load=group(hook,'suspendedPallet',0,-1.19,0);
  box(load,'pallet',0,.075,0,1.16,.15,1.02,wood);
  for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)box(load,'concreteBlock',.32*j,.24+i*.186,0,.312,.18,.8,steel,.01);
  for(const s of sides)for(const v of sides)bar(load,'sling',[.57*s,.124,.49*v],[0,1.2,0],.014,dark);
  batch(load);
  const pivots=[{obj:tower,axis:'y',sign:1},{obj:arm,axis:'z',sign:-1},{obj:fore,axis:'z',sign:1}];
  return {label:'Kaki, angkat, putar dan kembali',loadLabel:'Palet beton',outlet:hook,pivots,controls:[['slewAngle','Arah bongkar (°)',-95,95,80]],move(t,l,o){
    const v=1-Math.abs(2*t-1);
    for(const {jack,foot,s} of feet){
      jack.position.z=s*(1.02+1.27*step(v,0,.14));
      foot.position.y=-.77-(h-.77)*step(v,.14,.23);
    }
    const up=step(v,.24,.48), reach=step(v,.46,.63);
    const a=-.57*up,b=knuckle?.65*up*(1-reach):0;
    const length=knuckle?2.5:2.5+1.27*reach;
    extension.position.x=-length+.78;
    arm.rotation.z=a;fore.rotation.z=b;fore.position.x=-length;
    const slew=o.slewAngle*Math.PI/180;
    tower.rotation.y=slew*step(v,.61,.85);
    barrel([-.18,.52,0],[-.09-.71*Math.cos(a),1.01-.71*Math.sin(a),0]);
    elbowRam?.([-1.7,.18,0],[-length-.52*Math.cos(b),.18-.52*Math.sin(b),0]);
    ram([-.18,.52,0],[-1.42*Math.cos(a),1.5-1.42*Math.sin(a),0]);
    const px=-length*Math.cos(a)-1.83*Math.cos(a+b);
    const py=1.5-length*Math.sin(a)-1.83*Math.sin(a+b);
    // Tahan palet di atas dek jika arah belum cukup jauh dari truk.
    const clear=Math.abs(px*Math.sin(slew))>2.07;
    hook.position.set(px,1.19+1.1*up-(clear?h+1.1:0)*step(v,.85,1),0);
    line([px,py,0],[px,hook.position.y+.11,0]);
    load.visible=l>.5;
  }};
}

// ❓ Dolly tiang pancang dengan dua dudukan putar dan batang penarik tengah.
function poleDolly({base,d,mat}){
  const {gold,blue,dark,steel,white}=mat;
  const poles=[],clamps=[];
  box(base,'drawBar',0,-.26,0,2*d-2,.29,.26,dark);
  for(const s of sides){
    const x=s*(d-2.16);
    box(base,'bogieFrame',x,-.08,0,4.26,.16,2.39,blue,.025);
    drum(base,'turntable',x,.09,0,.66,.18,dark);
    box(base,'saddle',x,.24,0,.58,.12,2.38,steel);
    const clamp=group(base,'poleLatch',x,.3);
    for(const side of sides){
      box(base,'poleStop',x,.69,side*1.064,.18,.87,.13,blue);
      box(clamp,'chain',0,.337,side*.96,.06,.7,.04,gold);
    }
    box(clamp,'tieBar',0,.69,0,.11,.05,2,gold);
    clamps.push(clamp);
  }
  for(let i=-1;i<=1;i++){
    const pole=group(base,'spunPile',0,.615,i*.64);
    drum(pole,'concretePile',0,0,0,.315,2*d+.48,white).rotation.z=Math.PI/2;
    for(const s of sides)drum(pole,'endCollar',s*(d+.18),0,0,.323,.12,steel).rotation.z=Math.PI/2;
    batch(pole);poles.push(pole);
  }
  return {label:'Lepas pengikat dan angkat tiang',move(t,l){
    const v=1-Math.abs(2*t-1);
    const n=Math.round(l*3);
    clamps.forEach(c=>{c.position.y=.3+step(v,0,.29);c.visible=v<.29&&n>0;});
    poles.forEach((p,i)=>{p.visible=i<n;p.position.y=.615+(i===n-1?1.66*step(v,.32,.94):0);});
  }};
}

export function buildMachines(ctx){
  if(ctx.id==='dolly')return poleDolly(ctx);
  const {id,base,d,h,mat}=ctx;
  const {blue,steel,dark,gold,wood}=mat;
  if(id==='knuckle'||id==='telescope')return crane(ctx);
  if(id==='extend'){
    const tail=group(base,'slidingTail');
    // Semua lampu, bumper dan pelat berada di ujung bagian geser.
    const rear=group(tail,'tailEquipment',0,-h);
    addRearBumperAndLights(rear,rear,{xBar:-d+.12,bodyW:ctx.spec.bodyW,railZ:ctx.spec.railZ,railYBot:.78,mats:ctx.mats,prefix:'trailerRear'});
    rear.attach(ctx.mats.rearPlate);
    for(const s of sides)box(tail,'slidingGirder',-d+2.85,-.235,s*.65,5.5,.245,.146,dark);
    box(base,'mainDeck',1.45,-.07,0,2*d-2.9,.14,2.46,blue);
    box(tail,'rearDeck',-d+1.45,-.07,0,2.9,.14,2.46,blue);
    for(const s of sides){
      box(tail,'extensionRail',-d+4.6,-.087,s*.81,4.1,.15,.17,steel);
      box(tail,'rearMarker',-d,.015,s*1.09,.09,.27,.18,gold);
    }
    const beams=[];
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.51;
      const beam=group(base,'beamUnit',0,0,z);
      for(const y of [.031,.53])box(beam,'flange',0,y,0,2*d-.4,.058,.44,steel);
      box(beam,'web',0,.28,0,2*d-.4,.5,.047,steel);
      beams.push(beam);
    }
    const pins=sides.map(s=>box(base,'extensionPin',-d+3.17,.016,s*.81,.13,.19,.13,gold));
    return {label:'Lepas pin dan geser dek kosong',controls:[['extensionLength','Tambahan panjang (m)',1,3,3]],move(t,l,o){
      const v=1-Math.abs(2*t-1);
      const raised=step(v,0,.32);
      pins.forEach(pin=>pin.position.y=.016+.2*(step(v,.32,.41)-step(v,.89,.98)));
      tail.position.x=-o.extensionLength*step(v,.42,.88);
      beams.forEach((m,i)=>{m.visible=i<Math.round(4*l)&&raised<1;m.position.y=raised*1.8;});
    }};
  }
  // Dek tengah rendah mengikuti rangka turun.
  const floor=group(base,'lowPlatform');
  const drop=.49;
  box(floor,'frontDeck',4.3,-.08,0,5,.16,2.46,blue);
  box(floor,'axleDeck',-4.78,-.08,0,4.04,.16,2.46,blue);
  box(floor,'wellDeck',-.48,-drop-.078,0,4.56,.156,2.46,blue);
  box(floor,'step',1.8,-.31,0,.115,.62,2.46,blue);
  const rise=drop-.024;
  box(floor,'accessSlope',-2.21,-rise/2-.042,0,Math.hypot(1.1,rise),.085,2.4,blue).rotation.z=-Math.atan2(rise,1.1);
  for(let i=-5;i<=5;i++)box(floor,'oakPlank',-.48,-drop+.012,i*.208,4.43,.024,.2,wood);
  batch(floor);
  const machine=forklift.create(forklift.presets['3 Ton Kompak']);
  machine.set('palletLoad',0);
  machine.set('forkLift',.26);
  base.add(machine.root);
  // Seperti roda FT, putar tapak dalam instans agar sudut kotak pembatas
  // ban tidak menembus tanah ketika roda berputar. Velg ikut poros FL.
  const tires=machine.joints.wheelRoll.pivots.map(({obj})=>{
    const tread=obj.children[0];
    const meshes=[];
    tread.traverse(m=>{if(m.isMesh)meshes.push(m);});
    obj.remove(tread);
    const axle=group(obj.parent,'tireAxle',obj.position.x,obj.position.y,obj.position.z);
    const instances=meshes.map(m=>{
      const tire=new THREE.InstancedMesh(m.geometry,m.material,1);
      tire.name=m.name;
      m.updateMatrix();
      tire.setMatrixAt(0,m.matrix);
      tire.computeBoundingBox();
      axle.add(tire);
      return {tire,local:m.matrix};
    });
    const rot=new THREE.Matrix4(),matrix=new THREE.Matrix4();
    return angle=>{
      obj.rotation.z=angle;
      rot.makeRotationZ(angle);
      for(const {tire,local} of instances){
        tire.setMatrixAt(0,matrix.multiplyMatrices(rot,local));
        tire.instanceMatrix.needsUpdate=true;
      }
    };
  });
  const ties=group(base,'machineRestraints');
  for(const side of sides)for(const x of [-1.52,.1]){
    bar(ties,'tieDown',[x,-rise,.99*side],[-.72,.04,.48*side],.026,gold);
  }
  batch(ties);
  const ramps=[];
  for(const s of sides){
    const ramp=group(base,'rampHinge',-d-.04,-.013,.74*s);
    box(ramp,'rampFrame',-1.69,0,0,3.38,.132,.79,dark);
    for(let i=0;i<15;i++)box(ramp,'grip',-.13-i*.22,.07,0,.104,.038,.76,gold);
    batch(ramp);ramps.push(ramp);
  }
  // 📐 FL 3 Ton Kompak, jarak gandar 1,70 m dan radius ban depan 0,355 m.
  // ❓ Kemiringan mengikuti garis di antara kontak kedua gandar, tanpa simulasi suspensi.
  const slope=Math.asin((h-.08)/3.38);
  const surface=x=>x<-d?Math.max(-h,(x+d)*Math.tan(slope)):
    -rise*THREE.MathUtils.clamp((x+2.76)/1.1,0,1);
  const actuators=sides.map(()=>link(base,'rampCylinder',.048,steel));
  return {label:'Lepas ikatan, buka ramp dan pindahkan forklift',loadLabel:'Forklift kompak',pivots:ramps.map(obj=>({obj,axis:'z',sign:1})),move(t,l){
    machine.root.visible=l>.5;
    const v=1-Math.abs(2*t-1);
    ties.visible=l>.5&&v<.06;
    const opening=step(v,.07,.29);
    ramps.forEach((m,i)=>{
      m.rotation.z=-1.47+opening*(1.47+slope);
      const z=sides[i]*1.15;
      actuators[i]([-d+.5,-.29,z],[-d-.04-.79*Math.cos(m.rotation.z),-.013-.79*Math.sin(m.rotation.z),z]);
    });
    const travel=(d+5.7)*step(v,.3,.97), x=-.72-travel;
    let pitch=0, front, rear;
    for(let i=0;i<4;i++){
      const dx=.85*Math.cos(pitch);
      front=surface(x+dx);
      rear=surface(x-dx);
      pitch=Math.atan2(front-rear,2*dx);
    }
    machine.root.position.set(x,(front+rear)/2,0);
    machine.root.rotation.z=pitch;
    machine.set('forkLift',.26+.39*step(v,.24,.34));
    tires.forEach((spin,i)=>spin(travel/(i<2?.355:.29)));
  }};
}
