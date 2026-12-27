# Tanya Andika — Website Siap Hosting (Mode `/jss`)

Website statis siap deploy untuk **Tanya Andika** dengan pemicu kata kunci `/jss` yang mengaktifkan mode basis pengetahuan **SOP & WI CV Java Super Sewing (Odoo baru: `https://jss-odoo.evolabs.id`)**.

## Isi Paket
- `index.html` — Antarmuka utama web chat.
- `styles.css` — Tampilan gelap modern dan responsif (desktop & mobile).
- `app.js` — Logika pemicu `/jss`, basis pengetahuan lokal bawaan (langsung jalan tanpa server/API key), serta integrasi opsional **Gemini API** langsung dari browser.

## Cara Hosting (Gratis & Cepat)
1. **Firebase Hosting**:
   - Letakkan isi folder ini di folder `public/`.
   - Jalankan `firebase init hosting` lalu `firebase deploy`.
2. **Cloudflare Pages / Netlify**:
   - Upload folder ini langsung (tanpa build command) — selesai.
3. **GitHub Pages**:
   - Push `index.html`, `styles.css`, `app.js` ke repository GitHub lalu aktifkan **Settings → Pages**.

## Mode `/jss`
- Ketik `/jss` di awal/tengah pesan untuk masuk ke **Mode SOP & WI CV Java Super Sewing**.
- Ketik `/selesai` untuk kembali ke Mode Umum.
- Opsional: klik **Pengaturan Gemini API** di sidebar untuk memasukkan API Key Gemini milik Anda agar jawaban AI bebas berjalan penuh.
