// ❓ Ukuran perlengkapan kerja dalam meter dan urutan demo ilustratif (§211).
import * as THREE from 'three';
import { at, nm, cyl, rbox, pivot, pipeBetween, mergeStaticByMaterial } from '../../../core/helpers.js';
export const step = (v,a,b) => THREE.MathUtils.smoothstep(v,a,b);
export const sides = [-1,1];
export function part(parent,name,mesh,x,y,z) {
  parent.add(nm(name,at(mesh,x,y,z)));
  return mesh;
}
export const group=(p,n,x=0,y=0,z=0)=>part(p,n,pivot(n,0,0,0),x,y,z);
export const box=(p,n,x,y,z,l,h,w,m,r=0)=>part(p,n,rbox(l,h,w,m,{bevel:r,seg:1}),x,y,z);
export const drum=(p,n,x,y,z,r,h,m)=>part(p,n,cyl(r,r,h,m),x,y,z);
export function bar(p,n,a,b,r,m) {
  const obj=pipeBetween(new THREE.Vector3(...a),new THREE.Vector3(...b),r,m,n);
  p.add(obj);
  return obj;
}
export function link(p,n,r,m) {
  const mesh=part(p,n,cyl(r,r,1,m,36),0,0,0);
  const y=new THREE.Vector3(0,1,0);
  return (a,b)=>{
    const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    mesh.position.set(...a).addScaledVector(v,0.5);
    mesh.scale.y=Math.max(0.001,v.length());
    mesh.quaternion.setFromUnitVectors(y,v.normalize());
  };
}
export const batch=g=>mergeStaticByMaterial(g,g.name);
