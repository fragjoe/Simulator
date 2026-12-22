// 👤 §181 Gerak badan samar untuk kapal besar. 📐 Ukuran dari info aset, sumbu haluan +X.
// ❓ asumsi visual: amplitudo, waktu redaman, lebar jejak dan bentuk garis air.
// Satu peta untuk seluruh armada. Merah = buih, hijau = gelombang, biru = pusaran.
import { createHullFoam } from './buih-lambung.js';
import { CanvasTexture, LinearFilter } from 'three';

export const wakeBounds = { x:-320, z:-20, width:640, depth:1280 };
const { sin,cos,abs,min,max,hypot,exp } = Math;
const clamp = n => min(1,max(0,n));
const keys=['SHIP_main','SHIP_load','PB_1','HT_1','HT_2','A_tug'];
export function createWakes(weather,elapsed,wavePower,tide) {
  const hull=createHullFoam(keys.length,weather,elapsed,wavePower,tide);
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=1024;
  const ctx=canvas.getContext('2d',{alpha:false});
  const map=new CanvasTexture(canvas);
  map.flipY=false;
  map.generateMipmaps=false;
  map.minFilter=LinearFilter;
  const fleet=[];
  let last=-1, enabled=true;
  function bind(assets) {
    for(const key of keys){
      const asset=assets[key], root=asset.root;
      const {length:L,width:B}=asset.info;
      root.rotation.order='YXZ';
      fleet.push({asset,root,L,B,barge:!!asset.joints.tarpCover,base:root.position.y,
        phase:fleet.length*1.83,trail:[],previous:null,speed:0,forward:0,spin:0,turn:0,drift:0});
    }
    hull.bind(fleet);
  }
  function rock(time,power) {
    for(const v of fleet){
      const {root,L,base,phase,asset}=v;
      if(!root.visible)continue;
      const {x,z}=root.position;
      const small=L<40;
      const load=asset.get('cargoLevel')??0.5;
      const wave=time*(small?1.12:0.54)+phase;
      const swell=sin(wave+x*0.016-z*0.023)*0.68+sin(wave*1.37+z*0.036)*0.32;
      const scale=(enabled?power:0)/0.38*(0.52+0.48*clamp((z-280)/115));
      const free=0.42+0.58*clamp(v.speed/1.2);
      const amount=scale*free*(small?1:1-0.48*load);
      const height=amount*(small?(L<20?0.18:0.125):v.barge?0.09:0.054);
      root.position.y=base+height*swell;
      root.rotation.x=height*(small?0.15:0.058)*sin(wave*0.93+1.2);
      root.rotation.z=height*1.4/L*sin(wave*1.09-0.6);
    }
  }
  function line(points,width,color,alpha){
    if(points.length<2||alpha<=0)return;
    ctx.globalAlpha=clamp(alpha);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.beginPath();
    ctx.moveTo(points[0].x,points[0].z);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].z);
    ctx.stroke();
  }
  function point(p,u,w){
    return {x:p.x+p.c*u-p.s*w,z:p.z+p.s*u+p.c*w};
  }
  function paint(v,time){
    const {root,L,B,trail,barge}=v;
    const t=time, old=v.previous;
    const a=-root.rotation.y;
    const p={x:root.position.x,z:root.position.z,c:cos(a),s:sin(a),t};
    const dt=old?t-old.t:0;
    const dx=old?p.x-old.x:0,dz=old?p.z-old.z:0;
    if(!root.visible || !old || dt<=0 || hypot(dx,dz)>max(5,dt*24)){
      trail.length=0;
      v.speed=v.forward=v.spin=v.turn=v.drift=0;
    }else{
      const blend=1-exp(-dt*3);
      v.turn+=((p.s*old.c-p.c*old.s)/dt-v.turn)*blend;
      v.drift+=((-dx*p.s+dz*p.c)/dt-v.drift)*blend;
      v.spin+=(hypot(p.c-old.c,p.s-old.s)*L*0.5/dt-v.spin)*blend;
      v.speed+=(hypot(dx,dz)/dt-v.speed)*blend;
      v.forward+=((dx*p.c+dz*p.s)/dt-v.forward)*blend;
    }
    v.previous=root.visible?p:null;
    if(!root.visible)return;
    const direction=v.forward<0?-1:1;
    const thrust=clamp(abs(v.forward)/(L<40?4:3));
    const moving=clamp((v.speed+v.spin*0.6)/3);
    const radius=B/2;
    const life=L<40?16:32;
    while(trail.length && t-trail[0].t>life)trail.shift();
    if(moving>0.025 && (!trail.length || t-trail.at(-1).t>=0.42)){
      trail.push({...p,direction,thrust,moving});
    }
    // Jejak tetap di koordinat dunia, termasuk saat kapal berhenti atau berbalik.
    for(const h of trail){
      const age=t-h.t, fade=(1-age/life)**2;
      const tail=point(h,-h.direction*(L*0.45+age*0.68),0);
      const r=(radius*0.38+age*0.43+1)*(1+0.14*sin(h.t*2.3));
      if(!barge){
        ctx.globalAlpha=fade*h.thrust*(L<40?0.36:0.16);
        ctx.fillStyle='#70a8ff';
        ctx.beginPath();ctx.ellipse(tail.x+h.s*r*0.24*sin(h.t),tail.z-h.c*r*0.24*sin(h.t),r*1.6,r,Math.atan2(h.s,h.c),0,Math.PI*2);ctx.fill();
      }
      for(const side of [-1,1]){
        const stern=point(h,-h.direction*(L*0.43+age*0.36),side*(radius*0.72+age*1.24+0.58*sin(h.t)));
        const fin=point(h,-h.direction*(L*0.43+age*0.36+4),side*(radius*0.72+age*1.24+1));
        line([stern,fin],1.9+age*0.09,'#88ffca',fade*h.thrust*0.69);
        const w=side*(radius+age*(L<40?1.12:1.65));
        const u=h.direction*(L*0.32-age*0.65);
        const start=point(h,u,w), end=point(h,u-h.direction*5,w+side*1.7);
        line([start,end],1.6+age*0.08,'#65ff94',fade*h.moving*0.65);
        // 📐 Pantulan pendek pada muka dermaga utama Z=0 dan peron X=210.
        if(start.z<0 && abs(start.x)<205){
          line([{x:start.x,z:-start.z},{x:end.x,z:-end.z}],2,'#42ce73',fade*h.moving*0.36);
        }else if(start.x>210 && start.z>0 && start.z<290){
          line([{x:420-start.x,z:start.z},{x:420-end.x,z:end.z}],2,'#42ce73',fade*h.moving*0.36);
        }
      }
    }
  }
  function update(time,level){
    if(!enabled || (time>=last && time-last<(level===0?0.14:0.08)))return;
    last=time;
    const {x,z,width,depth}=wakeBounds;
    const sx=canvas.width/width, sz=canvas.height/depth;
    ctx.setTransform(sx,0,0,sz,-x*sx,-z*sz);
    ctx.globalAlpha=1;
    ctx.fillStyle='black';
    ctx.fillRect(x,z,width,depth);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    for(const v of fleet)paint(v,time);
    // Kosongkan batas agar tekstur tidak memanjang melewati jangkauan peta.
    ctx.resetTransform();
    ctx.clearRect(0,canvas.height-2,canvas.width,2);
    ctx.clearRect(0,0,canvas.width,2);
    ctx.clearRect(0,0,2,canvas.height);
    ctx.clearRect(canvas.width-2,0,2,canvas.height);
    map.needsUpdate=true;
  }
  function enable(on){
    enabled=on;
    last=-1;
    for(const v of fleet)v.previous=null;
    if(!on){
      rock(0,0);
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      map.needsUpdate=true;
    }
  }
  return {map,bind,rock,update,enable,dots:hull.dots,contact:hull.contact,sync:()=>hull.sync(fleet,enabled),dispose:hull.dispose};
}
