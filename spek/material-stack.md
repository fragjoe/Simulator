# Spesifikasi Aset — `MS` Tumpukan Material & Palet Muatan (`muatan/material-stack`)

- **Kode QC:** `MS` | **ID:** `materialStack` | **Sumber:** `REF-039` (adaptasi Portacaba ke skala 1:1 m & gaya realistis industri bersih).
- **Orientasi:** sumbu panjang di `X`, akses garpu forklift dari `±Z`, alas tepat di `y = 0` (`👤`).

## Varian & Dimensi Utama (`📐`)
1. `rebar` — Besi beton ulir `6,0 × 1,65 × 0,68 m`: 3 balok *dunnage* dasar + 4 bundel bawah + balok pemisah + 3 bundel atas + pasak ganjal + cincin strap baja.
2. `pipes` — Pipa baja berongga `6,0 × 1,66 × 1,35 m`: piramida 3-2-1 pipa Ø `0,42 m` (tebal `3 cm`, berongga via *lathe*) + *weld bevel* + 2 balok *dunnage* + ganjal + 2 sabuk pengikat.
3. `steelCoils` — 3× gulungan baja `4,60 × 1,29 × 1,50 m`: Ø `1,36 m` (inti Ø `0,56 m`), lebar `1,15 m` di atas *cradle* kayu + 3 strap keliling + pelindung tepi inti.
4. `steelPlates` — Pelat baja lembaran Pier C `10,5 × 3,44 × 2,44 m`: `2–4` pak × `4` pelat baja (*mill-scale*, *charcoal*, *oxide*) beralas kayu *dunnage* + pita strap + label tag.
5. `hBeamRack` — Rak balok H-beam Pier C `11,4 × 2,94 × 4,88 m`: `2–4` tingkat balok profil `ibeam` di dalam `4` tiang *stanchion* bertutup kuning keselamatan + *dunnage* + strap.
6. `pipeRack` — Rak pipa baja bertingkat Pier C `11,6 × 2,88 × 4,67 m`: `2–4` tingkat pipa Ø `0,44 m` (selang-seling berongga tepi las & tutup pelindung biru) di dalam `4` tiang *stanchion* bertutup kuning + strap.
7. `blocks` — Batako beton `36×19×19 cm` di atas 2 palet Euro/ISO (`1,20 × 1,00 × 0,15 m`) berdampingan + pita strapping + pelindung sudut.
8. `palletBoxes` — Palet Euro/ISO + kardus bergelombang berlakban (`2–4` lapis).
9. `palletTotes` — Palet Euro/ISO + kotak plastik industri berbibir & pegangan (`2–4` lapis).
10. `palletWrap` — Palet Euro/ISO + bungkusan *stretch wrap* berpita + label pengiriman depan/belakang.
11. `emptyPallets` — Tumpukan `4–8` palet kayu kosong sedikit acak via `seed`.

## Joint, Socket & Demo
- **Joint:** `liftHeight` (`0..1,8 m`, geser `Y` pada `loadHolder` untuk skenario angkat forklift/crane).
- **Socket:** `groundBase` (`ground_pad`), `forkEntry` (`pallet_mount`), `liftPoint` (`pallet_mount`).
- **Demo:** angkat halus `0 → 0,45 m → 0` lalu kembali menapak tepat di `y = 0`.
