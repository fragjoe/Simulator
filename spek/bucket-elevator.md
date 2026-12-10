# Spesifikasi Aset: Bucket Elevator (`bucketElevator`)

> **Status:** Selesai teknis (`qc-bucket-elevator.mjs` 5/5 LULUS, `cek-faceting.mjs E` 0 Major / 0 Minor) — menunggu QC visual user  
> **Instruksi:** Disusun dari `REF-017` (**Bühler RGEL/AHEL**, **AGI Sweet/York**, **Chief Agri** `500–1.000 TPH`, standar keselamatan debu **NFPA 61** `📐`), `pengetahuan/model-domain.md`, serta keselarasan elevasi `V` Conveyor (`1,20 m`) & `S` Silo (`16,5–25,1 m` `👤`). Semua angka dan keputusan berlabel (`📷`, `📐`, `👤`, `❓`). **Belum mulai menulis kode sampai user menyetujui.**

---

## 1. Identitas & Acuan

- **Kode aset (1 huruf):** `E`
- **ID di kode:** `bucketElevator`
- **Label tampilan (ID):** `Bucket elevator`
- **Kategori folder:** `src/assets/angkut/bucket-elevator/` (modular: `index.js`, `tower.js`, `casing.js`, `mechanisms.js`)
- **Status detail (`R-DETAIL-01`):** **Hero** (menara angkat vertikal kunci penghubung jalur bawah ke puncak deretan `S` Silo & galeri `V` Conveyor) [`👤`]
- **Kartu referensi:** `REF-017`
- **Model / merek acuan (`📐`):** **Bühler RGEL/AHEL & AGI Sweet / Chief Agri Commercial Grain Leg (`500–1.000 TPH`) + NFPA 61** [`📐`]

---

## 2. Arah Depan & Ukuran Utama (Satu Sumber Kebenaran — `R-SCALE-01`)

- **Konvensi sumbu (selaras `V` Conveyor, `S` Silo & `model-domain.md` [`👤`]):**
  - **`+X`:** sisi saluran naik (*up-leg*) & arah corong buang atas (`headOut`).
  - **`-X`:** sisi saluran turun (*down-leg*) & corong masuk bawah (`bootIn`).
  - **`+Z`:** sisi depan pengamatan Viewer (kaca intip multi-titik, pintu inspeksi berengsel, motor & pelindung sabuk kuning) [`❓`].
  - **`-Z`:** sisi panel pelepas ledakan (mengarah aman keluar) & tangga vertikal berkurung pada menara penopang [`❓`].
  - **`+Y`:** ke atas; **`y = 0`** tepat di alas pondasi beton.
- **Ukuran utama per kelas tinggi (`R-PROP-01`):**

| Dimensi Utama | **Rendah (`18 m`)** | **Sedang (`24 m`, default)** | **Tinggi (`30 m`)** | Kecocokan `S` Silo & `V` Conveyor |
|---|---|---|---|---|
| Tinggi total puncak tudung | **`~18,4 m`** | **`~24,4 m`** | **`~30,4 m`** | Menara langsing khas terminal biji-bijian [`📐`] |
| Elevasi `bootIn` (corong masuk bawah) | **`1,20 m`** | **`1,20 m`** | **`1,20 m`** | Pas dengan `S` Silo `bottomOutlet` & `V` Conveyor [`👤`] |
| Elevasi `headOut` (corong buang atas) | **`~16,2 m`** | **`~22,2 m`** | **`~28,2 m`** | Di atas `S` Silo `roofInlet` (`16,5 / 20,4 / 25,1 m`) [`📐`] |
| Penampang pipa kaki kembar (`up` & `down`) | `2 × (0,54 × 0,68 m)` | `2 × (0,54 × 0,68 m)` | `2 × (0,54 × 0,68 m)` | Acuan Bühler/Chief `500–1.000 TPH` [`📐`] |
| Tapak menara penopang (`supportTower`) | `3,2 × 3,2 m` | `3,2 × 3,2 m` | `3,6 × 3,6 m` | Tiang H-beam + pengaku silang X [`📐`/`❓`] |

- **Titik nol (`origin`):** pusat tapak pada permukaan lantai `(0, 0, 0)` [`👤`].

---

## 3. Massa Utama, Proporsi Sub-Zona & Sudut Khas (`R-PROP-01`, `R-FORM-02`)

1. **Sub-zona Pondasi & Kotak Boot Bawah (`y = 0 .. 2,2 m`):** pelat pondasi beton bertingkat di `y = 0`, kotak *boot* baja tebal, **corong terima `bootIn` di sisi `-X` (`y = 1,20 m`)** ber-flens & rok karet, puli bawah bersirip (*self-cleaning winged pulley*), bantalan luar *pillow block*, mekanisme **pengencang ulir (`takeUpTension`)**, serta pintu pembersih *boot*.
2. **Sub-zona Menara Penopang & Akses (`y = 0 .. headY`, opsional `supportTower`):** 4 tiang H-beam (`ibeam`) + balok horizontal + pengaku silang X (`pipeBetween`) + `gussetPlate`, **bordes istirahat kisi baja (`M.grating`)** tiap `~7 m`, **platform servis kepala (`3,4 × 3,4 m`)** berpagar `1,1 m` dengan bukaan gerbang resmi, serta **tangga vertikal berkurung (`createLadder` + cincin + 3 batang vertikal)** menerus dari `y = 0` ke platform kepala (`R-MATE-02`).
3. **Sub-zona Kaki Saluran Kembar (`upLeg` `+X` & `downLeg` `-X`):** dua saluran kotak galvanis ber-flens baut tiap `2,5 m`, **panel pelepas ledakan NFPA 61** ber-tudung pengarah tiap `~6 m` (di sisi `-Z`), **kaca intip berlubang fisik (`sightWindow`, `4–6` titik)** & **pintu inspeksi berengsel (`inspectionHatch` `0°..95°`)** di sisi `+Z` yang memperlihatkan **sabuk karet + deretan ember HDPE/baja (`InstancedMesh`) berisi biji gandum/jagung bergerak naik di `upLeg` dan turun terbalik di `downLeg`**!
4. **Sub-zona Stasiun Kepala & Katup Pengalih (`headSection`):** tudung kepala lengkung (`extrude` `smoothCreased`) membungkus puli kepala `Ø 1,0 m` + bantalan luar + kaca intip pipi kepala, konsol **motor listrik bersirip + *gearbox* + pelindung sabuk kuning (`M.safetyYel`)**, panel kontrol + lampu status, serta **corong buang atas + katup pengalih 2 arah (`Y-diverter`, joint `diverterValve`)** dengan 2 cabang corong miring (`45°`) & aliran tuang biji (`dischargePour`, parkir `scale 0,01` saat off `R-SCALE-01`).

---

## 4. Daftar Bagian, Penopang (*Tectonics*), Bentuk, Material & Bevel (`R-ORDER-01`)

> **Urutan susun & bangun (`R-ORDER-01`, Alat Berat/Menara):** (1) pondasi beton `y = 0` → (2) menara H-beam & pengaku X → (3) kotak boot, kaki saluran kembar berlubang fisik & tudung kepala → (4) engsel & gerak (`beltRun`, `inspectionHatch`, `diverterValve`, `takeUpTension`, `cargoFlow`) → (5) motor/gearbox, panel ledakan, platform servis & tangga berkurung.

| ID Kode (`camelCase`) | Label Indonesia | Bentuk asli (`R-FORM-01`, `R-SMOOTH-01`) | Menempel / ditopang oleh (`R-MATE-01`, `R-MATE-02`) | Material (`R-MAT-01`) | Bevel | Label |
|---|---|---|---|---|---|---|
| `elevatorFoundation` | Pondasi beton menara | Pelat beton + 4 tapak angkur + baut (`createAnchorBolt`) | Menapak tepat `y = 0` | `M.concrete`, `M.steel` | `concrete` | `📐` |
| `supportTower` | Menara penopang H-beam | 4 tiang `ibeam` + balok horizontal + pengaku silang X (`pipeBetween`) + `gussetPlate` + bordes `M.grating` | Duduk di atas `elevatorFoundation`, mengikat kaki saluran tiap `6 m` | `M.darkSteel`, `M.grating` | `structural` | `📐` |
| `bootSection` & `bootInlet` | Kotak boot & corong masuk | Kotak baja tebal + corong masuk miring berflens & rok karet (`bootIn` `y = 1,20 m`) + rel *take-up* | Duduk rapat di atas `elevatorFoundation` | `M.darkSteel`, `M.rubber`, `M.steel` | `steel` | `📐`/`👤` |
| `elevatorLegs` | Kaki saluran kembar (`up` & `down`) | 2 saluran vertikal berongga ber-flens tiap `2,5 m` + lubang fisik kaca intip & pintu inspeksi (`R-MESH-01`) | Duduk di atas `bootSection`, diikat klem baja ke `supportTower` | Galvanis `paintedPlate` (`#bcc4cc`), `M.steel` | `plate` | `📐` |
| `explosionVent` | Panel pelepas ledakan NFPA 61 | Bingkai baut + pelat kuning keselamatan + tudung pengarah miring | Dibaut di sisi aman kaki saluran tiap `~6 m` & punggung `headHood` | `M.steel`, `M.safetyYel`, `M.darkSteel` | `plate` | `📐` |
| `headHood` & `driveAssembly` | Tudung kepala & motor penggerak | Tudung lengkung `extrude` + *pillow block* luar + motor bersirip + *gearbox* + pelindung sabuk kuning + lampu status | Duduk di puncak `elevatorLegs` & ditopang `headPlatform` | Galvanis `paintedPlate`, `M.darkSteel`, `M.safetyYel` | `steel` | `📐` |
| `diverterChute` *(joint)* | Corong buang & katup pengalih 2 arah | Corong miring + kotak *Y-diverter* + bilah pengalih + aktuator + 2 cabang keluar (`45°`) + aliran tuang biji `dischargePour` | Dibaut di mulut buang `+X` `headHood` | `M.darkSteel`, `M.steel`, `M.rubber` | `plate` | `📐`/`❓` |
| `elevatorBuckets` *(joint `beltRun`)* | Sabuk & ember biji bergerak | Puli kepala `Ø 1,0 m` + puli boot bersirip `Ø 0,76 m` + sabuk karet + `InstancedMesh` ember berisi biji (naik di `upLeg`, turun terbalik di `downLeg`) | Berjalan di dalam rongga `elevatorLegs` & `bootSection` | `M.rubber`, `M.uhmw`/oranye, `grainMat` | — | `📐` |
| `inspectionHatch` & `sightWindow` | Pintu inspeksi & kaca intip | 2 pintu berengsel (`0°..95°`) + 4–6 kaca intip berbingkai karet/baja (`R-ART-01`, `R-MESH-01`) | Terpasang pada lubang fisik sisi `+Z` `elevatorLegs` & `headHood` | `paintedPlate`, `M.darkSteel`, `glass` | `plate` | `📐`/`👤` |
| `headPlatform` & `towerLadder` | Platform servis & tangga berkurung | Lantai `M.grating` + pagar `1,1 m` berbukaan gerbang + `createLadder` + cincin sangkar + 3 batang vertikal | Menapak `y = 0` & tersambung rapat ke `supportTower` (`gap ≤ 0,08 m`) | `M.grating`, `M.safetyYel`, `M.darkSteel` | `steel` | `📐` |

---

## 5. Parameter & Preset (`R-PARAM-01`)

### Parameter
1. **`heightClass`** (`Tinggi menara`): `'18 m'` | `'24 m'` *(default — cocok `S` Silo 18 m)* | `'30 m'` *(cocok `S` Silo 24 m)* [`📐`/`👤`].
2. **`supportTower`** (`Menara rangka penopang`): `true` *(default — mandiri)* | `false` *(hanya leg + platform puncak untuk dipasang menempel gedung/silo)* [`📐`].
3. **`diverterMode`** (`Cabang buang atas`): `'twoWay'` *(default — katup pengalih 2 arah Y-diverter)* | `'single'` *(corong tunggal 1 arah)* [`❓`].
4. **`cargoType`** (`Jenis biji curah`): `'Gandum'` *(default)* | `'Jagung'` [`👤`].
5. **`showCargo`** (`Tampilkan biji di ember`): `true` *(default)* | `false` [`👤`].

### Preset Referensi
1. **`Bucket Elevator 24 m + Menara (Cocok Silo 18 m · Gandum)`** *(default)* (`24 m`, `supportTower: true`, `twoWay`, `Gandum`) [`📐`]
2. **`Bucket Elevator 30 m + Menara (Cocok Silo 24 m · Jagung)`** (`30 m`, `supportTower: true`, `twoWay`, `Jagung`) [`📐`]
3. **`Bucket Elevator 18 m (Cocok Silo Corong · Gandum)`** (`18 m`, `supportTower: true`, `single`, `Gandum`) [`📐`]
4. **`Bucket Elevator 24 m Tanpa Menara (Tempel Silo · QC Ember)`** (`24 m`, `supportTower: false`, `twoWay`, `Gandum`) [`📐`]

---

## 6. *Joint* & *Socket* (`R-KIN-01`, `model-domain.md`)

- **Joints:** `beltRun` (`0..1`, putar puli kepala/boot & gerakkan ember naik-turun + isi biji), `inspectionHatch` (`0°..95°`, buka 2 pintu inspeksi pada *up-leg* & *boot*), `diverterValve` (`0..1`, alihkan tuas katup *Y-diverter* antara cabang kiri/kanan + pindahkan aliran tuang biji), `cargoFlow` (`0..1`), `takeUpTension` (`0..0,20 m`, geser bantalan *boot* di rel pemandu `R-KIN-02`), `statusBeacon` (`0..1`).
- **Sockets (`model-domain.md`):**
  - `bootIn` (`grain_intake`) di mulut corong masuk bawah (`y = 1,20 m`, sisi `-X`) → pasangan `V` Conveyor (`dischargeOut`) / `S` Silo (`bottomOutlet`).
  - `headOut` (`grain_drop`) di ujung corong buang atas (`+X`) → pasangan `V` Conveyor (`feedIn`) / `S` Silo (`roofInlet`).
  - `headOutAlt` (`grain_drop`, khusus `twoWay`) di cabang kedua *Y-diverter*.

---

## 7. Anggaran Performa & Asumsi Terbuka (`❓`)

- **Target performa:** `≤ 120.000` segitiga (target `~35k–65k`), `≤ 120` mesh (`InstancedMesh` untuk puluhan ember + biji di dalam ember, baut, & *mergeStaticByMaterial`), `cek-faceting.mjs E` `0` Major, `0` Minor.
- **Asumsi `❓` yang perlu dikonfirmasi:**
  1. **`❓` Default 2 arah (`Y-diverter`):** cabang buang atas memakai katup pengalih 2 arah supaya bisa menunjukkan peralihan aliran biji antar-silo/conveyor di video edukasi (sementara 1 arah tersedia di opsi `single`).
  2. **`❓` Tinggi default `24 m`** agar langsung proporsional dengan default `S` Silo Dasar Datar `18 m` (`roofInlet 20,36 m`).

---

- **Persetujuan user untuk mulai bangun:** `[x] Disetujui`
