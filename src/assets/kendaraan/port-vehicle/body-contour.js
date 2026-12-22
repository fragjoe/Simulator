// 👤 Lekukan PV modern. ❓ Asumsi desain dalam meter, bukan ukuran pabrikan.
// Potong bidang lebar di penampang yang sama agar kaca, karet dan pelat
// mengikuti kurva yang sama. Kerjakan sekali saat membangun, sebelum merge.
import * as THREE from 'three';

function sectionGeometry(g, planes) {
  const { position, normal, uv } = g.attributes;
  const vertices = [], normals = [], tex = [];
  for (let i = 0; i < position.count; i += 3) {
    let faces = [[i, i+1, i+2].map(j => [
      position.getX(j), position.getY(j), position.getZ(j),
      normal.getX(j), normal.getY(j), normal.getZ(j), uv?.getX(j), uv?.getY(j),
    ])];
    for (const [axis, cut] of planes) {
      const count = faces.length;
      for (let k = 0; k < count; k++) {
        const face = faces[k];
        if (!face.some(v => v[axis] < cut - 1e-6) || !face.some(v => v[axis] > cut + 1e-6)) continue;
        const low = [], high = [];
        let a = face.at(-1);
        for (const b of face) {
          const da = a[axis] - cut, db = b[axis] - cut;
          if (da * db < 0) {
            const p = a.map((v, j) => v + (b[j] - v) * da / (da - db));
            low.push(p);
            high.push(p);
          }
          if (db <= 0) low.push(b);
          if (db >= 0) high.push(b);
          a = b;
        }
        faces[k] = low;
        faces.push(high);
      }
    }
    for (const face of faces) {
      for (let j = 2; j < face.length; j++) {
        for (const p of [face[0], face[j-1], face[j]]) {
          vertices.push(p[0], p[1], p[2]);
          normals.push(p[3], p[4], p[5]);
          if (uv) tex.push(p[6], p[7]);
        }
      }
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
}

const { smoothstep } = THREE.MathUtils;

export function shapeBody(groups, { hw, beltY, roofTopY, xFront, xBack, hoodX, cabX0, style }) {
  const suv = style === 'suv', pickup = style === 'pickup', van = style === 'van';
  const truck = !hoodX;
  const taper = suv ? 0.155 : pickup ? 0.115 : van ? 0.095 : 0.065;
  const sweep = suv ? 0.225 : pickup ? 0.175 : van ? 0.155 : 0.12;
  const start = hoodX ?? xFront - 0.32;
  const rear = xBack ?? cabX0;
  const planes = [
    ...[0, 0.36, 0.53, 0.65, 0.79, 0.91].flatMap(t => t ? [[2,t*hw],[2,-t*hw]] : [[2,0]]),
    ...[0.52, beltY-0.27, beltY-0.14, beltY-0.085, beltY, beltY+0.2, roofTopY-0.19, roofTopY-0.07].map(y => [1,y]),
    ...[rear+0.14, rear+0.38, start-0.54, start, xFront-0.47, xFront-0.23, xFront-0.10].map(x => [0,x]),
  ];
  function contour(out, x, y, z) {
    const u = Math.min(1.04, Math.abs(z)/hw);
    const cabin = truck || pickup ? smoothstep(x, cabX0-0.035, cabX0+0.04) : 1;
    const upper = smoothstep(y, beltY-0.04, roofTopY);
    const nose = smoothstep(x, xFront-0.58, xFront);
    const tail = truck ? 0 : 1-smoothstep(x, rear, rear+0.5);
    const crown = smoothstep(y, roofTopY-0.24, roofTopY);
    const glass = smoothstep(x, start-0.95, start-0.18) * upper;
    // Hidung menyapu ke samping, kaca depan rebah, buritan SUV condong ke dalam.
    const dx = (tail*0.105 - nose*sweep) * (0.36*u*u + 0.64*u**6)
      - glass*((suv ? 0.17 : pickup ? 0.105 : van ? 0.115 : 0.045) + 0.08*u*u)
      + (suv ? 0.19*upper*(1-smoothstep(x,rear+0.14,rear+0.93)) : 0);
    // Dua rusuk kap dan bahu membulat menuju atap.
    const hood = truck ? 0 : smoothstep(x,start-0.16,start+0.18)*smoothstep(y,0.83,0.98);
    const ridge = Math.max(0, 1-Math.abs(u-0.65)/0.14);
    const dy = -cabin*crown*(0.042*u*u + 0.058*u**6)
      + hood*(0.042*(1-u*u) + 0.026*ridge - 0.035*u**6 - 0.046*nose)
      + (suv ? 0.075*smoothstep(y,beltY-0.18,beltY+0.02)*(1-upper)*(1-smoothstep(x,-1.98,0.55)) : 0);
    const waist = 0.019*smoothstep(y,beltY-0.29,beltY-0.09)*(1-smoothstep(y,beltY-0.09,beltY+0.025));
    const inset = 0.038*(1-smoothstep(y,0.3,0.78)) + 0.021*(1-upper) - waist
      + taper*upper + 0.032*crown + 0.065*nose + 0.04*tail;
    return out.set(x+dx, y+dy, z-Math.sign(z)*smoothstep(Math.abs(z),0.26,hw)*inset*cabin);
  }

  const p = new THREE.Vector3(), n = p.clone(), a = p.clone(), b = p.clone(), c = p.clone();
  const jacobian = new THREE.Matrix4(), normalMatrix = new THREE.Matrix3();
  for (const group of groups) {
    group.updateWorldMatrix(true, true);
    group.traverse(mesh => {
      if (!mesh.isMesh || /archLiner|fireCabStep|seat|steering|pedal|dash|gear|floor|console|wheelHouse|broom|ladder|bedEquipment|bedTraffic/i.test(mesh.name)) return;
      const box = new THREE.Box3().setFromObject(mesh);
      if (truck && box.max.x < cabX0 || pickup && box.max.x < cabX0 && box.min.y > beltY) return;
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      g.applyMatrix4(mesh.matrixWorld);
      // Hindari pemotongan berulang pada komponen kecil dan bagian tengah yang lurus.
      const cuts = planes.filter(([axis,t]) => {
        const lo = box.min.getComponent(axis), hi = box.max.getComponent(axis);
        if (axis === 0 && box.max.z < 0.36 && box.min.z > -0.36 && box.max.y < 0.8) return false;
        if (axis === 1 && t < beltY && box.min.y > beltY-0.1) return false;
        if (axis === 2 && box.max.x < start && Math.abs(Math.abs(t)/hw-0.53) < 0.001) return false;
        if (axis === 0 && box.min.x > rear+0.5 && box.max.x < start-0.6) return false;
        if (axis === 1 && box.max.z < hw*0.5 && box.min.z > -hw*0.5) return false;
        return hi-lo > 0.22 && lo < t && t < hi;
      });
      if (cuts.length) sectionGeometry(g, cuts);
      const { position, normal } = g.attributes;
      // Transformasi normal mengikuti kemiringan permukaan, tetap halus di sambungan.
      const d = 0.0001;
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
        contour(p,x,y,z);
        contour(a,x+d,y,z).sub(p).divideScalar(d);
        contour(b,x,y+d,z).sub(p).divideScalar(d);
        contour(c,x,y,z+d).sub(p).divideScalar(d);
        normalMatrix.getNormalMatrix(jacobian.makeBasis(a,b,c));
        n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);
        position.setXYZ(i,p.x,p.y,p.z);
        normal.setXYZ(i,n.x,n.y,n.z);
      }
      g.applyMatrix4(mesh.matrixWorld.clone().invert());
      mesh.geometry = g;
    });
  }
}
