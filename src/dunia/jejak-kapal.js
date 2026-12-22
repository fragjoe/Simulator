// 👤 §181 Gerak badan samar untuk kapal besar. 📐 Ukuran dari info aset, sumbu haluan +X.
// ❓ asumsi visual: amplitudo, waktu redaman, lebar jejak dan bentuk garis air.
// Satu peta untuk seluruh armada. Merah = buih, hijau = gelombang, biru = pusaran.
import { createSpray } from './percikan-kapal.js';
import { createHullFoam } from './buih-lambung.js';
import { CanvasTexture, LinearFilter } from 'three';

export const wakeBounds = { x:-320, z:-20, width:640, depth:1280 };
const { sin,cos,abs,min,max,hypot,exp } = Math;
const clamp = n => min(1,max(0,n));
const keys=['SHIP_main','SHIP_load','PB_1','HT_1','HT_2','A_tug'];
export function createWakes(weather,elapsed,wavePower,tide,waves) {
  const spray=createSpray(keys.length,waves);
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
    const scale=min(1,0.5+B/50);
    while(trail.length && t-trail[0].t>life)trail.shift();
    if(moving>0.025 && (!trail.length || t-trail.at(-1).t>=0.32)){
      trail.push({...p,direction,thrust,moving});
    }
    // Jejak tetap di koordinat dunia, termasuk saat kapal berhenti atau berbalik.
    const layers=[1,0.5,0.25];
    for(const h of trail){
      const age=t-h.t, fade=(1-age/life)**1.65;
      // ❓ Pusaran menyebar di belakang buritan. Tongkang hanya memindahkan air.
      if(!barge && h.thrust>0.02){
        const tail=point(h,-h.direction*(L*0.49+age*0.86),0);
        const r=(radius*0.24+age*0.38+0.58)*(1+0.19*sin(h.t*2.3));
        ctx.globalAlpha=fade*h.thrust*min(0.45,1.86/r);
        ctx.fillStyle='#ac08ff';
        ctx.beginPath();
        ctx.ellipse(tail.x+h.s*r*0.23*sin(h.t),tail.z-h.c*r*0.23*sin(h.t),
          r*1.45,r,Math.atan2(h.s,h.c),0,Math.PI*2);
        ctx.fill();
      }
      // ❓ Tiga puncak mengikuti arah saat kapal lewat, melebar dan meluruh sesuai umur.
      // Biru khusus baling-baling, hijau untuk ketinggian puncak, merah untuk buih.
      for(const side of [-1,1]){
        const drift=0.32*sin(h.t*1.45+side);
        for(let j=0;j<layers.length;j++){
          const energy=fade*h.moving*scale*layers[j];
          if(energy<0.012)continue;
          const spacing=j*(4.65+age*0.115)*scale;
          const reach=radius*0.74+age*(L<40?1.06:1.42)+drift+spacing;
          const along=-h.direction*(L*0.455+age*0.41+j*1.2*scale);
          const start=point(h,along,side*reach);
          const end=point(h,along-h.direction*4.3,side*(reach+1.25));
          line([start,end],(2.15+age*0.068)*scale,'#ccff00',energy*0.67);
          if(j>0 && age<1.8*j)continue;
          const w=side*(radius+age*(L<40?1.14:1.65)+drift-spacing);
          const u=h.direction*(L*0.32-age*0.65-j*3*scale);
          const bow=point(h,u,w), fin=point(h,u-h.direction*4.8,w+side*1.65);
          line([bow,fin],(1.9+age*0.065)*scale,'#bcff00',energy*0.51);
          // 📐 Pantulan pendek pada dinding dermaga utama dan peron.
          if(j===0 && bow.z<0 && abs(bow.x)<205){
            line([{x:bow.x,z:-bow.z},{x:fin.x,z:-fin.z}],2,'#62ce00',energy*0.36);
          }else if(j===0 && bow.x>210 && bow.z>0 && bow.z<290){
            line([{x:420-bow.x,z:bow.z},{x:420-fin.x,z:fin.z}],2,'#62ce00',energy*0.36);
          }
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
    for(const v of fleet){
      v.previous=null;
      v.trail.length=0;
      v.speed=v.forward=v.spin=v.turn=v.drift=0;
    }
    spray.mesh.visible=false;
    spray.mesh.count=0;
    if(!on){
      rock(0,0);
      ctx.resetTransform();
      ctx.clearRect(0,0,canvas.width,canvas.height);
      map.needsUpdate=true;
    }
  }
  function sync(camera){
    hull.sync(fleet,enabled);
    if(enabled)spray.update(fleet,elapsed.value,tide.value,wavePower.value,camera?.position);
  }
  return {map,bind,rock,update,enable,sync,spray:spray.mesh,
    dots:hull.dots,contact:hull.contact,bowLift:hull.bowLift,
    dispose(){spray.dispose();hull.dispose();}};
}
