// 👤 REF-048, R-ROPE-01. Jalur mengikuti soket bergerak dari pengarah HT sampai bitt K.
// ❓ asumsi visual: tali Ø 80 mm, 7 detik pasang/lepas, redaman & lintasan lempar.
import * as THREE from 'three';

const R = 0.04, SIDES = 10, CAPACITY = 192;
const smooth = (x,lo,hi) => THREE.MathUtils.smoothstep(x,lo,hi);
const V = () => new THREE.Vector3();

// Satu tabung sepanjang umur tali. Sistem sumbu mengikuti garis tengah tanpa membalik
// saat bentang mendekati vertikal. Hanya cincin aktif yang digambar.
function towTube(parent,mat) {
  const geo = new THREE.BufferGeometry();
  const attribute = () => new THREE.BufferAttribute(new Float32Array(CAPACITY*SIDES*3),3)
    .setUsage(THREE.DynamicDrawUsage);
  const pos = attribute(), normals = attribute(), indices = [];
  geo.setAttribute('position',pos);
  geo.setAttribute('normal',normals);
  const rings = Array.from({length:SIDES},(_,i)=>[Math.cos(i*2*Math.PI/SIDES),Math.sin(i*2*Math.PI/SIDES)]);
  for(let k=0;k<CAPACITY-1;k++) for(let i=0;i<SIDES;i++){
    const a=k*SIDES+i,b=k*SIDES+(i+1)%SIDES;
    indices.push(a,b,a+SIDES,b,b+SIDES,a+SIDES);
  }
  geo.setIndex(indices);
  const mesh = new THREE.Mesh(geo,mat);
  mesh.name='sim:taliTunda';
  mesh.visible=false;
  mesh.frustumCulled=false;
  parent.add(mesh);
  const tangent=V(),u=V(),v=V(),n=V();
  function draw(path,count){
    mesh.visible=count>1;
    if(!mesh.visible)return;
    u.set(0,1,0);
    for(let i=0;i<count;i++){
      tangent.subVectors(path[Math.min(i+1,count-1)],path[Math.max(0,i-1)]).normalize();
      if(Math.abs(tangent.dot(u))>0.999)u.set(1,0,0);
      v.crossVectors(tangent,u).normalize();
      u.crossVectors(v,tangent).normalize();
      const p=path[i];
      for(let j=0;j<SIDES;j++){
        const k=i*SIDES+j;
        n.copy(u).multiplyScalar(rings[j][0]).addScaledVector(v,rings[j][1]);
        normals.setXYZ(k,n.x,n.y,n.z);
        pos.setXYZ(k,p.x+R*n.x,p.y+R*n.y,p.z+R*n.z);
      }
    }
    geo.setDrawRange(0,(count-1)*SIDES*6);
    pos.needsUpdate=normals.needsUpdate=true;
  }
  return {mesh,draw,dispose(){mesh.removeFromParent();geo.dispose();}};
}

export function createTowRope(parent,mat){
  const tube=towTube(parent,mat);
  const path=Array.from({length:CAPACITY},V);
  const a=V(),b=V(),c=V(),d=V(),out=V(),start=V(),forward=V(),side=V();
  const bowUp=V(),offset=V(),bowSide=V();
  const ctrlA=V(),ctrlB=V(),tip=V(),temp=V(),last=V(),delta=V();
  const deck=new THREE.Matrix4();
  const curve=new THREE.CubicBezierCurve3();
  let count=0,paid=0,sway=0,velocity=0,active=false,taut=0;
  function push(p){
    if(count){
      const distance=p.distanceTo(path[count-1]);
      if(distance<0.0001)return;
      paid+=distance;
    }
    path[count++].copy(p);
  }
  function bend(start,h1,h2,end,steps,k=1){
    curve.v0.copy(start);curve.v1.copy(h1);curve.v2.copy(h2);curve.v3.copy(end);
    for(let j=1;j<=steps;j++)push(curve.getPoint(j*k/steps,temp));
  }
  function reset(){
    active=false;
    tube.mesh.visible=false;
    sway=velocity=taut=0;
  }
  function update(lead,chock,bitt,sign,progress,releasing,tension,dt,floorAt){
    if(progress<=0.001){reset();return 0;}
    lead.getWorldPosition(a);
    chock.getWorldPosition(c);
    bitt.getWorldPosition(d);
    forward.set(1,0,0).transformDirection(lead.matrixWorld);
    out.set(0,0,sign).transformDirection(chock.matrixWorld);
    side.set(1,0,0).transformDirection(chock.matrixWorld);
    // 📐 Titik di luar pagar sebelum masuk di antara ambang dan palang bawah.
    b.copy(c).addScaledVector(out,0.86);
    const distance=a.distanceTo(b);
    const horizontal=Math.hypot(a.x-b.x,a.z-b.z);
    const flight=smooth(progress,0,0.37);
    const secure=smooth(progress,0.76,1);
    // ❓ asumsi: ayunan teredam dari perubahan posisi relatif kedua ujung.
    delta.subVectors(a,b);
    const h=Math.min(0.1,Math.max(dt,0));
    if(active && h>0){
      velocity+=THREE.MathUtils.clamp(temp.subVectors(last,delta).dot(side),-0.25,0.25)*1.6;
      velocity=(velocity-8*sway*h)*Math.exp(-3.6*h);
      sway=THREE.MathUtils.clamp(sway+h*velocity,-0.35,0.35);
    }
    last.copy(delta);active=true;
    taut+=(tension*secure-taut)*(1-Math.exp(-6*h));
    count=paid=0;
    push(a);
    const lift=releasing?0:Math.min(3.4,0.34*distance)*4*flight*(1-flight);
    tip.copy(a).lerp(b,flight);
    tip.y+=lift;
    const reach=Math.min(distance*0.26,0.61*Math.sqrt(distance))*flight;
    const {bowClearance,bowRun,halfBeam}=lead.userData;
    bowUp.set(0,1,0).transformDirection(lead.matrixWorld);
    bowSide.set(0,0,1).transformDirection(lead.matrixWorld);
    ctrlA.copy(a).addScaledVector(forward,reach);
    ctrlB.copy(tip).addScaledVector(out,reach*flight);
    curve.v0.copy(a);curve.v1.copy(ctrlA);curve.v2.copy(ctrlB);curve.v3.copy(tip);
    const sag=horizontal*(0.066-0.052*taut)*flight;
    for(let i=1;i<=48;i++){
      const t=i/48;
      curve.getPoint(t,temp);
      const weight=16*t*t*(1-t)*(1-t);
      temp.y=Math.max(floorAt(temp.x,temp.z)+R,temp.y-sag*weight);
      temp.addScaledVector(side,sway*weight*flight*(1-0.8*taut));
      // ❓ asumsi: selubung halus di sekitar bibir haluan menjaga tali kendur
      // di atas bulwark, termasuk saat tunda menyamping dan menarik kembali.
      offset.subVectors(temp,a);
      const radius=Math.hypot(offset.dot(forward)/bowRun,offset.dot(bowSide)/halfBeam);
      const support=smooth(radius,0,0.66)*(1-smooth(radius,1.04,1.85));
      const clearance=(bowClearance+R+0.11)*support;
      const gap=clearance-offset.dot(bowUp);
      if(radius<1.85 && gap>-0.12){
        const correction=gap>=0.12?gap:(gap+0.12)**2/0.48;
        temp.addScaledVector(bowUp,correction*smooth(radius,0,0.28)*(1-smooth(radius,1.07,1.85)));
      }
      push(temp);
    }
    if(progress>0.37){
      const feed=smooth(progress,0.37,0.48);
      // Jaga sumbu tali tetap di tengah lubang chock hingga keluar di sisi dek.
      tip.copy(c).addScaledVector(out,-0.18);
      push(temp.copy(b).lerp(tip,feed));
      if(progress>0.48){
        // 📐 deckBollardPost: pusat ±0,42, radius batang 0,20, alas Y=0,18.
        // Dua lilitan mengelilingi pasangan tiang, di bawah tanduk dan di luar pengaku.
        deck.copy(bitt.matrixWorld);
        const local=(x,y,z)=>temp.set(x,y-0.45,sign*z).applyMatrix4(deck);
        const radius=0.248;
        start.copy(local(0.42,0.32,radius));
        ctrlA.copy(tip).addScaledVector(out,-0.14);
        ctrlB.copy(local(0.89,0.31,radius));
        bend(tip,ctrlA,ctrlB,start,12,smooth(progress,0.48,0.56));
        if(progress>0.56){
          const wraps=2*smooth(progress,0.56,0.80);
          for(let j=1;j<=Math.ceil(wraps*48);j++){
            const turns=Math.min(j/48,wraps),f=turns%1;
            const k=f*4,angle=Math.PI*(k<2?k-1:k-3);
            let x,z;
            if(k<1){x=0.42-0.84*k;z=radius;}
            else if(k<2){x=-0.42-radius*Math.sin(angle);z=radius*Math.cos(angle);}
            else if(k<3){x=-0.42+0.84*(k-2);z=-radius;}
            else{x=0.42+radius*Math.sin(angle);z=-radius*Math.cos(angle);}
            push(local(x,0.32+turns*0.095,z));
          }
        }
      }
    }
    tube.draw(path,count);
    return paid;
  }
  return {update,reset,dispose:tube.dispose};
}
