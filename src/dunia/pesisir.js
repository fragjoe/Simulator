// 📐 Batas terminal dari layout, jalan dari jalan.js dan permukaan selatan dari daratan.js.
// ❓ asumsi: pantai tropis fiktif. Semua jarak, relief dan warna latar adalah pilihan visual.
import * as THREE from 'three';
import { canopy, foliageShadow, surfaceGrain } from './pesisir-detail.js';
import { createRng } from '../core/rng.js';
import { ZONES, Y_DECK, STRUCTURES } from './layout.js';

const { landMinX: east, landMaxX: west } = ZONES;
const south = -214, ground = Y_DECK - 0.02;
const { sin, cos, PI, abs, max, min } = Math;
const clamp = t => max(0, min(1, t));
const smooth = v => { const t = clamp(v); return t*t*(3-2*t); };
const gateX = STRUCTURES.gatehouse.x;
const roadX = z => gateX + 155 * smooth((-z-462)/365) - 120 * smooth((-z-860)/440);

// Profil lereng pantai 1:4. Nilai yang sama dipakai untuk daratan, buih dan air dangkal.
function coast(x) {
  const d = max(east-x, x-west, 0);
  return -15 + smooth(d/95) * (23*sin(x/67) + 8*sin(x/23) + 2*sin(x/7)
    + 0.7*sin(x/2.7) + smooth((d-110)/560) * (142 + 103*sin(x/179)));
}
export function shoreMap() {
  const data = new Uint8Array(4096*4);
  for (let i=0; i<4096; i++) {
    const h = Math.round((coast(i-2048)+100)*100);
    data[i*4] = h >> 8;
    data[i*4+1] = h & 255;
    data[i*4+3] = 255;
  }
  const map = new THREE.DataTexture(data,4096,1);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function buildCoast() {
  const group = new THREE.Group();
  group.name = 'coastalRegion';
  const rng = createRng(17945);
  const rand = (a,b) => a + (b-a)*rng();
  const pick = list => list[Math.floor(rng()*list.length)];
  const landMat = new THREE.MeshLambertMaterial({vertexColors:true,map:surfaceGrain()});
  // Satu tekstur dan koordinat dunia yang sama dengan rumput pagar di daratan.js.
  const grass=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.94});
  function setGrass(source) {
    grass.map=source.map;
    grass.bumpMap=source.bumpMap;
    grass.bumpScale=source.bumpScale;
    grass.needsUpdate=true;
  }
  const grassBase=new THREE.Color(0x698648);
  const roads = new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.9});
  const solid = new THREE.MeshLambertMaterial();
  const shade = foliageShadow(), trees = canopy();
  const batches = new Map();
  const transform = new THREE.Object3D(), color = new THREE.Color();
  // Instancing per sektor agar objek di belakang kamera dapat dilewati bersama.
  function add(kind, x,y,z, w,h,d, tint, yaw=0, tilt=0, roll=0) {
    const zone = ['crown','rock','shadow','trunk'].includes(kind) ? Math.floor((x+200)/400) : 0;
    const key = kind + ':' + zone;
    if (!batches.has(key)) batches.set(key, {kind,items:[]});
    transform.position.set(x,y,z);
    transform.rotation.set(tilt,yaw,roll,'YXZ');
    transform.scale.set(w,h,d);
    transform.updateMatrix();
    batches.get(key).items.push([transform.matrix.clone(), tint]);
  }
  function box(x,y,z,w,h,d,tint,yaw=0) {
    add('building',x,y+h/2,z,w,h,d,tint,yaw);
  }

  // Kisi dengan warna titik dan normal halus, tanpa tekstur luar.
  function patch(name, cols, rows, point) {
    const field=name==='southValley'||name==='hinterland'||name==='coastalSlope';
    const positions=[], colors=[], indices=[];
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
      const [x,y,z,hex,gain=1]=point(i,j);
      positions.push(x,y,z);
      color.set(hex).multiplyScalar(gain);
      if(field) {
        const distance=Math.hypot(max(east-x,x-west,0),max(south-z,0));
        // ❓ asumsi: pertahankan rumput asli di pagar, baurkan perlahan ke padang rumput.
        const mix=max(smooth(distance/(65+55*lightness(x,z))),1-smooth((coast(x)-z-10)/16));
        colors.push(...['r','g','b'].map(c=>1+mix*(color[c]*0.69/grassBase[c]-1)));
      } else colors.push(color.r,color.g,color.b);
      if(i && j) {
        const k=j*(cols+1)+i;
        indices.push(k-cols-2,k-cols-1,k-1,k-1,k-cols-1,k);
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const isTerrain = ['coastalSlope','hinterland','southValley','offshoreIsland'].includes(name);
    if (isTerrain) {
      const uv=[];
      for (let k=0;k<positions.length;k+=3) uv.push(positions[k]/(field?18:22),positions[k+2]/(field?18:22));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    }
    const m=new THREE.Mesh(g,field?grass:isTerrain?landMat:roads);
    m.name=name;
    m.receiveShadow=true;
    group.add(m);
  }
  function hills(x,z) {
    const base = smooth((-z-620)/430) + smooth((abs(x)-680)/410)*0.65;
    const height = 85 + 34*sin(x/133+z/121) + 22*cos(z/64-x/59) + 12*sin(x/24+z/30)
      + 6*cos(z/18-x/14) + 4*sin(x/9+z/6);
    return base*height*smooth((abs(x-roadX(z))-38)/176);
  }
  function terrain(x,z) {
    const nearFence = 1-smooth(Math.hypot(max(east-x,x-west,0),max(south-z,0))/16);
    return ground + 0.038*nearFence + hills(x,z)*smooth((coast(x)-z-20)/155);
  }
  // Warna mengalir antarrumpun dan naik perlahan dari dataran ke bukit.
  const lightness=(x,z)=>0.5+0.21*sin(x/64+z/87)+0.18*cos(z/39-x/72)+0.1*sin(x/16+z/22);
  const tint=new THREE.Color(), high=new THREE.Color(0x526e59);
  function meadow(x,y,z) {
    return tint.set(0x687e54).lerp(color.set(0xa8ac72),lightness(x,z))
      .lerp(high,smooth((y-ground)/65)).getHex();
  }
  const depths=[-18,-10,-4,0,4,8,12,14,18,26,35,42];
  // Semua sektor memakai batas baris selatan identik agar tidak ada celah antar bukit.
  const southRow = j => south-2200*Math.pow(j/62,1.5);
  function shore(start,end,n) {
    patch('coastalSlope',n,depths.length-1,(i,j)=>{
      const x=start+(end-start)*i/n, t=depths[j], z=coast(x)-t;
      const y=min(terrain(x,z),t/4);
      return [x,y,z,t<0?0x897c61:t<9?0xd9bd86:t<14?0xa29c60:meadow(x,y,z),rand(0.95,1.05)];
    });
    patch('hinterland',n,68,(i,j)=>{
      const x=start+(end-start)*i/n, from=coast(x)-42;
      const z=j<6?from+(south-from)*j/6:southRow(j-6);
      const y=terrain(x,z);
      return [x,y,z,meadow(x,y,z),rand(0.95,1.05)];
    });
  }
  shore(-2300,-600,72); shore(-600,east,120);
  shore(west,660,120); shore(660,2300,72);
  patch('southValley',76,62,(i,j)=>{
    const x=east+(west-east)*i/76, z=southRow(j);
    const y=terrain(x,z);
    return [x,y,z,meadow(x,y,z),rand(0.95,1.05)];
  });
  // 👤 Pulau dikurangi dari enam menjadi tiga. Letaknya terpisah dari jalur pandu di X=10 dan lingkar putar di depan terminal.
  for(const [cx,cz,rx,rz,height] of [[-730,870,432,213,114],[870,1070,505,237,136],
    [420,1390,189,94,51]]) {
    patch('offshoreIsland',68,28,(i,j)=>{
      const u=i/34-1,v=1-j/14,x=cx+rx*u,z=cz+rz*v;
      const slope=1-u*u-v*v+0.07*sin(x/25+z/34)+0.04*cos(z/9-x/18);
      const h=height*Math.pow(max(0,slope),1.45)*(0.69+0.17*sin(x/51)+0.1*cos(z/23+x/29)+0.05*sin(x/11-z/16))-9;
      return [x,h,z,h<1?0x968657:meadow(x,h+20,z),rand(0.94,1.06)];
    });
  }

  // Koridor akses visual selebar 27 m dengan marka menerus dari gerbang.
  function ribbon(name,offset,width,height,hex) {
    patch(name,1,142,(i,j)=>{
      const z=south-j*10;
      return [roadX(z)+offset+(i-0.5)*width,height,z,hex];
    });
  }
  ribbon('gravelShoulder',0,31,Y_DECK+0.013,0x9a967e);
  ribbon('accessHighway',0,27,Y_DECK+0.055,0x686a6e);
  for(const offset of [-13.15,-0.16,0.16,13.15])
    ribbon('edgeLine',offset,0.16,Y_DECK+0.085,abs(offset)<1?0xf4bd4c:0xe0ded2);
  for(let z=-215.5;z>-770;z-=3.6) {
    const yaw=Math.atan((roadX(z+1)-roadX(z-1))/2);
    for(const x of [-9.55,-5.25,5.25,9.55]) box(roadX(z)+x,Y_DECK+0.065,z,0.15,0.019,2/cos(yaw),0xe0ded2,yaw);
  }
  // Pelindung tepi berbatu, rumpun bakau, ketapang dan jajaran palem.
  function crown(x,y,z,r) {
    add('crown',x,y,z,r*rand(0.86,1.23),r*rand(0.63,1),r,tint.set(0x415e46).lerp(color.set(0x829051),clamp(lightness(x,z)*0.75+rand(-0.12,0.29))).getHex(),rng()*PI);
  }
  for (const side of [-1,1]){
    const edge=side<0?east:west;
    for(let i=0;i<580;i++) {
      const x=edge+side*rand(0.1,126),t=rand(-7,11);
      const r=rand(0.5,1.85);
      add('rock',x,t/4,coast(x)-t,r,r*0.9,r*1.1,pick([0x676964,0x8c8372,0x686a6a,0x5c6263]),rand(0,PI),rand(-1,1));
    }
    for(let i=0;i<130;i++){
      const x=edge+side*rand(44,490),z=coast(x)-rand(8,36);
      if(sin(x/22)+sin(x/49)<-0.55)continue;
      crown(x,terrain(x,z)+0.35,z,rand(2,5));
    }
  }
  // 👤 Pohon dibuat jarang (semula 3.850 percobaan letak), tanpa rumah, jalan desa dan kapal hias.
  for (let i=0;i<1100;i++) {
    const x=rand(-880,880),z=rand(-710,60);
    if((x>east-5 && x<west+5 && z>south-6) || coast(x)-z<28 || abs(x-roadX(z))<24 ||
       sin(x/28)+cos(z/35)<-0.62)continue;
    const r=rand(3,8),y=terrain(x,z);
    add('trunk',x,y+r*0.62-3,z,0.68,r*1.55+6,0.68,0x655843);
    crown(x,y+r*1.37,z,r);
    if(i%2===0)crown(x+r*0.48,y+r,z-r*0.4,r*0.78);
    if(i%3===0)crown(x-r*0.57,y+r*0.51,z+r*0.25,r*0.65);
    if(y<=ground+0.04) add('shadow',x,y+0.04,z,r*3.3,1,r*2.85,0x182918);
  }
  for(let z=-224;z>-584;z-=34)for(const sign of [-1,1]){
    const x=roadX(z)+sign*18,h=rand(9,15);
    add('trunk',x,ground+h/2,z,0.4,h,0.4,0x7b6a53);
    for(let i=0;i<11;i++){
      const a=2.4*i;
      add('frond',x,ground+h,z,rand(3.4,5.4),rand(1.6,3.7),1,pick([0x4b643e,0x78854a,0x637947]),a,rand(-0.12,0.12));
    }
  }
  // ❓ asumsi: semak bergerombol di luar pagar, sisakan ruang jalan dan pandangan gerbang.
  for(let i=0;i<45;i++){
    const x=rand(east,west), z=south-rand(0.8,12);
    if(abs(x-gateX)<24 || sin(x/11)+cos(x/7)<-0.56)continue;
    for(let j=0;j<4;j++)crown(x+rand(-3,3),ground+0.44,z+rand(-1,0.6),rand(0.64,1.7));
  }
  const leaf=new THREE.BufferGeometry();
  leaf.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, 0.45,0.23,-0.6, 0.45,0.32,0, 0.45,0.23,0.6, 1,-0.34,0],3));
  leaf.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]);
  leaf.computeVertexNormals();
  const cube=new THREE.BoxGeometry(),stone=new THREE.IcosahedronGeometry(1,0);
  const geometries={rock:stone,crown:trees.geometry,building:cube,shadow:new THREE.PlaneGeometry(1,1).rotateX(-PI/2),trunk:new THREE.CylinderGeometry(0.38,0.5,1,5),frond:leaf};
  const green=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});
  // ❓ asumsi: tampilkan bagian jauh sebagai kelompok ringan. Hanya dua bidang
  // daun pada jarak jauh dan lewati batang, bayangan semu pada jarak jauh.
  const detailGroups=[];
  const materialsByKind = {shadow:shade,frond:green,crown:trees.material};
  for(const [key,{kind,items}] of batches){
    const mesh=new THREE.InstancedMesh(geometries[kind],materialsByKind[kind] ?? solid,items.length);
    mesh.name='coast:'+key;
    items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint))});
    if (kind==='crown' || kind==='trunk' || kind==='shadow') {
      mesh.computeBoundingBox();
      detailGroups.push({mesh,kind,box:mesh.boundingBox});
    }
    group.add(mesh);
  }
  const sparse = trees.geometry.clone();
  sparse.setDrawRange(0,12);
  function updateDetail(camera, level) {
    for (const {mesh,kind,box} of detailGroups) {
      const distance = box.distanceToPoint(camera.position);
      const far = distance > [310,480,680][level];
      if (kind==='crown') mesh.geometry = far ? sparse : trees.geometry;
      else mesh.visible = !far && (kind!=='shadow' || level>0);
    }
  }
  function dispose(){
    const materials=new Set(), buffers=new Set([trees.geometry,sparse]);
    group.traverse(o=>{if(o.isMesh){materials.add(o.material);buffers.add(o.geometry);if(o.isInstancedMesh)o.dispose()}});
    for(const m of materials)if(m!==grass)m.map?.dispose(); // tekstur rumput milik daratan
    for(const item of [...materials,...buffers])item.dispose();
  }
  return {group,updateDetail,dispose,setGrass};
}
