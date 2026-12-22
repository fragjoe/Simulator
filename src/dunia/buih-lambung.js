// 👤 §182. Iris kulit lambung sekali dalam koordinat badan sebelum pemilihan detail.
// 📐 Pakai muka asli termasuk bulb, pelat miring tongkang dan buritan datar.
import { createRng } from '../core/rng.js';
import * as THREE from 'three';
import { Fn, If, float, materialColor, materialRoughness, mix, positionWorld, smoothstep, texture, uniform, vec2, vec4 } from 'three/tsl';

// ❓ asumsi: satu sisi simetris, jarak maksimum yang disimpan 5 m.
const W=256, H=48, ROWS=24, RANGE=5;
const shell=new Set(['hullAntifouling','bulbousBow','hullBootTop','hullTopsides','hullBottom',
  'hullSideShell','chinePlate','bottomShell','bowHeadlog','sternHeadlog']);

// ❓ Butiran dan rongga dengan tepi mulus. Ubin kecil dengan mipmap untuk sudut jauh.
function bubbleMap(){
  const n=256, pixels=new Uint8Array(n*n).fill(94),rng=createRng(4172);
  for(let i=0;i<4600;i++){
    const x=rng()*n,y=rng()*n,r=0.7+Math.pow(rng(),4)*6.5;
    const light=150+rng()*105;
    for(let j=Math.floor(y-r);j<=y+r;j++)for(let k=Math.floor(x-r);k<=x+r;k++){
      const d=((k-x)**2+(j-y)**2)/(r*r);
      if(d>1)continue;
      pixels[(j&(n-1))*n+(k&(n-1))]=r>2 && d<0.52?50+d*110:light;
    }
  }
  const map=new THREE.DataTexture(pixels,n,n,THREE.RedFormat);
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.needsUpdate=true;
  return map;
}

function bake(body,L,B,index,data,stride,wet) {
  const sx=(L+2*RANGE)/(W-1), sz=(B/2+RANGE)/(H-1);
  const layers=Array.from({length:ROWS},()=>[]);
  const matrices=new THREE.Matrix4(), inverse=new THREE.Matrix4();
  body.updateWorldMatrix(true,true);
  inverse.copy(body.matrixWorld).invert();
  const vertices=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  // ❓ Rentang sarat termasuk pasang, oleng, ombak dan muatan kosong/penuh.
  const depth=-body.position.y;
  const low=L>60?0:Math.max(0,depth-2.3);
  const step=((L>150?depth+3:L>60?depth+2:depth+2.3)-low)/(ROWS-1);
  body.traverse(mesh=>{
    if(!mesh.isMesh || mesh.isInstancedMesh)return;
    const g=mesh.geometry, pos=g.attributes.position;
    const parts=mesh.userData.mergedParts ?? [{name:mesh.name,startFace:0,endFace:(g.index?.count??pos.count)/3}];
    let found=false;
    for(const part of parts){
      if(!shell.has(part.name))continue;
      if(!found){
        matrices.multiplyMatrices(inverse,mesh.matrixWorld);
        wet(mesh);
        found=true;
      }
      for(let f=part.startFace*3;f<part.endFace*3;f+=3){
        for(let j=0;j<3;j++)vertices[j].fromBufferAttribute(pos,g.index?g.index.getX(f+j):f+j).applyMatrix4(matrices);
        const [a,b,c]=vertices;
        if(Math.max(a.z,b.z,c.z)<=0)continue;
        const minY=Math.min(a.y,b.y,c.y), maxY=Math.max(a.y,b.y,c.y);
        for(let row=Math.max(0,Math.ceil((minY-low)/step));row<ROWS && low+row*step<maxY;row++){
          const y=low+row*step;
          for(let j=0;j<3;j++){
            const p=vertices[j],q=vertices[(j+1)%3];
            if((p.y>y)===(q.y>y))continue;
            const t=(y-p.y)/(q.y-p.y);
            layers[row].push(p.x+(q.x-p.x)*t,Math.abs(p.z+(q.z-p.z)*t));
          }
        }
      }
    }
  });
  // Kapal kecil tidak memerlukan pita sebesar Panamax. Sisakan margin di luar buih.
  const band=Math.min(RANGE,2.2+B*0.12);
  const widths=new Float32Array(W*ROWS);
  const width=new Float32Array(W), dist=new Float32Array(W*H);
  for(let row=0;row<ROWS;row++){
    const lines=layers[row];
    width.fill(-1);
    dist.fill(RANGE*RANGE);
    // Jarak ke ruas terdekat. Batasi pekerjaan ke kotak kecil di sekitar tiap ruas.
    for(let i=0;i<lines.length;i+=4){
      let x=lines[i]+L/2+RANGE,z=lines[i+1],dx=lines[i+2]-lines[i],dz=lines[i+3]-z;
      const len2=dx*dx+dz*dz;
      if(len2<1e-12)continue;
      if(dx<0){x+=dx;z+=dz;dx=-dx;dz=-dz;}
      const x0=Math.max(0,Math.ceil((x-band)/sx)),x1=Math.min(W-1,Math.floor((x+dx+band)/sx));
      const z0=Math.max(0,Math.ceil((Math.min(z,z+dz)-band)/sz)),z1=Math.min(H-1,Math.floor((Math.max(z,z+dz)+band)/sz));
      for(let col=x0;col<=x1;col++){
        const u=col*sx-x;
        if(dx>0 && u>=0 && u<=dx)width[col]=Math.max(width[col],z+dz*u/dx);
        for(let j=z0;j<=z1;j++){
          const v=j*sz-z,t=Math.min(1,Math.max(0,(u*dx+v*dz)/len2));
          const k=j*W+col;
          dist[k]=Math.min(dist[k],(u-t*dx)**2+(v-t*dz)**2);
        }
      }
    }
    widths.set(width,row*W);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const signed=Math.sqrt(dist[j*W+i])*(j*sz<width[i]?-1:1);
      data[(row*H+j)*stride+index*W+i]=Math.round((signed/RANGE+1)*127.5);
    }
  }
  // Batas basah bisa jauh lebih pendek dari panjang kapal, terutama pada haluan tinggi.
  const ends = new Float32Array(2*ROWS);
  for(let row=0;row<ROWS;row++){
    const span=widths.subarray(row*W,(row+1)*W);
    const wet=w=>w>0;
    const toX=col=>col*sx-L/2-RANGE;
    ends[2*row]=toX(span.findIndex(wet));
    ends[2*row+1]=toX(span.findLastIndex(wet));
  }
  return {low,step,widths,ends};
}

export function createHullFoam(count,weather,elapsed,power,tide) {
  const stride=count*W;
  const dots=bubbleMap();
  const data=new Uint8Array(stride*H*ROWS);
  const atlas=new THREE.DataTexture(data,stride,H*ROWS,THREE.RedFormat);
  atlas.minFilter=atlas.magFilter=THREE.LinearFilter;
  const slots=Array.from({length:count},()=>({
    inverse:uniform(new THREE.Matrix4()),size:uniform(new THREE.Vector4()),
    travel:uniform(0),motion:uniform(new THREE.Vector4()),center:uniform(new THREE.Vector3(0,0,-1))
  }));
  const enabled=uniform(1);
  const materials=new Map();
  // ❓ Lapisan cat lembap dekat air. Jangan ubah material bersama milik Viewer.
  function wet(mesh) {
    const source=mesh.material;
    if(!source.isMeshStandardMaterial)return;
    if(!materials.has(source)){
      const mat=new THREE.MeshStandardNodeMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(mat,source);
      const stain=texture(weather,positionWorld.xz.mul(0.062)).r;
      const damp=smoothstep(0.02,power.mul(0.8).add(0.18),positionWorld.y.sub(tide).add(stain.sub(0.5).mul(0.25))).oneMinus().mul(enabled);
      mat.colorNode=materialColor.mul(damp.mul(0.24).oneMinus());
      mat.roughnessNode=materialRoughness.mul(damp.mul(0.44).oneMinus());
      materials.set(source,mat);
    }
    mesh.material=materials.get(source);
  }
  function bind(fleet){
    // Kedua HT dan kapal curah sekelas dapat memakai penampang yang sama.
    const profiles=new Map();
    fleet.forEach(({asset,root,L,B},i)=>{
      const body=root.children.find(o=>o.name.endsWith('Body'));
      const key=[asset.name,L,B,body.position.y].join('/');
      const reused=profiles.get(key);
      if(reused){
        for(let row=0;row<ROWS*H;row++){
          const from=row*stride+reused.index*W;
          data.copyWithin(row*stride+i*W,from,from+W);
        }
        body.traverse(mesh=>{
          if(mesh.isMesh && (shell.has(mesh.name)||mesh.userData.mergedParts?.some(part=>shell.has(part.name))))wet(mesh);
        });
      }else profiles.set(key,{index:i,...bake(body,L,B,i,data,stride,wet)});
      const {low,step,widths,ends}=profiles.get(key);
      // 📐 Asal percikan memakai lebar penampang pada lapisan air terdekat.
      function layerAt(x){
        const m=body.matrixWorld.elements;
        return THREE.MathUtils.clamp(Math.round(((tide.value-m[13]-x*m[1])/m[5]-low)/step),0,ROWS-1);
      }
      fleet[i].waterEnd=sign=>ends[2*layerAt(sign*L*0.43)+(sign>0?1:0)];
      fleet[i].halfWidth=x=>{
        const col=THREE.MathUtils.clamp(Math.round((x/(L+2*RANGE)+0.5)*(W-1)),0,W-1);
        return widths[layerAt(x)*W+col];
      };
      slots[i].body=body;
      slots[i].size.value.set(L,B,low,1/step);
    });
    atlas.needsUpdate=true;
  }
  function sync(fleet,on){
    enabled.value=on?1:0;
    fleet.forEach((v,i)=>{
      const slot=slots[i],center=slot.center.value;
      if(!on||!v.root.visible){center.z=-1;return;}
      slot.body.updateWorldMatrix(true,false);
      const world=slot.body.matrixWorld;
      slot.inverse.value.copy(world).invert();
      center.set(world.elements[12],world.elements[14],(v.L*0.55+RANGE)**2);
      // Integrasikan jarak, agar pola tidak meloncat ketika kapal memperlambat laju.
      const dt=Math.max(0,Math.min(0.15,elapsed.value-(slot.time??elapsed.value)));
      slot.time=elapsed.value;
      slot.travel.value+=dt*THREE.MathUtils.clamp(v.forward,-4,4)*0.45;
      slot.motion.value.set(v.forward,v.speed,v.turn||0,v.drift||0);
    });
  }
  // 📐 Irisan yang sama untuk perpindahan titik air dan buih, termasuk sarat dan oleng.
  function distanceToHull(p,x,z,size,i){
    const layer=p.y.sub(size.z).mul(size.w).clamp(0,ROWS-1.001);
    const uv=vec2(x.mul(W-1).add(i*W+0.5).div(stride),z.mul(H-1).add(0.5).div(H*ROWS).add(layer.floor().div(ROWS)));
    const a=texture(atlas,uv).level(0).r,b=texture(atlas,uv.add(vec2(0,1/ROWS))).level(0).r;
    return mix(a,b,layer.fract()).sub(0.5).mul(2*RANGE).max(0);
  }
  // ❓ Asumsi visual: air naik di ujung yang mendorong air dan turun di belakang bahu.
  // Hitung hanya di sekitar kapal bergerak. Saat mundur, buritan menjadi sisi depan.
  const bowLift=Fn(([point])=>{
    const lift=float(0).toVar();
    slots.forEach(({center,inverse,size,motion},i)=>{
      const offset=point.xz.sub(center.xy);
      If(offset.dot(offset).lessThan(center.z).and(motion.x.abs().greaterThan(0.04)),()=>{
        const p=inverse.mul(vec4(point,1)).xyz.toVar();
        const x=p.x.div(size.x.add(2*RANGE)).add(0.5);
        const z=p.z.abs().div(size.y.mul(0.5).add(RANGE));
        const head=p.x.mul(motion.x.sign()).div(size.x);
        If(head.greaterThan(0.14).and(x.greaterThan(0)).and(x.lessThan(1)).and(z.lessThan(1)),()=>{
          const d=distanceToHull(p,x,z,size,i);
          const width=size.y.mul(0.095).add(1.4).min(4.7);
          const falloff=smoothstep(0,width,d).oneMinus();
          const front=smoothstep(0.29,0.46,head);
          const shoulder=smoothstep(0.14,0.29,head).mul(front.oneMinus());
          const speed=smoothstep(0.04,3.8,motion.x.abs());
          const rise=size.y.mul(0.008).add(0.145).min(0.42);
          lift.addAssign(front.sub(shoulder.mul(0.28)).mul(falloff).mul(speed).mul(rise));
        });
      });
    });
    return lift;
  });
  // Hitung kontak hanya di dekat kapal. Tinggi air berasal dari titik laut yang sudah bergelombang.
  const contact=Fn(()=>{
    const hit=vec4(0).toVar();
    slots.forEach(({center,inverse,size,motion,travel},i)=>{
      const offset=positionWorld.xz.sub(center.xy);
      If(offset.dot(offset).lessThan(center.z),()=>{
        const p=inverse.mul(vec4(positionWorld,1)).xyz.toVar();
        const x=p.x.div(size.x.add(2*RANGE)).add(0.5),z=p.z.abs().div(size.y.mul(0.5).add(RANGE));
        If(x.greaterThan(0).and(x.lessThan(1)).and(z.lessThan(1)),()=>{
          const d=distanceToHull(p,x,z,size,i);
          const scale=size.y.mul(0.029).add(0.43).min(1.25);
          const head=p.x.mul(motion.x.sign()).div(size.x);
          const bow=smoothstep(0.25,0.46,head).mul(motion.x.abs().mul(0.38).min(1));
          const rush=motion.w.add(motion.z.mul(p.x)).mul(p.z.sign()).mul(0.32).clamp(-0.3,0.65);
          const speed=motion.y.mul(0.25).min(1);
          const energy=power.mul(1.02).add(speed.mul(0.41)).add(bow.mul(0.75)).add(rush).clamp(0,1.4);
          const width=scale.mul(energy.mul(1.6).add(0.54)).add(bow.mul(0.74));
          const fade=smoothstep(0,width,d).oneMinus();
          const shadow=smoothstep(0,scale.mul(1.7),d).oneMinus();
          const flow=p.x.add(travel);
          const patches=texture(weather,vec2(flow,p.z).mul(0.073)).level(0).r;
          const intensity=fade.mul(energy).mul(patches.mul(1.55).add(0.28));
          If(intensity.greaterThan(hit.x),()=>{
            hit.assign(vec4(intensity,hit.y.max(shadow),flow,p.z));
          });
          hit.y.assign(hit.y.max(shadow));
        });
      });
    });
    return hit;
  })();
  return {contact,bowLift,dots,bind,sync,dispose(){dots.dispose();atlas.dispose();for(const m of materials.values())m.dispose();}};
}
