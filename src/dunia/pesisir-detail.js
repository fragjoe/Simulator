// ❓ asumsi: detail kecil lanskap digambar sekali, lalu dipakai ulang oleh semua instans.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createRng } from '../core/rng.js';

function paint(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), createRng(731));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function canopy() {
  const map = paint(384, (ctx, random) => {
    const speck = (x,y,r,light) => {
      ctx.fillStyle = 'hsl(72 18% ' + light + '%)';
      ctx.beginPath();
      ctx.ellipse(x,y,r,r*0.61,random()*3,0,Math.PI*2);
      ctx.fill();
    };
    for (let i=0;i<116;i++) {
      const angle=random()*Math.PI*2, radius=Math.sqrt(random())*137;
      const x=192+Math.cos(angle)*radius, y=192+Math.sin(angle)*radius;
      const light=45+(384-y)*0.08+random()*20;
      speck(x,y,31,light-15);
      for(let j=0;j<98;j++){
        const a=random()*Math.PI*2, d=Math.sqrt(random())*36;
        const dy=Math.sin(a)*d;
        speck(x+Math.cos(a)*d,y+dy,2+random()*6,light+random()*26-dy*0.58);
      }
    }
  });
  const planes = [0,1,2].map(i=>new THREE.PlaneGeometry(2.6,2.4).rotateY(i*Math.PI/3));
  planes.push(new THREE.PlaneGeometry(2.5,2.5).rotateX(-Math.PI/2));
  const geometry=mergeGeometries(planes);
  planes.forEach(g=>g.dispose());
  const material=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,alphaTest:0.38,alphaToCoverage:true});
  return {geometry,material};
}

export function foliageShadow() {
  const map=paint(64,ctx=>{
    const gradient=ctx.createRadialGradient(32,32,1,32,32,31);
    gradient.addColorStop(0,'#000b');
    gradient.addColorStop(1,'#0000');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,64,64);
  });
  return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
}

export function surfaceGrain() {
  return paint(256,(ctx,random)=>{
    ctx.fillStyle='#dadaca';ctx.fillRect(0,0,256,256);
    for(let n=0;n<17000;n++){
      ctx.fillStyle=random()>0.5?'#ffffff47':'#37442732';
      const side=1+random()*4;
      ctx.fillRect(random()*256,random()*256,side,side);
    }
  });
}
