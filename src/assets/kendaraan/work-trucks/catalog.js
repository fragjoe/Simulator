// 👤 §209–211. ❓ Kombinasi sasis dan peralatan untuk demonstrasi Studio.
export const bulk = {
  siloTank: ['Truk silo pneumatik', true],
  walkingFloor: ['Trailer lantai bergerak', true],
  sideTipper: ['Trailer jungkit samping', true],
  endDump: ['Trailer jungkit belakang', true],
  highSide: ['Bak tinggi berterpal', false],
  feedAuger: ['Truk pakan ulir', false],
  scrap: ['Bak besi tua', false],
};
export const freight = {
  stake: ['Tiang lepas · besi beton', false],
  pipe: ['Pengangkut pipa', true],
  longBeam: ['Dek panjang · balok H', true],
  plate: ['Dek berat · pelat baja', true],
  coil: ['Dudukan gulungan baja', true],
  wing: ['Boks sayap hidraulis', false],
  curtain: ['Trailer tirai geser', true],
  boxLift: ['Boks dengan platform angkat', false],
  iso20: ['Sasis kontainer 20 kaki', true],
  iso40: ['Sasis kontainer 40 kaki', true],
  knuckle: ['Crane lipat', false],
  telescope: ['Crane teleskopik', false],
  lowbed: ['Dek rendah dengan ramp', true],
  dolly: ['Dolly pengangkut tiang pancang', true],
  wireMesh: ['Tronton · jaring baja', false],
  wireRod: ['Trailer · gulungan kawat', true],
  sheetPile: ['Trailer · turap baja', true],
  angle: ['Tronton · besi siku', false],
  channel: ['Tronton · kanal C', false],
  hollow: ['Tronton · pipa kotak', false],
  extend: ['Trailer teleskopik', true],
};
export const choices = list => Object.fromEntries(Object.entries(list).map(([id,[title]])=>[title,id]));
export const variants = list => Object.fromEntries(Object.entries(list).map(([id,[title,semi]])=>
  [title, list===bulk ? {truckType:id,showCargo:true,cargoType:'Gandum',cabColor:semi?'Putih':'Biru'}
    : {preset:id,cabColor:semi?'Putih':'Biru',showSideRails:false,cargoKind:'karung50kg'}]));

// 📐 §213 CIMC Indonesia (EVOSCEND), ukuran luar, penempatan kingpin dan gandar.
// ❓ Tinggi dudukan diambil 30 mm di bawah puncak pengunci. Traktor pendek ilustratif.
const skeleton = {
  iso20: {length:7.165,width:2.49,height:1.656, pin:.4, fifth:1.254, axles:[4.6,5.91]},
  iso40: {length:12.25,width:2.48,height:1.50, pin:.8, fifth:1.29, axles:[7.2,8.51,9.82]},
};

// 📐 Mitra Baja Trans 8,3 m / 12 m dan Astra UD 9,3 m. ❓ Pilihan bodi,
// letak roda, julur dan panjang lainnya perkiraan khusus demo, bukan data homologasi.
const lengths = {
  stake:8.3, wireMesh:8.3, hollow:8.3, angle:8.3, channel:8.3,
  pipe:12, longBeam:12, plate:12, coil:12, wireRod:12, sheetPile:12,
  wing:9.3, curtain:12, boxLift:7.2, knuckle:7.2, telescope:8.3,
  highSide:8.3, scrap:7.2, feedAuger:7.2, walkingFloor:13.6, siloTank:11.8,
  endDump:10.8, sideTipper:10.8, extend:12, dolly:13.6, lowbed:13.6,
};

export function workSpec(id, specs) {
  const semi=(bulk[id]??freight[id])[1];
  const base=semi?specs.semiTrailer40ft:specs.rigid6x4;
  const iso=skeleton[id];
  const length=iso?.length??lengths[id];
  const delta=length-(base.deckX1-base.deckX0);
  const shift=iso?1.04:0;
  const fifthX=base.fifthX+shift;
  const deckX1=iso?fifthX+iso.pin:base.deckX1;
  const deckX0=deckX1-length;
  const spec={...base,workBody:id,deckX0,deckX1,fifthX,
    totalLength:base.totalLength+base.deckX0-deckX0,
    chassisX0:base.chassisX0+(semi?shift:-delta),
    rearAxles:base.rearAxles.map(x=>x+(semi?shift:-delta*.78))};
  if(iso)Object.assign(spec,{bodyW:iso.width,deckW:iso.width,deckHeight:iso.height-.03,
    fifthY:iso.fifth,trailerAxles:iso.axles.map(offset=>fifthX-offset)});
  else if(semi)spec.trailerAxles=base.trailerAxles.map(x=>x-delta);
  // Pusat kendaraan tetap di x=0 saat panjang bodi berubah.
  const offset=(deckX0+base.totalLength/2)/2;
  for(const key of ['deckX0','deckX1','chassisX0','chassisX1','cabX0','cabX1','frontAxleX'])spec[key]-=offset;
  spec.rearAxles=spec.rearAxles.map(x=>x-offset);
  if(semi){
    spec.fifthX-=offset;
    spec.trailerAxles=spec.trailerAxles.map(x=>x-offset);
  }
  return spec;
}
