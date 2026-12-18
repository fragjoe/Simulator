# Glosarium Istilah Proyek

> Dipindahkan dari `catatan/HISTORI.md` Lampiran A agar arsip histori tetap ramping.

| Istilah | Arti singkat |
|---|---|
| Prosedural | Bentuk dan gerak dibuat oleh kode, bukan file model |
| Vertex | Titik di ruang 3D |
| Face | Segitiga penyusun permukaan |
| Mesh | Geometry + Material |
| Material | Aturan pantulan cahaya pada permukaan |
| Group | Wadah bagian, bisa jadi engsel |
| Pivot | Titik putar sebuah bagian |
| Rotation | Putaran (derajat/radian) pada sumbu x, y, z |
| Joint | Bagian yang bisa digerakkan, dengan batas min/max |
| Socket | Titik sambung untuk aset lain |
| demo(t) | Fungsi gerak looping, t = 0..1 |
| Bevel | Pembulatan tepi (standar proyek 1 cm) |
| Lathe | Profil diputar mengelilingi sumbu |
| Extrusion | Profil 2D ditarik menjadi 3D |
| Tube | Pipa mengikuti kurva |
| Loft | Beberapa irisan berbeda disambung menjadi permukaan |
| Corrugated | Pelat bergelombang trapesium |
| Station / lines plan | Irisan lambung di titik-titik sepanjang kapal / gambar garis bentuk kapal |
| LOA, Beam, Depth, Draft, Cb | Panjang, lebar, tinggi lambung, sarat, koefisien kegemukan lambung |
| LOD | Level of detail: versi detail dan ringan |
| Draw call | Satu perintah gambar CPU → GPU per mesh per frame |
| Merge | Menggabung geometri statis jadi satu mesh |
| Instancing | Satu bentuk diulang banyak kali dalam satu draw call |
| Normal map / bump map / displacement | Teknik detail permukaan berbasis tekstur |
| WebGL / WebGPU | Antarmuka browser ke GPU (WebGPU penerusnya) |
| Three.js | Library 3D di atas WebGL/WebGPU |
| Clipping / interpenetration | Bagian saling tembus |
| Kinematic first | Rancang gerak (engsel, batas) sebelum bentuk |
| Swept volume | Ruang yang dilewati bagian saat bergerak |
| Mate / constraint | Posisi bagian terikat ke permukaan bagian lain |
| Single source of truth | Ukuran utama disimpan di satu tempat |
| Interference check | Pemeriksaan tabrakan otomatis |
| Definition of done | Daftar syarat aset dianggap selesai |
| QC teknis / QC visual | Cek otomatis oleh skrip / penilaian mata oleh user |
| show / pose | Fungsi bantu debug buatan sendiri di viewer (bukan istilah umum) |
| Catenary | Bentuk alami tali/rantai yang menggantung, `y = a·cosh(x/a)` |
| Sag | Lengkungan turun pada tali yang kendor |
| Slack / tension | Kendor / tegang |
| TubeGeometry | Tabung yang disapukan (sweep) mengikuti kurva |
| layChain | Fungsi proyek di `fender.js`: mata rantai torus disusun di sepanjang kurva |
| Tangen | Arah kurva di satu titik |
| Verlet / mass-spring / PBD | Metode simulasi tali/kain dari titik + constraint |
| Collider | Bentuk sederhana tak terlihat untuk cek tabrakan |
| Raycast | Sinar untuk mencari permukaan (misal roda ke jalan) |
| Rigid body | Benda padat yang dihitung physics engine |
| Physics engine | Pustaka fisika penuh (Rapier, cannon-es, Ammo.js) |
| Broad phase | Penyaringan awal: hanya benda berdekatan yang dicek |
| DEM | Discrete Element Method: simulasi butiran sungguhan (berat, offline) |
| Heightfield | Grid permukaan dengan tinggi per titik (tumpukan curah) |
| Angle of repose | Sudut lereng maksimum curah sebelum longsor |
| Scripted / simulated | Gerak ditentukan skenario / dihitung fisika |
| Bake | Merekam hasil simulasi untuk diputar ulang |
| Deterministik / seed | Waktu sama → hasil sama / angka awal acak yang tetap |
| Render offline / headless | Render frame demi frame tanpa real-time / browser tanpa jendela |
| FFmpeg / HyperFrames | Penyusun gambar jadi video / perender halaman HTML per frame |
| Terminasi tali | Cara mengakhiri ujung tali/kawat agar bisa dikaitkan |
| Eye splice | Mata tali dari ujung tali yang dianyam kembali ke badannya |
| Thimble | Cincin logam tetes air di dalam mata tali, pelindung gesekan |
| Ferrule / Flemish eye | Selongsong logam pres pada mata sling kawat |
| Wedge socket | Terminasi kawat crane berbentuk baji |
| Shackle | Segel/belenggu: logam U dengan pin ulir |
| Chock | Lubang pengarah tali di tepi kapal |
| Token input / output | Yang dibaca / yang ditulis model; riwayat obrolan ikut terbaca setiap giliran |
| Cache | Bagian riwayat yang tersimpan sehingga dibaca ulang lebih murah |
| Chamfer | Tepi atau sudut dipotong miring |
| Fillet | Tepi atau pertemuan dibulatkan (yang dipakai `rbox` proyek) |
| Junction (abrupt / chamfered / filleted) | Cara dua bentuk bertemu: menempel begitu saja / miring / melengkung |
| Taper | Ukuran mengecil bertahap |
| CSG / Boolean | Union, intersection, subtraction antarbentuk (misal melubangi) |
| Vertex welding | Menyatukan titik berposisi sama agar permukaan mulus (`mergeVertices`) |
| Surface continuity (G0/G1/G2) | Tingkat kemulusan sambungan permukaan: bersentuhan / searah / kelengkungan sama |
| Batas bawah bevel | 1 cm minimum agar tepi terlihat dalam gaya toy |
| Skala 1:1 dari foto | Ukuran pasti di foto dipakai sebagai penggaris untuk menaksir ukuran lain |
| Tectonics / tectonic grammar | Setiap bagian punya penahan yang jelas / aturan cara bagian tersambung |
| Support relationship | Catatan bagian mana yang menopang bagian lain |
| Mounting / bracket / base plate | Pelat/baut ke dinding / siku penyangga / pelat kaki tiang |
| Pile cap | Kepala tiang pancang di bawah deck |
| Articulation / depth grammar | Penyusunan lapisan kedalaman / aturan maju-mundur setiap lapisan |
| Opening, reveal, jamb, frame, glazing, mullion, sill | Lapisan bukaan: lubang, tebal dinding, sisi kusen, kusen, kaca, pembagi kaca, ambang bawah |
| Coaming | Dinding tepi menonjol di sekeliling palka |
| Ambient occlusion (AO) | Bayangan halus di sudut dan celah tertutup |
| Topology | Cara titik dan segitiga saling tersambung |
| Shader | Program GPU penghitung posisi titik dan warna piksel |
| PBR: albedo / roughness / metalness | Material berbasis fisika: warna dasar / kasar-licin / logam atau bukan |
| Silhouette | Garis luar bentuk, dibaca pertama dari jauh |
| Transform | Posisi, rotasi, skala sebuah objek |
| Playwright | Pengendali browser otomatis (skrip atau MCP) |
| CodeGraph | Indeks kode: satu pertanyaan → potongan kode relevan + hubungan fungsi |
| agy-fast | Plugin Antigravity penggabung langkah (klaim hemat belum teruji independen) |
| Skip-permissions | Opsi mematikan konfirmasi izin; tidak disarankan |
| Noise | Pola acak halus untuk tekstur, terrain, mask |
| Tiling | Tekstur kecil diulang |
| Albedo / roughness / normal map | Peta warna dasar / kasar-licin / arah permukaan |
| Shader noise | Noise dihitung GPU per piksel, tanpa memori tekstur |
| Z-fighting | Dua permukaan di bidang sama → berkedip |
| polygonOffset | Geser kedalaman di mata GPU tanpa mengubah posisi |
| near / far kamera | Batas dekat/jauh kamera; rentang terlalu lebar → flicker di jauh |
| Logarithmic depth buffer | Cara menyimpan kedalaman agar teliti di jarak jauh |
| Material berlapis | Dasar + detail + variasi + kotoran |
| Mask | Peta hitam-putih penentu letak dan tebal lapisan |
| Falloff / smoothstep | Pudar dari sumber / kurva pudar yang lembut |
| Kit permukaan | Usulan fungsi pakai-ulang untuk permukaan lingkungan |
| Bathymetry | Bentuk dasar laut |
| fBm / octave | Noise bertumpuk / satu lapis tumpukan noise |
| Flatten | Meratakan terrain di area bangunan |
| Splat map | Mask pewarnaan terrain dari aturan tinggi dan kemiringan |
| Foam | Busa di pertemuan air dengan darat/batu |
| Chunk | Petak terrain untuk LOD |
| Breakwater (rubble mound / caisson) | Pemecah ombak tumpukan batu / kotak beton tegak |
| Armour layer / underlayer / core / toe | Lapisan pelindung / lapisan bawah / inti / kaki di dasar laut |
| Crown wall | Dinding beton di puncak breakwater |
| Tetrapod | Unit beton berkaki empat pengganti batu armour |
| Surface sampling | Mengambil titik acak di permukaan mesh (`MeshSurfaceSampler`) |
| Face winding (arah muka) | Urutan titik segitiga yang menentukan sisi depan; cermin skala negatif membaliknya |
| Generator / PCG | Kode penghasil bentuk dari aturan + parameter + seed |
| Poisson disk sampling | Titik acak dengan jarak minimum |
| Relaxation | Mendorong objek yang tumpang-tindih agar menjauh |
| Physics drop + bake | Menjatuhkan objek dengan fisika sekali lalu merekam hasilnya |
| Exposed edge | Tepi yang terlihat; hanya tepi ini yang di-bevel |
| Silinder parsial | `CylinderGeometry` dengan sudut < 360°; sisi potongnya terbuka |
| Slop | Sebutan user untuk cacat-cacat kecil hasil kerja AI |
| Lembar spesifikasi berlabel | Daftar bagian dengan asal 📷 gambar / 📐 standar / ❓ asumsi, dibuat sebelum kode |
| Aturan anti-slop | Daftar cek lulus/gagal: melayang, tembus, arah muka, mesh tertutup, bevel, z-fighting, ukuran, asumsi |
| Mesh tertutup (watertight) | Bentuk tanpa lubang atau sisi terbuka |
| Flat / smooth shading | Cahaya per segitiga (bersegi) / dihaluskan antar-segitiga (bulat) |
| Bow / stern / port / starboard | Haluan / buritan / kiri kapal / kanan kapal |
| LNG Moss / membran | Tangki bola di atas dek / tangki prismatik di dalam lambung |
| TSL | Three Shading Language: shader dalam JavaScript untuk WebGPU |
| MeshPhysicalMaterial | Material PBR lanjutan (clearcoat, kaca) |
| World / layout / zona | Tata letak pelabuhan / susunan dari data / area fungsi |
| Data-driven layout | Tata letak ditulis sebagai data, bukan digambar di kode |
| Graf jalan (node, ruas) | Jaringan jalan sebagai titik dan sambungan untuk mencari rute |
| Socket bertipe | Socket yang hanya menerima pasangan yang cocok (twistlock, hopper, manifold, …) |
| Model domain | Daftar tertulis zona, aset, tipe socket, dan hubungan "apa memakai apa" |
| Flow / rantai langkah | Urutan langkah skenario yang memakai hubungan antar-aset |
| Skill inti / skill domain | Aturan umum lintas industri / kamus benda per industri |
| Mode tampilan edukasi | Bagian yang dijelaskan disorot, sisanya pudar |
| GLSL / WGSL | Bahasa shader WebGL / WebGPU |
| Performance budget | Anggaran performa tertulis (segitiga, mesh, bayangan, resolusi) |
| Render saat perlu | Menggambar ulang hanya saat ada perubahan |
| Profil proyek | File pengaturan bersama untuk semua skill |
| Peta skill | Daftar skill beserta masukan dan keluarannya |
| Pertanyaan kemungkinan | Langkah akhir skill: menanyakan relasi/kemungkinan yang belum terpikirkan |
| Parameter / joint / turunan | Diatur sekali / berubah saat animasi / dihitung dari nilai lain |
| Spike | Uji coba kecil untuk memverifikasi keputusan teknis |
| Compute shader | Program GPU untuk perhitungan (misal partikel), bukan menggambar |
| Katalog referensi / kartu REF | Daftar referensi yang sudah dicerna, agar tidak dibaca ulang |
| 👤 pengalaman user | Label asal keempat |
| Skill pencatat referensi (intake) | Mengubah masukan apa pun menjadi fakta berlabel di katalog |
| Taksonomi | Kategori → jenis → tipe → model |
| Datasheet | Lembar data pabrikan (ukuran, kapasitas, kecepatan) |
| Kotak temuan / ID aturan / retro | Tempat temuan baru / kode aturan resmi / evaluasi setelah aset selesai |
| Git | Riwayat versi; bisa membandingkan dan membatalkan perubahan |
| Kartu aset | Ringkasan di kepala file kode aset |
| Komponen / preset / parameter fitur | Bagian pakai-ulang / simpanan nilai parameter / bagian on-off |
| Graf aset (knowledge graph) | Titik dan hubungan antar-aset, bagian, referensi, aturan |
| Blast radius | Apa saja yang terdampak oleh satu perubahan |
| ISO 6346 | Format kode container (4 huruf + 7 angka + digit cek) |
| Bundel (bundle) | Menggabung dan mengecilkan kode untuk rilis web |
| Mobile Harbor Crane (MHC) | Crane pelabuhan beroda ban banyak yang bisa berpindah di sepanjang dermaga dan berganti alat ujung (capit, kait, spreader) |
| Outrigger / jack | 4 kaki penopang yang mengayun keluar dan menurunkan dongkrak ke lantai dermaga untuk menstabilkan crane saat mengangkat beban |
| Bogie (crab / carousel steering) | Unit pasang roda berputar yang bisa berbelok serentak miring (*crab*) atau memutar di tempat (*carousel*) |
| Slewing ring | Bantalan cincin gigi besar tempat rumah mesin dan menara crane berputar 360° di atas sasis |
| Lattice boom & luffing | Lengan crane berangka kisi pipa ringan-kuat (*lattice*) dan gerak naik-turun sudut lengan (*luffing*) |
| Headblock & quick-coupling | Blok puli gantung dan pelat sambung cepat untuk mengganti *clamshell grab*, *hook*, atau *spreader* |
| Tail swing | Radius ayun bagian belakang rumah mesin & *counterweight* saat crane berputar (zona bahaya keselamatan dermaga) |
| Ramshorn hook | Kait angkat ganda berbentuk tanduk domba untuk beban berat (*heavy lift*) |
| Tipper / dump truck 6×4 | Truk 10 roda dengan bak jungkit hidrolik belakang dan terpal gulung anti-hujan untuk angkut curah kering |
| Grain hopper trailer | Trailer curah biji tertutup dengan 2 corong miring di bawah (*twin bottom hoppers*) dan pintu geser bongkar gravitasi |
| Fifth wheel & kingpin | Sendi kopling putar di atas sasis traktor tempat leher semi-trailer menumpu dan berbelok |
| Roll-over tarp | Sistem terpal gulung berbusur melengkung di atas bak/trailer untuk melindungi biji-bijian dari hujan |
| Landing gear (trailer) | Sepasang kaki penyangga teleskopik di bawah depan trailer saat dilepas dari kepala traktor |
| Miter 45° | Sambungan sudut 90° yang dipotong miring 45° agar dua ruas bertemu rapat tanpa tumpang tindih atau celah |
| Cul-de-sac | Bundaran putar balik di ujung jalan buntu agar kendaraan bisa berbalik arah tanpa mundur |
| Dropped curb / ramp | Potongan kanstin dan bidang miring landai di mulut zebra cross untuk akses pejalan kaki / kursi roda |
| T-junction hairline | Celah sangat tipis selebar 1 piksel saat ujung satu poligon bertemu sisi tengah poligon lain tanpa berbagi titik (*vertex*) |
| Alpha-cutout sprig | Lembaran tipis melengkung bertekstur ranting/daun dengan pemotongan transparan (*alphaTest*) untuk tajuk pohon yang ringan dan natural |
| Swept path | Ruang sapuan lintasan roda dan bodi kendaraan panjang (mis. trailer 16 m) saat berbelok di tikungan |
