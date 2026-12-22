// 👤 Kabin T dan FT. +X ke depan, +Z sisi pengemudi kanan.
// ❓ Asumsi desain interior COE, mengikuti ambang kaca dan lengkung roda tiap varian.
import * as THREE from 'three';
import { M } from '../../core/materials.js';
import { arcSeg, at, nm, pipeBetween, rbox } from '../../core/helpers.js';

export function buildTruckInterior(group, body, mats, { hw, lowTopY, wsY0, wsY1, wsMidX, archCy, archR }) {
  // Buka hanya muka atas ekstrusi. Pertahankan bevel, lengkung roda dan kulit luar.
  const g = body.geometry;
  const pos = g.attributes.position;
  const keep = [];
  let rear = Infinity, front = -Infinity, edge = 0;
  for (let i = 0; i < pos.count; i += 3) {
    // Bevel dapat menurunkan tepi depan beberapa cm. Dua segitiga penutup
    // membentang selebar kabin, sementara segitiga lengkungan hanya di tepi.
    const spansWidth = Math.max(pos.getZ(i), pos.getZ(i+1), pos.getZ(i+2)) -
      Math.min(pos.getZ(i), pos.getZ(i+1), pos.getZ(i+2)) > hw;
    const spansLength = Math.max(pos.getX(i), pos.getX(i+1), pos.getX(i+2)) -
      Math.min(pos.getX(i), pos.getX(i+1), pos.getX(i+2)) > 1;
    if (spansWidth && spansLength && Math.min(pos.getY(i),pos.getY(i+1),pos.getY(i+2)) > lowTopY-0.055) {
      for (let j = i; j < i+3; j++) {
        rear = Math.min(rear, pos.getX(j));
        front = Math.max(front, pos.getX(j));
        edge = Math.max(edge, Math.abs(pos.getZ(j)));
      }
    } else keep.push(i,i+1,i+2);
  }
  if (pos.count-keep.length !== 6) throw new Error('Profil penutup kabin berubah');
  g.setIndex(keep);
  const trim = mats.cabInterior;
  const cloth = mats.seat ?? new THREE.MeshStandardMaterial({ color: 0x344557, roughness: 0.89 });
  const insert = new THREE.MeshStandardMaterial({ color: 0x667887, roughness: 0.87 });
  const screen = new THREE.MeshStandardMaterial({ color: 0x17364a, emissive: 0x164359, roughness: 0.32 });
  const box = (name,x,y,z,l,h,w,mat,r=0) => {
    const m = at(rbox(l,h,w,mat,{bevel:r,seg:1}),x,y,z);
    group.add(nm(name,m));
    return m;
  };
  const rod = (name,a,b,r,mat) => group.add(pipeBetween(new THREE.Vector3(...a),new THREE.Vector3(...b),r,mat,name));
  const x0 = rear+0.105, x1 = front-0.10, width = 2*(edge-0.095);
  const mid = (x0+x1)/2;
  const floor = Math.max(archCy+archR+0.075, wsY0-0.61);
  const depth = lowTopY-floor;
  const ceiling = wsY1-0.03;
  box('cabInteriorFloor',mid,floor-0.02,0,x1-x0,0.04,width,trim);
  box('cabRoofLiner',mid-0.065,ceiling+0.02,0,x1-x0-0.13,0.04,width,cloth);
  for (const [x,l] of [[rear,0.105],[x1,0.10]]) {
    box('cabBulkhead',x+l/2,lowTopY-depth/2,0,l,depth+0.001,2*edge,trim);
  }
  // ❓ Pelapis dinding belakang, bantalan beralur dan sabuk pada tiang kursi.
  const wallX = rear+0.153;
  box('cabRearLiner',wallX,(ceiling+lowTopY)/2,0,0.044,ceiling-lowTopY+0.025,width,cloth,0.015);
  for (let j=-2;j<=2;j++) {
    box('cabRearPad',wallX+0.024,(ceiling+lowTopY)/2,j*width*0.19,0.034,ceiling-lowTopY-0.105,width*0.184,trim,0.016);
  }
  const driver = hw*0.49;
  const seatX = wsMidX-1.10;
  const cushion = Math.min(floor+0.43,wsY0-0.10);
  const backH = Math.min(0.60,ceiling-cushion-0.235);
  for (const side of [-1,1]) {
    const z = driver*side;
    box('cabDoorLiner',mid,lowTopY-depth/2,side*(edge-0.0475),x1-x0,depth+0.001,0.095,cloth);
    box('cabDoorArmrest',seatX+0.09,lowTopY-0.09,side*(width/2-0.055),0.48,0.068,0.12,trim,0.022);
    const pedestal = cushion-floor-0.105;
    box('cabSeatPedestal',seatX,floor+pedestal/2,z,0.35,pedestal,0.36,trim,0.02);
    box('cabSeatBase',seatX,cushion-0.05,z,0.51,0.11,0.52,cloth,0.045);
    box('cabSeatCushion',seatX+0.015,cushion,z,0.445,0.035,0.336,insert,0.015);
    const bx = seatX-0.247;
    box('cabSeatBack',bx,cushion+backH/2,z,0.125,backH+0.04,0.505,cloth,0.05).rotation.z=0.12;
    box('cabSeatInsert',bx+0.059,cushion+backH/2,z,0.035,backH-0.055,0.325,insert,0.015).rotation.z=0.12;
    for (const sign of [-1,1]) {
      box('cabSeatBolster',bx+0.055,cushion+backH*0.46,z+sign*0.208,0.132,backH*0.83,0.094,cloth,0.04).rotation.z=0.12;
      rod('cabHeadrestPost',[bx-0.03,cushion+backH,z+sign*0.084],[bx-0.03,cushion+backH+0.086,z+sign*0.084],0.011,M.steel);
    }
    box('cabSeatHeadrest',bx-0.03,cushion+backH+0.118,z,0.145,0.16,0.32,cloth,0.06).rotation.z=0.09;
    box('cabArmrest',seatX-0.04,cushion+0.18,z-side*0.28,0.38,0.073,0.09,trim,0.031);
    const outerZ = z+side*0.29;
    box('cabBeltAnchor',bx-0.018,cushion+backH-0.042,outerZ,0.096,0.08,0.094,trim,0.018);
    box('cabShoulderBelt',bx,cushion+backH/2-0.036,outerZ,0.054,backH,0.013,M.rubber).rotation.z=0.08;
    box('cabBeltRelease',seatX-0.105,cushion+0.079,z-side*0.267,0.038,0.012,0.034,M.steel);
    box('cabBeltLatch',seatX-0.105,cushion+0.035,z-side*0.267,0.052,0.085,0.045,M.darkSteel,0.01);
    box('cabVisorPad',wsMidX-0.22,ceiling-0.034,z,0.22,0.07,0.58,trim,0.022);
  }
  for (const offset of [-0.115,0.095]) {
    const px = wsMidX-0.34;
    rod('cabPedalArm',[px+0.16,floor+0.003,driver+offset],[px,floor+0.083,driver+offset],0.013,M.darkSteel);
    box('cabPedal',px,floor+0.084,driver+offset,0.115,0.024,offset<0?0.114:0.066,M.rubber,0.01).rotation.z=0.62;
  }
  const dash = wsMidX-0.39;
  box('cabDashboard',(dash+x1)/2,wsY0-0.061,0,x1-dash,0.25,width,trim,0.046);
  box('cabDashTrim',dash-0.005,wsY0-0.034,0,0.019,0.026,width-0.12,insert);
  box('cabGaugeHood',dash+0.10,wsY0+0.091,driver,0.28,0.157,0.47,cloth,0.048);
  box('cabInstrumentPanel',dash-0.039,wsY0+0.087,driver,0.012,0.119,0.399,trim);
  for (const z of [driver-0.107,driver+0.107]) {
    rod('cabDial',[dash-0.045,wsY0+0.087,z],[dash-0.053,wsY0+0.087,z],0.049,insert);
    rod('cabDialNeedle',[dash-0.054,wsY0+0.087,z],[dash-0.054,wsY0+0.116,z+0.019],0.004,M.rubber);
  }
  box('cabDisplayFrame',dash-0.025,wsY0,0,0.066,0.202,0.325,M.rubber,0.02);
  box('cabDisplay',dash-0.06,wsY0,0,0.01,0.148,0.27,screen);
  for (const z of [-0.87,-0.255,0.255,0.87]) {
    for (let k=0;k<3;k++) box('cabAirVent',dash-0.008,wsY0-0.008+k*0.016,z,0.019,0.009,0.108,insert);
  }
  // Bidang setir tegak lurus kolom kemudi miring.
  const wheelX = dash-0.255, wheelY = wsY0+0.143;
  const tilt = 0.64;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.192,0.021,10,arcSeg(0.192)),M.rubber);
  wheel.rotation.set(-Math.PI/2,0,tilt,'ZXY');
  group.add(nm('cabSteeringWheel',at(wheel,wheelX,wheelY,driver)));
  rod('cabSteeringColumn',[wheelX+0.37*Math.sin(tilt),wheelY-0.37*Math.cos(tilt),driver],[wheelX,wheelY,driver],0.034,trim);
  for (const a of [0,Math.PI,Math.PI*1.5]) {
    const dx=0.19*Math.sin(a);
    rod('cabSteeringSpoke',[wheelX,wheelY,driver],[wheelX+dx*Math.cos(tilt),wheelY+dx*Math.sin(tilt),driver+0.19*Math.cos(a)],0.019,cloth);
  }
  box('cabHornPad',wheelX,wheelY,driver,0.132,0.062,0.163,trim,0.026).rotation.z=tilt;
  box('cabConsole',seatX+0.16,floor+0.101,0,0.69,0.205,0.36,cloth,0.036);
  const gx=seatX+0.36;
  rod('cabGearShifter',[gx,floor+0.19,0.08],[gx-0.05,wsY0+0.048,0.08],0.017,M.steel);
  box('cabGearKnob',gx-0.05,wsY0+0.06,0.08,0.085,0.091,0.075,M.rubber,0.033);
}
