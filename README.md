# Misi 5R Cikarang: prototipe media pembelajaran AR/VR + GenAI

Simulasi 3D stasiun kerja untuk latihan 5R (Ringkas, Rapi, Resik, Rawat, Rajin).
Berjalan di browser, mendukung WebXR (mode VR di headset, mode AR di Chrome Android dengan ARCore).

## Cara memasang di GitHub Pages
1. Buat repository publik baru di GitHub, misalnya `misi-5r`.
2. Unggah tiga file ini ke akar repository: `index.html`, `app.js`, `data.js`.
3. Buka Settings > Pages, pilih Source: "Deploy from a branch", branch `main`, folder `/ (root)`, lalu Save.
4. Tunggu 1-2 menit. Tautan publiknya: `https://<username>.github.io/misi-5r/`

## Catatan
- Pustaka three.js (r160) dimuat dari cdn.jsdelivr.net, jadi perangkat perlu koneksi internet.
- Mode VR/AR hanya aktif di halaman HTTPS yang dibuka langsung (GitHub Pages memenuhi syarat).
- Tutor GenAI aktif saat dibuka sebagai artifact di Claude. Di GitHub Pages aplikasi otomatis
  memakai mode offline (bank jawaban dan pemeriksa kelengkapan kaizen).
