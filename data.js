// Konten materi 5R/5S untuk simulasi. Semua nama perusahaan dan tokoh fiktif.
export const R5 = [
  { key: 'ringkas', nama: 'Ringkas', jp: 'Seiri (整理)', inti: 'Memisahkan barang yang perlu dan tidak perlu di tempat kerja, lalu menyingkirkan yang tidak perlu.' },
  { key: 'rapi', nama: 'Rapi', jp: 'Seiton (整頓)', inti: 'Menata barang yang perlu sesuai frekuensi pemakaian, dengan tempat dan identitas yang jelas, sehingga mudah diambil dan dikembalikan.' },
  { key: 'resik', nama: 'Resik', jp: 'Seiso (清掃)', inti: 'Membersihkan tempat kerja sekaligus memeriksa kondisi tidak normal. Membersihkan adalah memeriksa.' },
  { key: 'rawat', nama: 'Rawat', jp: 'Seiketsu (清潔)', inti: 'Membakukan hasil Ringkas, Rapi, dan Resik lewat standar visual, kode warna, dan jadwal yang dipahami semua orang.' },
  { key: 'rajin', nama: 'Rajin', jp: 'Shitsuke (躾)', inti: 'Membiasakan diri menjalankan standar, saling mengingatkan, dan terus melakukan perbaikan (kaizen).' }
];

// bentuk: kotak | silinder | lembaran | cincin | alat | bola
export const PRESETS = {
  assy: {
    line: 'Line Assy Elektronik',
    ket: 'Perakitan PCB dan wiring harness',
    items: [
      { nama: 'Obeng elektrik', perlu: true, bentuk: 'alat', warna: '#d8452f', alasan: 'Dipakai mengencangkan sekrup di setiap siklus perakitan.' },
      { nama: 'Jig perakitan', perlu: true, bentuk: 'kotak', warna: '#6b7c88', alasan: 'Memegang posisi benda kerja supaya hasil rakitan seragam.' },
      { nama: 'Bin sekrup M3', perlu: true, bentuk: 'kotak', warna: '#2f6fb5', alasan: 'Komponen yang diambil operator di setiap siklus.' },
      { nama: 'Gelang antistatis', perlu: true, bentuk: 'cincin', warna: '#222831', alasan: 'Wajib dipakai saat memegang PCB untuk mencegah kerusakan komponen akibat listrik statis (ESD).' },
      { nama: 'Instruksi kerja revisi terbaru', perlu: true, bentuk: 'lembaran', warna: '#f4f1e8', alasan: 'Acuan langkah kerja yang sedang berlaku.' },
      { nama: 'Instruksi kerja revisi lama', perlu: false, bentuk: 'lembaran', warna: '#e7d9a8', alasan: 'Dokumen kedaluwarsa bisa membuat operator memakai acuan yang salah. Tarik dari line sesuai prosedur pengendalian dokumen.' },
      { nama: 'PCB reject tanpa label', perlu: false, bentuk: 'lembaran', warna: '#2e8b57', alasan: 'Barang NG harus diberi identitas dan dipindah ke area reject supaya tidak tercampur dengan barang OK.' },
      { nama: 'Kardus kemasan bekas', perlu: false, bentuk: 'kotak', warna: '#b98a55', alasan: 'Tidak dipakai dalam proses, memakan tempat, dan menambah debu di area ESD.' },
      { nama: 'Botol minum kosong', perlu: false, bentuk: 'silinder', warna: '#8fd3f4', alasan: 'Barang pribadi tidak disimpan di stasiun kerja. Minum di area yang disediakan.' },
      { nama: 'Sisa potongan kabel', perlu: false, bentuk: 'cincin', warna: '#e2a400', alasan: 'Sampah proses. Buang ke tempat sampah terpilah sesuai jenisnya.' }
    ]
  },
  stamping: {
    line: 'Line Stamping',
    ket: 'Press komponen pelat logam',
    items: [
      { nama: 'Sarung tangan anti potong', perlu: true, bentuk: 'lembaran', warna: '#9aa3a8', alasan: 'APD wajib saat memegang pelat berujung tajam.' },
      { nama: 'Jangka sorong', perlu: true, bentuk: 'alat', warna: '#c9cfd3', alasan: 'Dipakai mengecek dimensi part pertama (first piece) dan sampel berkala.' },
      { nama: 'Check sheet first piece', perlu: true, bentuk: 'lembaran', warna: '#f4f1e8', alasan: 'Catatan hasil pengecekan yang wajib diisi setiap awal produksi.' },
      { nama: 'Bin part OK', perlu: true, bentuk: 'kotak', warna: '#2f6fb5', alasan: 'Wadah hasil produksi yang lolos pengecekan.' },
      { nama: 'Kuas oli die', perlu: true, bentuk: 'alat', warna: '#d8452f', alasan: 'Dipakai melumasi permukaan die sesuai standar kerja harian.' },
      { nama: 'Die rusak model lama', perlu: false, bentuk: 'kotak', warna: '#5d5d5d', alasan: 'Peralatan rusak dan tidak dipakai lagi. Beri red tag lalu putuskan: diperbaiki, disimpan di gudang tooling, atau dibuang.' },
      { nama: 'Scrap potongan pelat', perlu: false, bentuk: 'lembaran', warna: '#a7b0b5', alasan: 'Sisa proses yang tajam dan berbahaya. Masukkan ke bak scrap yang disediakan.' },
      { nama: 'Majun berminyak menumpuk', perlu: false, bentuk: 'bola', warna: '#7a6a52', alasan: 'Kain berminyak yang menumpuk berisiko kebakaran. Buang ke tempat limbah B3.' },
      { nama: 'Kalender tahun lalu', perlu: false, bentuk: 'lembaran', warna: '#e88c7d', alasan: 'Tidak ada fungsinya di stasiun kerja.' },
      { nama: 'Kardus bekas', perlu: false, bentuk: 'kotak', warna: '#b98a55', alasan: 'Tidak dipakai dalam proses dan memakan tempat.' }
    ]
  },
  injeksi: {
    line: 'Line Injection Molding',
    ket: 'Cetak komponen plastik',
    items: [
      { nama: 'Tang potong runner', perlu: true, bentuk: 'alat', warna: '#2f6fb5', alasan: 'Dipakai memotong sisa gate pada produk setiap siklus.' },
      { nama: 'Sarung tangan tahan panas', perlu: true, bentuk: 'lembaran', warna: '#e2a400', alasan: 'APD saat mengambil produk dan menyentuh area cetakan yang panas.' },
      { nama: 'Jangka sorong', perlu: true, bentuk: 'alat', warna: '#c9cfd3', alasan: 'Mengecek dimensi produk sesuai frekuensi inspeksi.' },
      { nama: 'Bin produk OK', perlu: true, bentuk: 'kotak', warna: '#2f6fb5', alasan: 'Wadah hasil produksi yang lolos inspeksi.' },
      { nama: 'Limit sample produk', perlu: true, bentuk: 'kotak', warna: '#f0f0f0', alasan: 'Contoh batas cacat yang masih diterima, dipakai sebagai acuan visual inspeksi.' },
      { nama: 'Runner sisa menumpuk', perlu: false, bentuk: 'cincin', warna: '#7fb069', alasan: 'Sisa proses. Kumpulkan ke wadah crusher atau scrap sesuai prosedur.' },
      { nama: 'Produk sampel model lama', perlu: false, bentuk: 'kotak', warna: '#d0a2f7', alasan: 'Sudah tidak diproduksi dan bisa tertukar dengan produk berjalan.' },
      { nama: 'Spidol kering', perlu: false, bentuk: 'silinder', warna: '#222831', alasan: 'Alat yang sudah tidak berfungsi. Ganti dengan yang baru, buang yang lama.' },
      { nama: 'Botol minum kosong', perlu: false, bentuk: 'silinder', warna: '#8fd3f4', alasan: 'Barang pribadi tidak disimpan di stasiun kerja.' },
      { nama: 'Kardus bekas', perlu: false, bentuk: 'kotak', warna: '#b98a55', alasan: 'Tidak dipakai dalam proses dan memakan tempat.' }
    ]
  }
};

// Bank jawaban untuk mode offline (tanpa AI).
export const BANK = [
  { k: ['red tag', 'label merah', 'tag merah'], a: 'Red tag adalah label merah untuk barang yang tidak perlu atau belum jelas fungsinya. Barang ber-red tag dipindah ke area red tag, lalu dalam waktu yang disepakati diputuskan: dipakai lagi, disimpan di tempat lain, dijual, atau dibuang.' },
  { k: ['shadow board', 'siluet', 'papan alat'], a: 'Shadow board adalah papan berisi siluet alat. Setiap alat punya tempat sendiri, jadi alat yang hilang langsung kelihatan dari siluet yang kosong. Ini contoh penerapan Rapi.' },
  { k: ['beda', 'perbedaan', 'ringkas dan rapi', 'rapi dan ringkas'], a: 'Ringkas menjawab pertanyaan "barang ini perlu atau tidak?". Rapi menjawab "barang yang perlu ditaruh di mana supaya mudah diambil dan dikembalikan?". Ringkas dulu, baru Rapi.' },
  { k: ['frekuensi', 'jangkauan', 'gudang', 'rak'], a: 'Patokan umum menata barang: yang dipakai setiap siklus atau setiap jam ditaruh dalam jangkauan tangan operator; yang dipakai mingguan atau bulanan di rak area kerja; yang jarang sekali dipakai disimpan di gudang.' },
  { k: ['resik', 'bersih', 'seiso', 'bocor', 'oli'], a: 'Resik bukan sekadar menyapu. Saat membersihkan, kita sekaligus memeriksa: ada baut kendur, kebocoran, atau suara aneh? Temuan seperti itu diberi tag abnormal dan dilaporkan supaya diperbaiki dari sumbernya.' },
  { k: ['rawat', 'standar', 'seiketsu', 'baku'], a: 'Rawat artinya membakukan tiga R pertama. Caranya dengan standar visual (garis lantai, kode warna, label), checklist harian, dan jadwal. Tujuannya supaya kondisi baik tidak bergantung pada siapa yang sedang bertugas.' },
  { k: ['warna', 'kuning', 'merah', 'hijau', 'garis'], a: 'Di simulasi ini standar perusahaannya: kuning untuk jalur pejalan kaki dan batas area kerja, merah untuk area red tag atau barang NG, hijau untuk area barang OK. Kode warna di tiap pabrik bisa berbeda. Yang penting dibakukan dan dipahami semua orang.' },
  { k: ['rajin', 'shitsuke', 'kebiasaan', 'disiplin', 'patroli', 'audit'], a: 'Rajin adalah soal kebiasaan. Standar yang bagus tetap bisa kendor kalau tidak dijaga. Karena itu ada patroli 5R, audit berkala, dan budaya saling mengingatkan.' },
  { k: ['kaizen', 'usulan', 'perbaikan'], a: 'Usulan kaizen yang baik menjelaskan masalahnya, penyebabnya, usulan perbaikan yang konkret, siapa yang mengerjakan dan kapan, serta dampak yang diharapkan. Fokus pada penyebab, bukan menyalahkan orang.' },
  { k: ['silih', 'asah', 'asih', 'asuh', 'gotong'], a: 'Silih asah, silih asih, silih asuh adalah falsafah Sunda: saling mengasah (belajar bersama), saling mengasihi, dan saling membimbing. Di line kita, artinya kalau ada rekan yang lupa standar, kita ingatkan dengan baik dan rapikan bersama.' },
  { k: ['5s', '5r', 'seiri', 'apa itu'], a: '5R adalah padanan Indonesia untuk 5S dari Jepang: Ringkas (Seiri), Rapi (Seiton), Resik (Seiso), Rawat (Seiketsu), dan Rajin (Shitsuke). Kelimanya fondasi tempat kerja yang aman, efisien, dan siap untuk perbaikan berkelanjutan.' }
];
