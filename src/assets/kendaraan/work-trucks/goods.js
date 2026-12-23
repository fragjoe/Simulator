// ❓ Ukuran muatan demonstrasi, ditata di atas dek FT. Kontainer memakai aset C.
import * as THREE from 'three';
import container from '../../muatan/container/index.js';
import { lathe,ibeam } from '../../../core/helpers.js';
import { group,part,box,bar,drum,batch,step,sides,link } from './parts.js';

function iso({base,id,d,mat}){
  const small=id==='iso20';
  const c=container.create({size:small?"20' standar":"40' standar",color:small?'Merah':'Hijau',ownerCode:'PRTU',logoText:'PORTSIM'});
  // 📐 C mempunyai pintu di +X, sedangkan belakang truk di -X.
  // ❓ Celah belakang 29 mm agar rata seperti permintaan Joe, posisi 20 kaki belum diukur.
  const length=small?6.058:12.192, cx=-d+.029+length/2;
  const seat=group(base,'containerSeat',cx,.03);
  seat.rotation.y=Math.PI;
  seat.add(c.root);
  const locks=[], retractable=[];
  for(const s of sides){
    const x=cx+s*(length/2-.089);
    box(base,'containerBolster',x,-.105,0,.224,.19,2.47,mat.blue,.014);
    for(const side of sides){
      const z=side*(2.438/2-.081);
      const lock=group(base,'cornerLock',x,.03,z);
      box(lock,'lockBase',0,-.023,0,.21,.046,.18,mat.dark);
      box(lock,'lockHead',0,.022,0,.094,.044,.05,mat.gold,.01);
      box(lock,'lockLever',0,-.064,side*.098,.15,.028,.029,mat.gold);
      locks.push(lock);
    }
    // 📐 CIMC 40 kaki menggunakan empat pengunci tambahan yang dapat ditarik.
    if(!small){
      box(base,'middleBolster',s*.127,-.12,0,.21,.18,2.47,mat.blue);
      for(const side of sides)retractable.push(box(base,'retractableLock',s*.127,-.06,side*1.138,.12,.082,.09,mat.gold));
    }
  }
  return {label:'Periksa pintu, lepas pengunci dan angkat peti',loadLabel:'Kontainer di dek',
    controls:[['doorAngle','Bukaan pintu (°)',0,120,110],['liftHeight','Angkat kontainer (m)',0,2.5,1.8]],
    outlet:c.sockets.spreader, pivots:locks.map(obj=>({obj,axis:'y',sign:1})),move(t,l,o){
      c.root.visible=l>.5;
      c.set('lockBars',90*(step(t,0,.045)-step(t,.3,.345)));
      c.set('rightDoor',o.doorAngle*(step(t,.045,.14)-step(t,.22,.30)));
      c.set('leftDoor',o.doorAngle*(step(t,.085,.17)-step(t,.19,.26)));
      const unlock=step(t,.35,.43)-step(t,.89,.98);
      c.root.position.y=o.liftHeight*(step(t,.44,.61)-step(t,.72,.88));
      locks.forEach(m=>m.rotation.y=1.57*unlock);
      retractable.forEach(m=>m.position.y=-.06+(o.liftHeight>.12?.095:0)*(step(t,.61,.65)-step(t,.68,.72)));
    }};
}

function van({base,id,d,mat,h:deckHeight}){
  const {blue,dark,white,gold,wood,canvas}=mat;
  const wing=id==='wing', curtain=id==='curtain', h=2.48;
  const frame=group(base,'boxFrame');
  const movers=[],doors=[],cargo=[];
  box(frame,'frontPanel',d-.06,h/2,0,.095,h,2.4,white);
  box(frame,'roof',0,h,0,2*d,.087,wing?.18:2.43,dark);
  const pivots=[];
  for(const s of sides){
    for(const x of [-d+.055,d-.055])box(frame,'cornerPost',x,h/2,s*1.16,.107,h,.092,dark);
    const door=group(base,'rearDoorHinge',-d,0,s*1.18);
    doors.push(door);
    box(door,'rearDoor',0,h/2,-s*.586,.071,h,1.17,white);
    for(const z of [.21,.87])bar(door,'lockRod',[-.065,.07,-s*z],[-.065,h-.07,-s*z],.021,dark);
    pivots.push({obj:door,axis:'y',sign:s});
    if(curtain){
      const panels=[];
      const count=48, gap=(2*d-.21)/count;
      for(let i=0;i<count;i++){
        const p=group(base,'curtainPleat',0,h/2,s*1.18);
        box(p,'panel',0,0,0,gap+.009,h-.06,.026,canvas);
        if(i%3===0)box(p,'buckle',0,-h/2+.17,s*.023,.047,.24,.026,gold);
        panels.push(p);
      }
      movers.push((v,side)=>panels.forEach((p,i)=>{
        const angle=v*1.46*(side===0||side===s?1:0);
        p.position.x=d-.11-(i+.5)*gap*Math.cos(angle);
        p.rotation.y=s*(i%2?angle:-angle);
        p.position.z=s*(1.18+.5*gap*Math.sin(angle));
      }));
    }else{
      const panel=group(base,'wingHinge',0,h,0);
      if(wing)box(panel,'roofWing',0,0,s*.62,2*d-.21,.077,1.15,white);
      const skirt=wing?.59:0, wall=h-skirt;
      box(panel,'cladding',0,-wall/2,s*1.17,2*d-.21,wall-.05,.064,white);
      box(panel,'colorBand',0,-wall+.21,s*1.207,2*d-.22,.22,.017,blue);
      for(let x=-d+.25;x<d-.14;x+=wing?.19:.56)box(panel,'sideRib',x,-wall/2,s*1.204,.037,wall-.12,.017,white);
      batch(panel);
      if(wing){
        const gate=group(base,'lowerWingGate',0,.02,s*1.19);
        box(gate,'foldingBoard',0,.275,0,2*d-.24,.55,.065,blue,.012);
        for(let x=-d+.3;x<d-.12;x+=.71)box(gate,'gateRib',x,.28,s*.045,.046,.51,.044,dark);
        batch(gate);
        const rams=[-d+.08,d-.08].map(x=>({x,rod:link(base,'wingRam',.026,mat.steel),barrel:link(base,'wingCylinder',.045,blue)}));
        pivots.push({obj:panel,axis:'x',sign:-s},{obj:gate,axis:'x',sign:s});
        movers.push((v,side)=>{
          const f=side===0||side===s?v:0, a=1.49*step(f,.15,1);
          panel.rotation.x=-s*a;
          gate.rotation.x=s*2.86*step(f,0,.27);
          for(const {x,rod,barrel} of rams){
            const from=[x,h-.76,s*.16],to=[x,h+.82*Math.sin(a),s*.82*Math.cos(a)];
            rod(from,to);barrel(from,from.map((n,i)=>n+.55*(to[i]-n)));
          }
        });
      }
    }
  }
  batch(frame);
  const count=Math.floor((2*d-.6)/1.23);
  for(let i=0;i<count;i++)for(const side of sides){
    const pallet=group(base,'palletRow',(i-(count-1)/2)*1.23,0,side*.535);
    cargo.push(pallet);
    box(pallet,'woodPallet',0,.075,0,1.15,.15,.96,wood);
    for(let j=0;j<4;j++)for(const s of sides)box(pallet,'carton',s*.28,.35+j*.41,0,.55,.398,.94,wood,.013);
    for(const x of [-.35,.35])box(pallet,'packingBand',x,.97,0,.041,1.65,.954,blue);
    batch(pallet);
  }
  const lift=id==='boxLift'?group(base,'liftCarriage',-d-.135,0):null;
  let platform;
  if(lift){
    platform=group(lift,'liftHinge');
    pivots.push({obj:platform,axis:'z',sign:-1});
    box(platform,'tailLift',-.78,0,0,1.56,.1,2.21,dark);
    for(const s of sides){
      box(platform,'liftEdge',-.78,.056,s*1.05,1.56,.025,.075,gold);
      box(base,'liftTrack',-d-.082,-.58,s*1.12,.106,1.27,.11,blue);
      box(lift,'liftSlide',0,0,s*1.12,.14,.14,.13,dark);
    }
  }
  return {label:wing?'Buka sayap dan pintu':curtain?'Geser tirai dan buka pintu':'Pintu dan platform angkat',pivots,controls:lift?[]:[['workingSide','Sisi buka (−1 kiri, 0 keduanya, 1 kanan)',-1,1,0]],move(t,l,options){
    const open=step(t,.18,.28)-step(t,.72,.82);
    doors.forEach((p,i)=>p.rotation.y=sides[i]*1.55*open);
    movers.forEach(fn=>fn(step(t,.02,.33)-step(t,.68,.98),Math.round(options.workingSide)));
    cargo.forEach((p,i)=>p.visible=i<Math.round(l*cargo.length));
    if(lift){
      platform.rotation.z=-1.57*(1-step(t,0,.175)+step(t,.825,1));
      lift.position.y=-(deckHeight-.075)*(step(t,.37,.49)-step(t,.51,.63));
      const travel=step(t,.28,.37)-step(t,.63,.72);
      for(const pallet of cargo.slice(0,2)){
        const start=-(count-1)*.615;
        pallet.position.x=start+(-d-.915-start)*travel;
        pallet.position.y=lift.position.y+.05*travel;
      }
    }
  }};
}

// 👤 §213 Jenis baja mengikuti daftar Mitra Baja Trans. ❓ Ukuran ikatan dan profil visual.
function rolledStock(id,unit,length,mat){
  const {steel,dark}=mat;
  if(id==='wireMesh'){
    for(let i=0;i<4;i++){
      const u=unit(0,.156+i*.036,0);
      for(let x=-2.95;x<=2.96;x+=.2)box(u,'crossWire',x,0,0,.016,.016,2.04,steel);
      for(let z=-1;z<=1.01;z+=.2)box(u,'longWire',0,.016,z,6,.016,.016,dark);
      batch(u);
    }
  }else if(id==='wireRod'){
    for(const x of [-4,0,4]){
      const u=unit(x,.774,0);
      for(let i=-5;i<=5;i++)part(u,'wireBundle',lathe([[.34,-.067],[.63,-.067],[.63,.067],[.34,.067],[.34,-.067]],i%2?steel:dark),0,0,.14*i).rotation.x=Math.PI/2;
      batch(u);
    }
  }else if(id==='sheetPile'){
    for(let j=0;j<4;j++){
      const u=unit(0,.16+.16*j,0);
      for(const z of [-.51,.51]){
        box(u,'sheetWeb',0,0,z,length,.025,.5,dark);
        for(const s of sides){
          box(u,'sheetSide',0,.125,z+s*.325,length,.028,.292,steel).rotation.x=-s*1.03;
          box(u,'interlock',0,.25,z+s*.45,length,.026,.104,dark);
        }
      }
      batch(u);
    }
  }else{
    for(let j=0;j<3;j++){
      const u=unit(0,.154+.17*j,0);
      for(let i=-5;i<=5;i++){
        const z=i*.185;
        box(u,'bottomFlange',0,0,z,length,.016,.171,dark);
        box(u,'verticalWeb',0,.083,z-.078,length,.156,.015,steel);
        if(id!=='angle')box(u,'topFlange',0,.157,z,length,.016,.171,dark);
        if(id==='hollow')box(u,'outerWeb',0,.083,z+.078,length,.156,.015,steel);
      }
      batch(u);
    }
  }
}

export function buildGoods(ctx){
  const {id,base,d,mat}=ctx;
  if(id.startsWith('iso'))return iso(ctx);
  if(['wing','curtain','boxLift'].includes(id))return van(ctx);
  const {steel,dark,wood,red,gold,blue}=mat;
  const posts=[],units=[],ties=[];
  const length=d<5?6:2*d-.18;
  const coil=id==='coil'||id==='wireRod', pipe=id==='pipe', beams=id==='longBeam';
  const height=({wireMesh:.29,wireRod:1.41,sheetPile:.91,plate:.62,coil:1.565,pipe:1.20,longBeam:1.0})[id]??.67;
  const fittings=group(base,'cargoSupports');
  const anchors=coil?[-4,0,4]:[-.39*length,0,.39*length];
  for(const x of anchors){
    if(coil){
      for(const s of sides)box(fittings,'coilCradle',x+s*.49,.17,0,.36,.26,1.78,blue,.022).rotation.z=.49*s;
    }else box(fittings,'dunnage',x,.072,0,.18,.144,2.16,wood);
    for(const s of sides){
      const p=group(base,'stakeSocket',x,0,1.155*s);
      if(!coil){
        box(p,'stake',0,.713,0,.118,1.54,.083,blue,.015);
        box(p,'stakeCap',0,1.452,0,.125,.087,.091,gold);
        posts.push(p);
      }
      box(fittings,'pocket',x,-.028,1.17*s,.19,.25,.15,dark);
    }
    const tie=group(base,'loadBinder',x);
    for(const s of sides)box(tie,'webbing',0,height/2,s*1.096,.071,height,.02,gold);
    box(tie,'strap',0,height,0,.071,.022,2.21,gold);
    ties.push(tie);
  }
  batch(fittings);
  function unit(x,y,z){
    const u=group(base,'cargoUnit',x,y,z);
    units.push(u);
    return u;
  }
  if(!['stake','pipe','coil','longBeam','plate'].includes(id))rolledStock(id,unit,length,mat);
  else if(coil)for(const x of anchors){
    const u=unit(x,.877,0);
    part(u,'rolledSteel',lathe([[.27,-.75],[.68,-.75],[.68,.75],[.27,.75],[.27,-.75]],steel),0,0,0).rotation.x=Math.PI/2;
    for(const s of sides)part(u,'steelBand',lathe([[.683,-.024],[.683,.024]],dark),0,0,s*.54).rotation.x=Math.PI/2;
  }
  else if(pipe)for(let j=0;j<3;j++)for(let i=0;i<5-j;i++){
    part(unit(0,.337+j*.334,(i-2+j/2)*.39),'steelPipe',lathe([[.164,-length/2],[.193,-length/2],[.193,length/2],[.164,length/2],[.164,-length/2]],steel),0,0,0).rotation.z=Math.PI/2;
  }
  else if(beams)for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
    part(unit(0,.358+j*.428,i*.428),'rolledBeam',ibeam(.399,.428,length,red,{axis:'x'}),0,0,0);
  }
  else if(id==='plate')for(let i=0;i<8;i++)box(unit(0,.173+i*.059,0),'plate',0,0,0,length,.058,2.14,i%2?steel:dark,.01);
  else for(let j=0;j<2;j++)for(let i=-3;i<=3;i++){
    const u=unit(0,.275+j*.259,i*.286);
    for(let k=0;k<7;k++){
      const a=k*Math.PI/3,r=k===6?0:.084;
      drum(u,'rebar',0,r*Math.sin(a),r*Math.cos(a),.041,length,dark).rotation.z=Math.PI/2;
    }
    for(const x of [-2,2])part(u,'bundleBand',new THREE.Mesh(new THREE.CylinderGeometry(.127,.127,.055,36),steel),x,0,0).rotation.z=Math.PI/2;
    batch(u);
  }
  const rest=units.map(u=>u.position.y);
  base.updateWorldMatrix(true,true);
  const contact=units.map(u=>new THREE.Box3().setFromObject(u,true).max.y-ctx.h);
  const slings=group(base,'liftingSling');
  const span=coil?.01:length*.29;
  for(const side of sides)for(const sign of sides){
    if(coil){
      if(sign<0)continue;
      bar(slings,'coilChain',[0,0,side*.82],[0,.78,side*.82],.02,dark);
      bar(slings,'liftingCable',[0,.78,side*.82],[0,1.6,0],.018,dark);
    }else bar(slings,'liftingCable',[sign*span,0,side*.10],[0,1.6,0],.014,dark);
  }
  if(coil)bar(slings,'coilMandrel',[0,0,-.85],[0,0,.85],.057,gold);
  drum(slings,'liftingBlock',0,1.65,0,.10,.18,gold);
  batch(slings);
  return {label:'Buka ikatan, angkat dan kembalikan muatan',controls:[['liftHeight','Tinggi angkat (m)',.6,2.8,1.85]],move(t,l,options){
    const open=step(t,0,.18)-step(t,.83,1);
    const n=Math.round(l*units.length);
    posts.forEach(p=>{p.position.y=1.8*open;p.visible=open<.99;});
    ties.forEach((p,i)=>{
      p.visible=n>0&&open<.98&&(!coil||i<n);
      p.scale.y=Math.max(.001,(contact[n-1]??height)/height*(1-open));
    });
    const lift=options.liftHeight*(step(t,.23,.45)-step(t,.56,.8));
    units.forEach((p,i)=>{
      p.visible=i<n;
      p.position.y=rest[i]+(i===n-1?lift:0);
    });
    slings.visible=n>0&&t>.19&&t<.82;
    slings.scale.setScalar(slings.visible?1:.001);
    if(n){
      const u=units[n-1];
      slings.position.set(u.position.x,coil?u.position.y:contact[n-1]+lift,u.position.z);
    }
  }};
}
