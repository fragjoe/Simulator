// ❓ Bentuk dan fase kerja ilustratif berdasarkan §209–211.
import * as THREE from 'three';
import { lathe, cyl, tube } from '../../../core/helpers.js';
import { group,part,box,bar,drum,batch,step,sides,link } from './parts.js';

function tank({base,d,mat,id}) {
  const {white,dark,steel,blue,gold,red}=mat;
  const silo=id==='siloTank', n=silo?4:3, pitch=(2*d-1.5)/n;
  const tank=group(base,'tankAssembly');
  const lids=[];
  if(silo){
    const r=1.055, end=d-0.68;
    const profile=[[0,-end-.32],[.53,-end-.28],[.91,-end-.18],[r,-end],[r,end],[.91,end+.18],[.53,end+.28],[0,end+.32]];
    const shell=lathe(profile,white);
    // Kedua kutub lathe memiliki simpul rangkap di sumbu. Normalnya sejajar sumbu tangki.
    const normals=shell.geometry.attributes.normal;
    for(let i=0;i<normals.count;i+=profile.length){
      normals.setXYZ(i,0,-1,0);
      normals.setXYZ(i+profile.length-1,0,1,0);
    }
    part(tank,'siloShell',shell,0,1.51,0).rotation.z=-Math.PI/2;
    for(let i=0;i<=n;i++)drum(tank,'tankBand',pitch*(i-n/2),1.51,0,1.073,.069,steel).rotation.z=Math.PI/2;
  }else{
    box(tank,'feedBin',0,1.63,0,d*2-.45,1.56,2.02,white,.085);
  }
  for(let i=0;i<n;i++){
    const x=pitch*(i-(n-1)/2);
    part(tank,'cone',cyl(.99,.16,1.02,white),x,.73,0);
    drum(tank,'valve',x,.19,0,.175,.17,red);
    bar(tank,'branch',[x,.14,0],[x,.14,1.04],.077,steel);
    drum(tank,'hatchRim',x,silo?2.55:2.425,0,.325,.115,dark);
    const lid=group(base,'hatchHinge',x,silo?2.614:2.49,-.32);
    drum(lid,'hatch',0,0,.32,.327,.055,blue);
    box(lid,'handle',0,.06,.51,.24,.084,.04,gold);
    lids.push(lid);
  }
  for(const s of sides){
    bar(tank,'manifold',[-d+.25,.14,s*1.04],[d-.28,.14,s*1.04],.084,steel);
    for(let i=0;i<=n;i++){
      const x=pitch*(i-n/2);
      box(tank,'saddle',x,.48,.79*s,.14,.96,.17,blue);
    }
    box(tank,'tankStripe',0,1.54,s*(silo?1.058:1.012),2*d-1.4,.145,.016,blue);
    bar(tank,'ladderRail',[-d+.17,.08,.31*s],[-d+.17,2.82,.31*s],.028,steel);
    bar(tank,'ladderBracket',[-d+.17,2.1,.31*s],[-d+.93,2.1,.31*s],.024,steel);
  }
  for(let j=0;j<10;j++)bar(tank,'rung',[-d+.17,.25+j*.265,-.3],[-d+.17,.25+j*.265,.3],.019,steel);
  const rail=group(base,'guardHinge',0,silo?2.57:2.44,.71);
  box(tank,'walkway',0,rail.position.y-.04,.58,2*d-.4,.078,.39,steel);
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*(2*d-.6);
    bar(rail,'guardPost',[x,0,0],[x,.86,0],.019,gold);
    box(tank,'walkSupport',x,rail.position.y-.2,.49,.08,.36,.08,dark);
  }
  for(const y of [.44,.86])bar(rail,'guardBar',[-d+.3,y,0],[d-.3,y,0],.02,gold);
  batch(rail);batch(tank);
  const pivots=[rail,...lids].map(obj=>({obj,axis:'x',sign:1}));
  const access=t=>{
    const open=step(t,0,.09)-step(t,.27,.35);
    rail.rotation.x=-(1-open)*1.32;
    lids.forEach(l=>l.rotation.x=-1.8*(step(t,.1,.17)-step(t,.2,.26)));
  };
  if(silo){
    const pump=group(base,'compressor',d-.59,.36,1.03);
    box(pump,'pumpCase',0,0,0,.79,.45,.36,blue,.05);
    for(let i=-3;i<=3;i++)box(pump,'vent',i*.082,.03,.183,.035,.22,.015,dark);
    const hose=group(base,'hoseSwivel',-d+.25,.14,1.04);
    const curve=new THREE.CatmullRomCurve3([[0,0,0],[.48,.3,.13],[2,.08,.19],[3,.06,.16],[4,.28,.08]].map(v=>new THREE.Vector3(...v)));
    part(hose,'deliveryHose',tube(curve,.07,dark),0,0,0);
    const outlet=drum(hose,'coupling',4,.28,.08,.103,.17,gold);
    outlet.rotation.z=Math.PI/2;
    const valve=box(hose,'valveHandle',.17,.21,.06,.34,.047,.05,red);
    const level=box(pump,'level',0,-.151,.19,.61,.045,.022,gold);
    const gauge=group(pump,'pressureGauge',.235,.014,.21);
    drum(gauge,'dial',0,0,0,.087,.04,white).rotation.x=Math.PI/2;
    const needle=group(gauge,'pressureNeedle',0,0,.024);
    box(needle,'indicator',0,.032,0,.012,.069,.01,red);
    for(const s of sides)bar(tank,'airPipe',[-d+.24,.39,s*1.12],[d-.39,.39,s*1.12],.035,blue);
    return {controls:[['hoseAngle','Bukaan selang (°)',35,100,83]],label:'Tutup atas, selang dan katup',outlet,pivots:[...pivots,{obj:hose,axis:'y',sign:-1}],move(t,l,o){
      access(t);
      needle.rotation.z=1.8-3.5*(step(t,.49,.57)-step(t,.79,.86));
      hose.rotation.y=-o.hoseAngle*Math.PI/180*(step(t,.35,.51)-step(t,.86,.99));
      valve.rotation.z=1.48*(step(t,.51,.56)-step(t,.8,.86));
      level.scale.x=Math.max(.001,l*(1-step(t,.56,.8)+step(t,.9,1)));
    }};
  }
  const boom=group(base,'augerSlew',-d+.15,2.51,-.69);
  bar(base,'feedRiser',[-d+.15,.14,-.69],[-d+.15,2.51,-.69],.125,blue);
  const arm=group(boom,'augerLift');
  bar(arm,'screwCasing',[0,0,0],[5.7,0,0],.142,blue);
  for(const x of [.15,2.8,5.6])drum(arm,'flange',x,0,0,.17,.092,steel).rotation.z=Math.PI/2;
  const outlet=group(arm,'feedOutlet',5.7);
  drum(outlet,'spout',0,-.22,0,.107,.46,dark);
  const rotor=box(arm,'augerDrive',-.04,0,0,.06,.33,.064,gold);
  const flow=drum(outlet,'feedFlow',0,-.83,0,.063,.78,mat.grain);
  return {controls:[['augerAngle','Elevasi ulir (°)',18,40,33]],label:'Buka dan putar lengan ulir',outlet,pivots:[...pivots,{obj:arm,axis:'z',sign:1},{obj:boom,axis:'y',sign:1}],move(t,l,o){
    access(t);
    arm.rotation.z=o.augerAngle*Math.PI/180*(step(t,.34,.45)-step(t,.89,1));
    boom.rotation.y=1.37*(step(t,.45,.56)-step(t,.78,.89));
    outlet.rotation.z=-arm.rotation.z;
    rotor.rotation.x=step(t,.56,.78)*Math.PI*24;
    flow.visible=t>.56&&t<.56+l*.22;
  }};
}

// ❓ Peragaan lintasan keluar menuju penerima di bawah dek. Jumlah partikel visual
// tidak menyatakan debit atau massa. Waktu jatuh mengikuti kuadrat waktu.
function discharge(ctx,lateral=false){
  const {base,d,h,mat,id}=ctx, scrap=id==='scrap';
  const flow=group(base,'dischargeStream');
  const bits=Array.from({length:scrap?12:32},(_,i)=>{
    const size=scrap?.17:.078;
    return box(flow,'fallingCargo',0,0,0,size*1.6,size,lateral?.105:size,scrap?(i%2?mat.steel:mat.dark):mat.grain);
  });
  return (phase,fill)=>{
    flow.visible=fill>.001&&phase>0&&phase<1;
    flow.scale.setScalar(flow.visible?1:.001);
    for(const [i,m] of bits.entries()){
      const q=(i*.618034+phase*6)%1;
      const along=((i*13)%bits.length+.5)/bits.length-.5;
      const distance=.16+.8*q, y=.19-(h-.06)*q*q;
      m.position.set(lateral?along*(2*d-.78):-d-distance,y,lateral?1.22+distance:along*1.95);
      m.visible=i<bits.length*fill;
      m.rotation.z=q*4+i;
    }
  };
}

// 📐 PATRIA XPRO untuk konsep bongkar samping. ❓ Sudut, dimensi dan aktuator ilustratif.
function sideTipper(ctx){
  const {base,d,mat}=ctx;
  const spill=discharge(ctx,true);
  const {gold,dark,blue,steel}=mat;
  const bed=group(base,'sideTipHinge',0,.085,1.18);
  const shell=group(bed,'sideDumpBox');
  const len=2*d-.25;
  box(shell,'floor',0,0,-1.18,len,.14,2.36,dark);
  box(shell,'fixedWall',0,.82,-2.32,len,1.64,.08,blue);
  for(const s of sides)box(shell,'endWall',s*(len/2-.04),.82,-1.18,.08,1.64,2.36,blue);
  const gate=group(bed,'sideDischargeGate',0,1.64,-.04);
  box(gate,'gate',0,-.79,0,len-.18,1.58,.078,blue);
  for(let x=-len/2+.2;x<len/2;x+=.72){
    box(gate,'rib',x,-.79,.05,.07,1.58,.062,steel);
    box(shell,'rib',x,.82,-2.37,.07,1.64,.062,steel);
  }
  box(gate,'marker',0,-1.45,.089,len-.22,.058,.012,gold);
  batch(shell);batch(gate);
  const load=group(bed,'sideLoad',0,.07,-1.18);
  box(load,'bulkLoad',0,.68,0,len-.2,1.36,2.18,mat.grain,.04);
  const rams=[-d+.3,d-.3].map(x=>({x,rod:link(base,'tipRod',.064,steel),barrel:link(base,'tipBarrel',.096,gold)}));
  const outlet=group(bed,'sideOutlet',0,.08,0);
  return {label:'Buka sisi dan jungkit melintang',outlet,
    pivots:[{obj:bed,axis:'x',sign:1},{obj:gate,axis:'x',sign:-1}],
    controls:[['tipLimit','Sudut maksimum (°)',25,47,40]],move(t,l,o){
      const angle=o.tipLimit*Math.PI/180*(step(t,.19,.45)-step(t,.6,.82));
      bed.rotation.x=angle;
      spill(step(t,.3,.59),l);
      gate.rotation.x=-(1.8+angle)*(step(t,.03,.18)-step(t,.83,.96));
      const remaining=1-step(t,.3,.59)+step(t,.92,1);
      load.scale.y=Math.max(.001,l*remaining);
      load.visible=l*remaining>.001;
      for(const {x,rod,barrel} of rams){
        const a=[x,.02,.62],b=[x,.085+2.09*Math.sin(angle),1.18-2.09*Math.cos(angle)];
        rod(a,b);barrel(a,a.map((n,i)=>n+.55*(b[i]-n)));
      }
    }};
}

export function buildBulk(ctx){
  if(ctx.id==='sideTipper')return sideTipper(ctx);
  const {base,id,d,mat}=ctx;
  if(id==='siloTank'||id==='feedAuger')return tank(ctx);
  const {gold,white,blue,dark,steel,canvas,red}=mat;
  const scrap=id==='scrap',tip=scrap||id==='endDump',walk=id==='walkingFloor';
  const h=scrap?2.1:walk?2.5:tip?1.72:1.93;
  const color=scrap?red:walk?white:tip?steel:blue;
  const len=2*d-.34;
  const body=group(base,'bodyHinge',-d+.08,.07);
  const skin=group(body,'sidePanels');
  box(skin,'floor',len/2,0,0,len,.133,2.39,dark);
  box(skin,'frontWall',len-.04,h/2,0,.08,h,2.38,color);
  for(const s of sides){
    box(skin,'wall',len/2,h/2,s*1.138,len,h,.085,color,.023);
    for(let x=.1;x<len;x+=walk?.45:.78)box(skin,'stiffener',x,h/2,s*1.193,.078,h,.051,color,.012);
    for(const y of [.15,h-.025])box(skin,'edge',len/2,y,s*1.19,len,.087,.09,dark);
    box(skin,'safetyLine',len/2,.28,s*1.226,len,.052,.008,gold);
  }
  batch(skin);
  const gate=group(body,'dischargeGate',0,h);
  box(gate,'gatePanel',0,-h/2,0,.086,h,2.26,color);
  for(const z of [-1,-.52,0,.52,1])box(gate,'gateRib',-.071,-h/2,z,.074,h,.072,dark);
  batch(gate);
  const load=group(body,'bedLoad',.07,.115);
  if(scrap){
    for(let i=0;i<80;i++){
      const m=box(load,'offcut',.48+i%10*.63,.26+Math.floor(i/20)*.41,(i%20<10?-.48:.48),.91,.35,.77,i%3?steel:dark);
      m.rotation.set(.25*Math.sin(i),.24*Math.cos(i),.3*Math.cos(3*i));
    }
    batch(load);
  }else box(load,'grain',len/2-.08,h*.395,0,len-.18,h*.79,2.16,mat.grain,.075);
  const cover=group(body,'tarp',0,h+.048);
  box(cover,'sheet',len/2,0,0,len,.061,2.41,canvas);
  const roll=drum(body,'roll',0,h+.11,0,.095,2.43,blue);
  roll.rotation.x=Math.PI/2;
  const slats=[];
  if(walk)for(let i=0;i<15;i++)slats.push(box(body,'movingSlat',len/2,.09,(i-7)*.145,len-.1,.05,.138,steel));
  const ropes=group(body,'coverRopes');
  if(id==='highSide')for(const s of sides)for(let j=0;j<8;j++){
    const x=.12+j*(len-.24)/8;
    bar(ropes,'tarpTie',[x,j%2?.29:h,s*1.23],[x+(len-.24)/8,j%2?h:.29,s*1.23],.013,dark);
  }
  batch(ropes);
  const rod=tip?link(base,'hydraulicLift',.082,steel):null;
  const sleeve=tip?link(base,'liftBarrel',.122,red):null;
  cover.visible=roll.visible=!scrap;
  const spill=tip||walk?discharge(ctx):null;
  const out=group(body,'outlet');
  const pivots=[{obj:gate,axis:'z',sign:-1},{obj:body,axis:'z',sign:1}];
  const controls=tip?[['tipLimit','Sudut maksimum (°)',25,46,41]]:walk?[['floorCycles','Jumlah langkah bilah',3,10,6]]:[['gateAngle','Sudut pintu (°)',35,100,92]];
  return {controls,label:tip?'Pintu dan jungkit bak':walk?'Pintu dan siklus bilah':'Gulung terpal dan buka pintu',outlet:out,pivots,move(t,l,o){
    const open=step(t,.12,.25)-step(t,.85,.96);
    ropes.visible=t<.03||t>.97;
    const tarp=step(t,.03,.12)-step(t,.88,.97);
    cover.scale.x=1-.99*tarp;
    cover.position.x=len*.99*tarp;
    roll.position.x=len*.99*tarp;
    gate.rotation.z=-open*(o.gateAngle??94)*Math.PI/180;
    const tilt=tip?o.tipLimit*Math.PI/180*(step(t,.25,.47)-step(t,.66,.85)):0;
    body.rotation.z=tilt;
    const start=[-d+.42,.035,0],end=[-d+.08+len*.58*Math.cos(tilt),.07+len*.58*Math.sin(tilt),0];
    rod?.(start,end);sleeve?.(start,start.map((v,i)=>v+(end[i]-v)*.42));
    spill?.(step(t,.34,.7),l);
    const progress=step(t,.34,.7)-step(t,.92,1);
    load.visible=l>.001&&(!tip&&!walk||progress<.999);
    load.scale.y=Math.max(.001,l*(tip?1-progress:1));
    load.scale.x=walk?1-progress:1;
    const cycle=step(t,.34,.70)*Math.round(o.floorCycles??6)%1;
    slats.forEach((m,i)=>{m.position.x=len/2-.32*(step(cycle,0,.37)-step(cycle,.37+i%3*.21,.58+i%3*.21));});
  }};
}
