# Konvensi Penamaan & Kode QC

## 1. Bahasa di Kode vs Tampilan

- **ID kode (nama mesh, parameter, joint, socket, nama fungsi):** wajib **bahasa Inggris** (`camelCase`, misalnya `rightDoor`, `lockRod`, `hingePivot`).
  - *Status saat ini:* seluruh aset (termasuk 5 aset awal `container`, `bollard`, `fender`, `quay`, `breakwater` sejak Langkah 4) sudah memakai ID bahasa Inggris.
- **Label tampilan (UI viewer & rilis):** **bahasa Indonesia sederhana**. Untuk versi rilis nanti, gunakan nama umum *part* yang dipakai di lapangan.
- **Aturan simpan dari preview:** label tampilan dan nilai parameter boleh disimpan dari antarmuka preview; **ID kode tidak boleh diubah dari preview**.

## 2. Kode Aset (1–2 Huruf Kapital)

Setiap aset yang didaftarkan di `REGISTRY` (`src/viewer/viewer.js`) memiliki kode 1 atau 2 huruf kapital (aset awal memakai 1 huruf; aset tambahan sejak Batch A memakai 2 huruf agar tetap singkat dan bebas bentrok):

| Kode | Aset | Kategori folder |
|---|---|---|
| `C` | Container (*peti kemas*) | `muatan/container` |
| `B` | Bollard (*tonggak tambat*) | `tambat/bollard` |
| `F` | Fender (*bantalan dermaga*) | `tambat/fender` |
| `D` | Quay (*dermaga*) | `infrastruktur/quay` |
| `P` | Breakwater (*pemecah ombak*) | `infrastruktur/breakwater` |
| `K` | Bulk Carrier (*kapal curah*) | `kapal/bulk-carrier` |
| `N` | Barge (*tongkang curah*, aset terpisah dari `K` sejak §95) | `kapal/barge` |
| `A` | Tugboat (*kapal tunda* penarik tongkang, §100) | `kapal/tugboat` |
| `G` | Grab Crane (*derek capit*) | `alat/grab-crane` |
| `H` | Eco-Hopper (*corong anti-debu*) | `alat/eco-hopper` |
| `U` | Ship Unloader (*pembongkar kontinu*) | `alat/ship-unloader` |
| `L` | Shiploader (*pemuat dermaga*) | `alat/shiploader` |
| `V` | Enclosed Conveyor (*conveyor tertutup*) | `angkut/enclosed-conveyor` |
| `E` | Bucket Elevator (*lift ember vertikal*) | `angkut/bucket-elevator` |
| `S` | Grain Silo / Flat Storage (*silo & gudang*) | `simpan/grain-silo` |
| `T` | Bulk Truck (*truk curah*) | `kendaraan/bulk-truck` |
| `W` | Weighbridge (*jembatan timbang*) | `infrastruktur/weighbridge` |
| `X` | Transfer Tower (*menara transfer conveyor*, §101) | `angkut/transfer-tower` |
| `M` | High-Mast Light (*tiang lampu sorot pelabuhan*, §101) | `properti/high-mast-light` |
| `R` | Rail Buffer (*bumper ujung rel dermaga*, §101) | `properti/rail-buffer` |
| `RP` | Receiving Pit (*lubang bongkar truk curah*) | `angkut/receiving-pit` |
| `WL` | Wheel Loader (*wheel loader curah*) | `kendaraan/wheel-loader` |
| `GP` | Grain Probe (*pos uji sampel truk*) | `alat/grain-probe` |
| `GH` | Gatehouse (*gerbang, pos & pagar terminal*) | `properti/gatehouse` |
| `CB` | Control Building (*gedung kontrol terminal 2 lantai*) | `infrastruktur/control-building` |
| `BU` | Bagging Unit (*mobile bagging unit*) | `alat/bagging-unit` |
| `FC` | Floating Crane (*floating crane ponton*) | `kapal/floating-crane` |
| `FL` | Forklift (*forklift pelabuhan*) | `kendaraan/forklift` |
| `FT` | Flatbed Truck (*truk flatbed & palet karung*) | `kendaraan/flatbed-truck` |
| `NB` | Nav Buoy (*pelampung alur navigasi*) | `tambat/nav-buoy` |
| `PB` | Pilot Boat (*kapal pandu*) | `kapal/pilot-boat` |
| `HT` | Harbor Tug (*kapal tunda pelabuhan ASD*) | `kapal/harbor-tug` |
| `JV` | Kapal Tanker Jahre Viking | `kapal/jahre-viking` |
| `VT` | VTS Tower (*menara radar VTS*) | `infrastruktur/vts-tower` |
| `MS` | Material Stack (*tumpukan material & palet muatan*) | `muatan/material-stack` |
| `WH` | Logistics Warehouse (*gudang logistik, cross-dock & cold store*) | `simpan/logistics-warehouse` |
| `OB` | Port Office (*gedung kantor & staf pelabuhan 4 tipe + parkir*) | `infrastruktur/port-office` |
| `TR` | Port Vegetation (*6 jenis tumbuhan & pohon jalan/kantor + pot/planter*) | `properti/port-vegetation` |
| `PD` | Port Decor (*17 variasi dekorasi jalan, cone/barikade, K3 & fasilitas kantor*) | `properti/port-decor` |
| `SW` | Sidewalk (*trotoar & kanstin jalan 4 bentuk + guiding block, drainase & pohon*) | `infrastruktur/sidewalk` |
| `PV` | Port Vehicle (*kendaraan staf, patroli ISPS/K3, shuttle, road sweeper & pemadam ringan*) | `kendaraan/port-vehicle` |
| `SP` | Guard Post (*5 variasi pos jaga & pemeriksaan pelabuhan: palang 1 lajur, lalu lintas 360°, dermaga ISPS, loket timbang, pejalan kaki + turnstile*) | `properti/guard-post` |

## 3. Penamaan Bagian (`mesh.name`) & Kode QC

- Beri `mesh.name` yang jelas dan deskriptif pada setiap bagian penting, karena nama itulah yang disalin oleh tombol salin QC di viewer.
- **Format kode QC dari user:**
  - Singkat: `<KodeAset>:<namaBagian>` atau `<KodeAset>:<grup> › <namaBagian>`
  - Dengan tingkat keparahan (T5): `<KodeAset>:<namaBagian> [Tingkat] <catatan singkat>`
  - Contoh: `P:crestRoad [Minor] celah terlihat saat zoom` atau `C:rightDoor › lockRod`
- **Aturan eksekusi:** jika user mengirim kode QC, kerjakan **hanya bagian yang disebut** pada kode tersebut.
