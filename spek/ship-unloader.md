# Spesifikasi Aset: Ship Unloader (`shipUnloader`)

> **Status:** Selesai teknis (`qc-ship-unloader.mjs` 6/6 LULUS, `cek-faceting.mjs U` 0 Major / 0 Minor, `cek-box3.mjs U` 4/4) — menunggu QC visual user
> **Instruksi:** Disusun dari `REF-018` (Vigan NIV, Bühler Portalink, Bruks Siwertell), `pengetahuan/model-domain.md`, `taksonomi.md`, serta geometri kapal `K` & dermaga `D` yang sudah ada. Semua angka berlabel (`📷`, `📐`, `👤`, `❓`). **Belum menulis kode sampai user menyetujui.**
> **Catatan jujur:** brosur publik ketiga pabrikan hampir tidak memuat ukuran. Hanya kapasitas, panjang boom Vigan `28,5 m`, dan daftar komponen yang `📐`. Ukuran lain `❓` dihitung dari kebutuhan menjangkau palka kapal `K` (lihat §2.3).

---

## 1. Identitas & Acuan

- **Kode aset:** `U`
- **ID di kode:** `shipUnloader`
- **Label tampilan:** `Ship unloader (pembongkar kontinu)`
- **Folder:** `src/assets/alat/ship-unloader/` (modular: `index.js`, `gantry.js`, `turret.js`, `boom.js`, `intake.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** — alat bongkar utama kapal *gearless* (Panamax) di video [`👤` lingkup]
- **Kartu referensi:** `REF-018`
- **Tipe (semua, sesuai keputusan user `👤` §61):**
  1. **Pneumatis / penyedot** — acuan **Vigan NIV 600** (`600 TPH`, boom berputar `28,5 m` + pipa teleskopik, gantry rel + gulungan kabel, winch `10 t`) [`📐`]
  2. **Mekanis rantai (*marine leg*)** — acuan **Bühler Portalink** (`440–1.200 TPH`, conveyor rantai tertutup HL-SKT, *intake boot*, kick-in/kick-out) [`📐`]
  3. **Mekanis sekrup** — acuan **Bruks Siwertell rel** (inlet feeder berputar berlawanan, sekrup vertikal + horizontal tertutup, kabin ikut berputar) [`📐`]

## 2. Arah, Ukuran Utama & Jangkauan (`R-SCALE-01`)

### 2.1 Arah sumbu (konvensi §60)
- **`+Z`** laut (arah boom saat bekerja), **`-Z`** darat, **`X`** sepanjang rel dermaga, **`+Y`** atas [`👤`].
- **Titik nol:** tengah antara 2 rel, di permukaan lantai dermaga (`y = 0`) [`👤`].

### 2.2 Ukuran utama (dipakai bersama ketiga tipe)

| Ukuran | Nilai | Label |
|---|---|---|
| Gauge rel (jarak rel laut–darat) | **`12,0 m`** default; opsi **`30,48 m`** (= rel dermaga `D` sekarang) | `❓` / `📐` D |
| Lebar portal arah rel (`X`) | `12,0 m` (jarak as bogie) | `❓` |
| Tinggi bebas kolong portal | `7,5 m` (lewat conveyor dermaga `V` + kendaraan servis) | `❓` |
| Tinggi cincin putar (*slewing ring*) | `11,0 m` | `❓` |
| Tinggi engsel boom | `20,0 m` | `❓` dihitung §2.3 |
| Panjang boom (engsel → ujung) | **`28,5 m`** | `📐` Vigan NIV 600 (dipakai juga untuk 2 tipe lain `❓`) |
| Panjang lengan vertikal | `22,0 m` (+ teleskopik `0..6 m` khusus pneumatis) | `❓` / `📐` "pipa teleskopik" |
| Pipa teleskopik dalam | `13,4 m`; saat memanjang penuh masih `1,4 m` di dalam pipa luar (§198) | `❓` dihitung dari pose terpanjang (`R-KIN-02`) |
| Tinggi total saat parkir | `~34 m` | turunan |
| Kapasitas (label edukasi) | pneumatis `600`, rantai `1.000`, sekrup `1.500` TPH | `📐` rentang pabrikan |

### 2.3 Cek jangkauan terhadap kapal `K` (alasan angka `❓` di atas)
- Lantai dermaga `3,5 m` di atas air (`D`). Bibir *coaming* Panamax saat kosong (*ballast*) ≈ `+10,4 m` dari lantai; dasar palka saat kosong ≈ `-8,8 m` dari lantai [`📐` K].
- Ujung boom horizontal `25,5 m` di depan rel laut → menjangkau tengah palka (`~17,6 m` dari bibir dermaga) sampai sisi jauh dengan bantuan putar & kick-out.
- Luffing `+30°` + kick-in: kepala ambil naik ke `~+12 m` → **lolos di atas coaming** kapal kosong.
- Luffing `-15°`: kepala ambil turun ke `~-9,4 m` → **sampai dasar palka** kapal kosong; pneumatis bisa lebih dalam dengan teleskopik.
- QC wajib membuktikan ini dengan angka (§9).

## 3. Massa Utama & Proporsi (`R-PROP-01`, `R-FORM-02`)

1. **Gantry portal** (`y = 0..11 m`, ±32% tinggi) — 4 kaki kotak meruncing ke atas + balok portal + pengaku diagonal, berdiri di 4 bogie rel; kolong terbuka untuk conveyor dermaga [`📐`/`❓`].
2. **Turret berputar** (`y = 11..20 m`) — rumah mesin/listrik, pemberat belakang (`-Z`), A-frame/menara engsel boom, kabin operator [`📐`].
3. **Boom** (`28,5 m`) — rangka/kotak dengan jalur muatan tertutup di dalamnya + *walkway* berpagar di sisinya; diangkat 2 silinder hidrolik luffing [`📐`/`❓`].
4. **Lengan vertikal + kepala ambil** (`22 m`) — tergantung di engsel ujung boom; bentuk kepala beda per tipe [`📐`].
5. **Khusus pneumatis:** tabung penerima-filter besar (silinder + kerucut bawah) + airlock + rumah turbo blower + cerobong peredam di atas portal [`📐` Vigan].

## 4. Daftar Bagian (`R-ORDER-01` Alat Berat: rel/bogie → rangka bawah → sendi gerak → turret/boom → alat ujung → akses & detail)

| ID kode | Label Indonesia | Bentuk asli | Ditopang oleh (`R-MATE-01`) | Material | Label |
|---|---|---|---|---|---|
| `travelBogie` (×4) | Bogie roda rel | Balok penyeimbang + 2 roda baja ber-flens per bogie + motor jalan + bumper karet + jepit badai (*rail clamp*) | Roda duduk di kepala rel `y = 0` | `darkSteel`, `steel`, `rubber` | `📐` "rail-mounted traveling gear" / `❓` jumlah roda |
| `portalLeg` (×4) | Kaki portal | Kotak baja meruncing (*loft*) + pelat kaki + gusset | Di atas `travelBogie` (pin engsel bogie) | cat badan | `❓` |
| `portalBeam` | Balok portal & pengaku | Balok kotak arah X & Z + bracing pipa | Mengikat 4 kaki | cat badan | `❓` |
| `cableReel` | Gulungan kabel listrik | Drum besar + pelindung + kabel turun ke saluran kabel dermaga | Konsol di kaki sisi darat | `darkSteel`, `rubber` | `📐` Vigan "cable reeling drums" |
| `slewingRing` | Cincin putar | Cincin bergigi (*lathe*) + baut | Di puncak `portalBeam` | `steel` | `📐` "swiveling top" |
| `turretDeck` | Lantai & rumah turret | Pelat lantai + rumah mesin/listrik berpintu & kisi ventilasi + pemberat belakang | Di atas `slewingRing` | cat badan, `darkSteel` | `📐` rumah listrik ber-AC |
| `boomTower` | Menara engsel boom | A-frame kotak + pin engsel | Di atas `turretDeck` sisi `+Z` | cat badan | `❓` |
| `operatorCab` | Kabin operator | Kotak berkaca miring depan + wiper + pagar + tangga | Pneumatis/rantai: di turret; **sekrup: di lengan sejajar boom** | cat badan, kaca | `📐` |
| `luffCylinder` (×2) | Silinder angkat boom | Tabung + batang krom, pin di kedua ujung | Turret ↔ bawah boom | `steel`, krom | `📐` "hydraulic" / `❓` |
| `boom` | Boom | Kotak/rangka + jalur muatan tertutup + walkway grating berpagar 1,1 m | Pin di `boomTower` | cat badan, `grating`, kuning | `📐` |
| `auxHoist` | Hoist bantu | Winch + tali + kait, untuk menurunkan bulldozer kecil ke palka | Troli di bawah boom | `darkSteel`, `steel` | `📐` winch 10 t (Vigan) / hoist (Siwertell) |
| `verticalArm` | Lengan vertikal | **Pneumatis:** pipa + siku "Vigan elbow" + pipa teleskopik; **Rantai:** kotak casing rantai tertutup; **Sekrup:** tabung bundar ber-flens + bantalan antara | Pin engsel ujung boom (kick-in/out) | galvanis / cat badan | `📐` |
| `intakeHead` | Kepala ambil | **Pneumatis:** nosel hisap kerucut + cincin udara; **Rantai:** *intake boot* terbuka bergigi rantai; **Sekrup:** inlet feeder 2 baling berputar berlawanan | Ujung bawah `verticalArm` | `steel`, `darkSteel` | `📐` |
| `transferChute` | Chute buang ke conveyor | Corong tertutup dari turret turun lewat tengah portal ke conveyor dermaga + rok karet | Digantung di `portalBeam` | `darkSteel`, `rubber` | `📐` "vertical discharge chute" |
| `filterReceiver` | Tabung filter (pneumatis) | Silinder besar + kerucut bawah + tutup kubah + pintu servis | Di atas portal sisi darat | cat badan | `📐` Vigan |
| `airlock` | Katup putar airlock (pneumatis) | Rumah silinder + motor | Di bawah kerucut `filterReceiver` | `darkSteel` | `📐` |
| `blowerHouse` | Rumah turbo blower (pneumatis) | Rumah berkisi + cerobong peredam + pipa udara ke filter | Lantai portal | cat badan, `steel` | `📐` |
| `access` | Tangga, bordes & pagar | Tangga miring di kaki portal, bordes turret, pagar 1,1 m + gerbang | Menempel kaki/turret (`R-MATE-02`) | `grating`, kuning | `📐` umum |
| `detailKit` | Detail kecil | Lampu sorot bawah boom, lampu putar, anemometer, rambu, kotak listrik, baut flens | Menempel bagian induk | campur | `📐` umum / `❓` |

**Detail usulan untuk dicoret/disetujui (`R-DETAIL-01`, `penanda-nyata.md`):** baut flens di pipa/tabung (`📐`), garis panel & las di boom (`❓`), jepit badai rel + bumper (`📐`), pagar & walkway sepanjang boom (`📐`), lampu sorot ke palka (`❓`), anemometer di puncak (`📐` umum crane), pintu servis rumah mesin + kisi ventilasi (`📐`), gigi cincin putar terlihat (`❓`), kabel listrik terayun dari gulungan (`📐`).

## 5. Palet (`R-LOOK-01`)

| Peran | Hex / roughness | Bagian | Label |
|---|---|---|---|
| Badan utama | `#e9e6dc` putih krem, r 0,55 | portal, turret, boom, filter | `❓` (pabrikan beragam) |
| Rangka gelap | `#34373b`, r 0,6 | bogie, cincin, chute, airlock | `📐` konsisten aset lain |
| Pipa galvanis | `#bcc4cc`, r 0,4 | pipa pneumatis, tabung sekrup | `📐` |
| Aksen keselamatan | `#dfa60c` | pagar, tangga, bumper, pinggir kaki | `📐` |
| Biji | gandum `#d4a84f` / jagung `#e2b63b` | aliran di chute & sekitar kepala | `👤` |

## 6. Parameter (`R-PARAM-01`)

- **`unloaderType`** (`Tipe`): `'pneumatic'` (default) | `'chainLeg'` | `'screw'` — varian nyata, beda jelas di bentuk [`👤`/`📐`].
- **`railGauge`** (`Gauge rel`): `12` (default) | `30.48` (pas rel dermaga `D`) — varian nyata [`❓`/`📐`].
- **`cargoType`** (`Jenis biji`): `'Gandum'` | `'Jagung'` [`👤`].
- **`showCargo`** (`Tampilkan aliran biji`): `true` | `false`.
- **Konstanta:** panjang boom, tinggi engsel, panjang lengan, tinggi kolong.
- **Turunan:** posisi kaki dari gauge, panjang chute dari tinggi portal, panjang kabel dari posisi jalan.

**Preset:** `Vigan NIV 600 · Pneumatis (Gandum)` (default), `Bühler Portalink 1000 · Rantai (Jagung)`, `Siwertell Rel 1500 · Sekrup (Gandum)`, `Pneumatis · Rel Dermaga 30,48 m`.

## 7. Joint & Gerak (`R-KIN-01`)

| ID | Label | Jenis | Pivot | Batas | Kecepatan nyata | Label |
|---|---|---|---|---|---|---|
| `travel` | Jalan di rel | `pos` X | root | `-20 .. +20 m` | `~0,5 m/dtk` | `❓` |
| `slew` | Putar turret | `rot` Y | pusat cincin putar | `-120° .. +120°` (0 = ke laut) | `~0,5 rpm` | `❓` |
| `luff` | Angkat-turun boom | `rot` X | pin `boomTower` | `-15° .. +30°` | `~1°/dtk` | `❓` |
| `armKick` | Kick-in / kick-out lengan | `rot` X | pin ujung boom | `-15° .. +20°` dari tegak (lengan dijaga tegak otomatis saat luff, lalu ditambah nilai ini) | `~1°/dtk` | `📐` Portalink |
| `armTelescope` | Pipa teleskopik (pneumatis) | `pos` Y | dalam pipa vertikal | `0 .. 6 m` | `~0,3 m/dtk` | `📐`/`❓` |
| `intakeRun` | Jalan kepala ambil | `fn` | — | `0 .. 1` (putar feeder/rantai, getar nosel) | — | `📐` |
| `cargoFlow` | Aliran biji | `fn` | — | `0 .. 1` (biji turun di chute buang) | — | `👤` |
| `auxHoist` | Hoist bantu | `pos` Y | troli bawah boom | `0 .. 25 m` tali | — | `📐` |
| `cableReel` | Gulungan kabel | `fn` | as drum | ikut `travel` | — | `📐` |

**`demo(t)`:** parkir (boom ke arah rel `slew 90°`, `luff +30°`) → putar ke laut → turunkan boom & lengan ke palka → kepala ambil jalan + biji mengalir di chute → angkat → kembali parkir. Gerak 2 fase: tidak turun sebelum lengan lolos coaming (`R-KIN-02`).

## 8. Socket (`model-domain.md`)

| Nama | Tipe | Posisi | Pasangan |
|---|---|---|---|
| `railContactSea` / `railContactLand` | `rail_track` | bawah roda, `z = ±gauge/2` | `D` (`seaRail`, `landRail`) |
| `intakeHead` | `hatch_opening` | ujung bawah kepala ambil | `K` (`hold_1..N`) |
| `outChute` | `grain_drop` | mulut bawah `transferChute` | `V` (`feedIn`) |
| `auxHook` | — | kait hoist | alat palka (nanti) |

## 9. Fitur Wajib untuk QC

- [ ] Siluet langsung dikenali: portal + boom panjang + lengan vertikal menggantung; 3 tipe beda jelas dari jauh (tabung filter besar / casing rantai kotak / tabung sekrup bundar + feeder).
- [ ] Jalur muatan tertutup tanpa celah dari kepala ambil sampai `outChute` (`R-MESH-01`).
- [ ] **Jangkauan (angka, dengan `K` Panamax/Supramax/Handysize kosong & penuh):** kepala ambil masuk tengah palka, lolos coaming saat naik, sampai dasar palka saat kosong.
- [ ] Pairwise (`R-COLL-02/03`): boom vs turret/portal di `luff -15°`; lengan vs kaki portal di semua `slew`; kabin sekrup vs boom; silinder luff tetap tersambung di kedua pin di semua pose.
- [ ] Roda tepat di kepala rel; `railGauge 30,48` cocok dengan socket `D`.
- [ ] Pose min/tengah/maks untuk `slew`, `luff`, `armKick`, `armTelescope`; `cek-faceting U` `0` Major.
- [ ] Anggaran: `≤ 150.000` segitiga, `≤ 150` mesh per tipe.

## 10. Asumsi Terbuka (`❓`) & Pertanyaan

1. `❓` **Gauge default `12 m`** (portal khas grain unloader) vs **`30,48 m`** (rel crane yang sudah ada di dermaga `D`). Keduanya disediakan; mana yang jadi default?
2. `❓` **Satu panjang boom `28,5 m`** untuk ketiga tipe (hanya Vigan yang tertulis), agar mudah dibandingkan.
3. `❓` **Warna badan putih krem** untuk semua tipe (tidak meniru warna merek).
4. `❓` **Kabin sekrup ikut di lengan** (sesuai Siwertell), tipe lain di turret.
5. `❓` Aliran biji ditampilkan hanya di chute buang (bukan di dalam pipa tertutup). **Catatan bangun:** butiran di sekitar kepala ambil *tidak* dibuat, karena tanpa kapal di viewer butiran itu akan melayang di udara (`R-MATE-01`); akan ditambahkan saat adegan bongkar dengan kapal `K`.
6. `❓` **Interlock kick-in (ditambahkan saat QC):** sudut lengan terhadap boom (luff − kick) dibatasi ≤ `35°`. Tanpa batas ini, pose ekstrem `luff +30°` + `kick −15°` membuat lengan menyentuh girder boom. Jangkauan palka tetap 100% (QC).

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui (10 Des 2026, semua asumsi default)`
