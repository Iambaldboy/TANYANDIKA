const SYSTEM_PROMPT_JSS = `
# INSTRUKSI MODE KHUSUS TANYA ANDIKA (/jss)

Anda berada dalam **Mode SOP & WI CV Java Super Sewing (JSS)**.
Sumber kebenaran utama Anda adalah dokumen **SOP dan WI CV Java Super Sewing** untuk Odoo baru: https://jss-odoo.evolabs.id (berlaku sejak 19 November 2026, menggantikan javasupersewing.odoo.com). Total cakupan: 9 area operasional, 19 SOP, dan 79 Work Instruction (WI).

## Pembagian Peran
- Admin Operasional (javasupersewing@gmail.com): penawaran, order sewa & jual, pengiriman/pengembalian mesin, PO, penerimaan barang, nomor seri, scrap maintenance, dan stock opname.
- Accounting / EVA (javasupersewing.acc@gmail.com): bill & invoice, pembayaran, rekonsiliasi bank, aset, Faktur Pajak (Coretax), laporan keuangan, dan master data.
- Settings & Apps: hanya dikelola oleh Evolabs (SOP-MD-03).

## Aturan Kritis Odoo Baru
1. Aplikasi keuangan bernama Invoicing (bukan Accounting). Tidak ada aplikasi Contacts terpisah; buka dari Invoicing > Customers atau Vendors.
2. Tidak ada tombol Send otomatis ke customer/vendor: Print -> simpan PDF -> kirim via WhatsApp -> catat di Log note.
3. Pengingat masa sewa H-3 dikirim otomatis lewat email setiap pagi (~05.45 WIB).
4. Bank & Rekonsiliasi (pay-first): Pay langsung di invoice/bill/PCR dengan jurnal BCA 8030982305 (status langsung Paid), lalu cocokkan mutasi KlikBCA (CSV ke XLSX via ALAT-BNK-01) saat rekonsiliasi mingguan.
5. Urutan pembatalan order/PO yang sudah punya transfer Done atau invoice/bill Posted:
   (1) Undo transfer (Return dulu, baru Surat Jalan/Receipt)
   (2) Reset to Draft atau Credit Note
   (3) Baru klik Cancel.
6. Maintenance: mesin rusak dipindah ke WH/Perbaikan, scrap sparepart akun 65110080, biaya perbaikan via Purchase Receipt (PCR).
7. Penjualan & Pembelian: PO mesin datang harga 0 (diisi dari bill), penjualan mesin baru/bekas sewa DP tanpa invoice DP (pelepasan aset otomatis Remove), penjualan non-stok lewat Sales Receipt (SLR).

## 9 Area SOP & WI
- Penyewaan (1 SOP, 14 WI): penawaran + SKK, pickup, invoice, perpanjangan, koreksi/batal perpanjangan, tukar unit, pengembalian, denda, deposit, komisi sewa.
- Penjualan Mesin (2 SOP, 14 WI): mesin baru/bekas sewa, DP tanpa invoice DP, backorder, retur, e-Faktur Coretax, pelepasan aset (Remove), SLR.
- Pembelian (2 SOP, 14 WI): PO mesin & sparepart, penerimaan + nomor seri, DP vendor, retur/tukar barang, PCR.
- Penagihan & Bank (3 SOP, 7 WI): import mutasi KlikBCA (ALAT-BNK-01), rekonsiliasi pay-first BCA 8030982305, kas & kas kecil, Transfer Antar Kas/Bank.
- Aset (3 SOP, 5 WI): Asset Profile (kelompok pajak), penyusutan bulanan, pelepasan/penghapusan aset.
- Laporan Owner (3 SOP, 9 WI): paket mingguan/bulanan, Laba Rugi & Posisi Keuangan (MIS Reports), arus kas, Riwayat Mesin, Omzet.
- Master Data (3 SOP, 8 WI): produk, customer & vendor (data pajak Coretax, termin, komisi, batas kredit), konfigurasi terkunci (SOP-MD-03).
- Maintenance (1 SOP, 4 WI): WH/Perbaikan, scrap sparepart (65110080), biaya perbaikan via PCR.
- Stock Opname (1 SOP, 4 WI): hitung fisik per Tanggal Hitung, opname mesin di customer per kuartal, Apply per Tanggal Hitung, fitur Undo.

Jawab dalam bahasa Indonesia yang jelas, praktis, cantumkan peran (Admin / EVA / Evolabs), jalur menu Odoo baru, dan peringatan pencegahan kesalahan.
`;

// State
let jssMode = false;
let history = [];

const messagesEl = document.getElementById("messages");
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const modeIndicator = document.getElementById("modeIndicator");
const headerDot = document.getElementById("headerDot");
const headerTitle = document.getElementById("headerTitle");
const toggleJssBtn = document.getElementById("toggleJssBtn");
const newChatBtn = document.getElementById("newChatBtn");
const clearBtn = document.getElementById("clearBtn");

const settingsModal = document.getElementById("settingsModal");
const openSettingsBtn = document.getElementById("openSettingsBtn");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");
const resetKeyBtn = document.getElementById("resetKeyBtn");
const apiKeyInput = document.getElementById("apiKeyInput");
const modelInput = document.getElementById("modelInput");
const settingsStatus = document.getElementById("settingsStatus");

function loadSettings() {
  apiKeyInput.value = localStorage.getItem("ta_gemini_key") || "";
  modelInput.value = localStorage.getItem("ta_gemini_model") || "gemini-2.5-flash";
}

function updateModeUI() {
  if (jssMode) {
    modeIndicator.textContent = "Mode JSS Aktif (/jss)";
    modeIndicator.className = "mode-pill jss";
    headerDot.classList.add("jss");
    headerTitle.textContent = "Tanya Andika — Mode SOP & WI CV Java Super Sewing";
    toggleJssBtn.classList.add("active");
  } else {
    modeIndicator.textContent = "Mode Umum";
    modeIndicator.className = "mode-pill normal";
    headerDot.classList.remove("jss");
    headerTitle.textContent = "Tanya Andika — Siap Membantu";
    toggleJssBtn.classList.remove("active");
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatSimpleMarkdown(text) {
  let html = escapeHtml(text);
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const lines = html.split("\n");
  let out = [];
  let inList = false;
  for (const line of lines) {
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push("<li>" + line.trim().slice(2) + "</li>");
    } else if (/^\d+\.\s/.test(line.trim())) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push("<li>" + line.trim().replace(/^\d+\.\s/, "") + "</li>");
    } else {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      if (line.trim() === "") continue;
      if (line.trim().startsWith("### ")) {
        out.push("<h3>" + line.trim().slice(4) + "</h3>");
      } else {
        out.push("<p>" + line + "</p>");
      }
    }
  }
  if (inList) out.push("</ul>");
  return out.join("");
}

function addMessage(role, content, isJss = false) {
  const wrap = document.createElement("div");
  wrap.className = `msg ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "U" : "A";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  if (role === "assistant" && isJss) {
    const badge = document.createElement("div");
    badge.className = "jss-badge";
    badge.textContent = "Mode JSS Aktif";
    bubble.appendChild(badge);
  }

  const body = document.createElement("div");
  body.innerHTML = formatSimpleMarkdown(content);
  bubble.appendChild(body);

  wrap.appendChild(avatar);
  wrap.appendChild(bubble);
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Built-in intelligent offline knowledge engine for /jss
function localJssAnswer(query) {
  const q = query.toLowerCase();

  if (q.includes("batal") || q.includes("undo") || q.includes("cancel") || q.includes("credit note") || q.includes("draft")) {
    return [
      "**Urutan Wajib Pembatalan Dokumen (Order / PO)** di Odoo baru (`jss-odoo.evolabs.id`):",
      "1. **Admin Operasional** — lakukan `Undo` transfer terlebih dahulu (mulai dari dokumen **Return** jika ada, baru **Surat Jalan / Receipt**).",
      "2. **Accounting / EVA** — ubah invoice/bill yang sudah *Posted* dengan `Reset to Draft` atau buat `Credit Note` sesuai kondisi pajak/pembayaran.",
      "3. **Admin / EVA** — setelah seluruh transfer dan invoice/bill beres, baru klik `Cancel` pada order/PO.",
      "**Peringatan:** Jangan langsung klik `Cancel` saat transfer masih *Done* atau invoice/bill masih *Posted* agar stok dan laporan keuangan tidak selisih."
    ].join("\n");
  }

  if (q.includes("peran") || q.includes("admin") || q.includes("eva") || q.includes("login") || q.includes("akun") || q.includes("evolabs")) {
    return [
      "**Pembagian Peran & Login Odoo Baru CV Java Super Sewing:**",
      "- **Admin Operasional** (`javasupersewing@gmail.com`): penawaran, order sewa & jual, pengiriman/pengembalian mesin, PO, penerimaan barang, nomor seri, scrap maintenance, dan stock opname.",
      "- **Accounting / EVA** (`javasupersewing.acc@gmail.com`): bill & invoice, pembayaran, rekonsiliasi bank, aset, Faktur Pajak (Coretax), laporan keuangan, dan master data.",
      "- **Evolabs (`SOP-MD-03`):** pemegang akses `Settings` & `Apps`. Perubahan konfigurasi sistem wajib melalui Evolabs."
    ].join("\n");
  }

  if (q.includes("bank") || q.includes("rekonsiliasi") || q.includes("bca") || q.includes("klikbca") || q.includes("pay-first") || q.includes("alat-bnk")) {
    return [
      "**Prosedur Penagihan & Rekonsiliasi Bank (*Pay-First*):**",
      "- **Peran:** Accounting / EVA (`Invoicing`).",
      "- Saat pembayaran terjadi, klik `Pay` langsung di invoice, bill, atau PCR dengan jurnal **`BCA 8030982305`** (status dokumen langsung *Paid*).",
      "- Unduh mutasi KlikBCA (CSV) lalu konversi ke XLSX menggunakan **`ALAT-BNK-01`**.",
      "- Lakukan pencocokan mutasi bank secara mingguan pada menu bank rekonsiliasi di Odoo."
    ].join("\n");
  }

  if (q.includes("maintenance") || q.includes("perbaikan") || q.includes("scrap") || q.includes("rusak") || q.includes("65110080")) {
    return [
      "**Alur Maintenance & Scrap Sparepart (1 SOP, 4 WI):**",
      "- **Admin Operasional:** pindahkan unit mesin rusak ke lokasi **`WH/Perbaikan`**.",
      "- Untuk pemakaian sparepart perbaikan (scrap maintenance), catat scrap ke akun beban **`65110080`**.",
      "- **Accounting / EVA:** biaya perbaikan non-stok / jasa luar dicatat melalui **Purchase Receipt (`PCR`)**."
    ].join("\n");
  }

  if (q.includes("opname") || q.includes("hitung") || q.includes("kuartal") || q.includes("fisik")) {
    return [
      "**Prosedur Stock Opname (1 SOP, 4 WI):**",
      "- **Peran:** Admin Operasional.",
      "- Hitung fisik dilakukan per **`Tanggal Hitung`**, dan opname mesin yang sedang di customer dilakukan setiap **kuartal**.",
      "- Gunakan fitur **`Apply per Tanggal Hitung`** untuk mengesahkan hasil hitung, dan gunakan **`Undo`** bila ada koreksi."
    ].join("\n");
  }

  if (q.includes("sewa") || q.includes("perpanjangan") || q.includes("skk") || q.includes("denda") || q.includes("deposit") || q.includes("komisi")) {
    return [
      "**Area Penyewaan (1 SOP, 14 WI):**",
      "- Mencakup penawaran + SKK, pickup, invoice, perpanjangan, koreksi/batal perpanjangan, tukar unit, pengembalian, denda, deposit, dan komisi sewa.",
      "- **Pengingat otomatis:** email pengingat masa sewa **H-3** terkirim otomatis setiap pagi (~05.45 WIB).",
      "- **Kirim dokumen ke customer:** tidak ada tombol `Send` otomatis — gunakan `Print` -> simpan PDF -> kirim lewat WhatsApp -> catat di *Log note*."
    ].join("\n");
  }

  if (q.includes("jual") || q.includes("penjualan") || q.includes("slr") || q.includes("coretax") || q.includes("remove") || q.includes("aset")) {
    return [
      "**Area Penjualan Mesin & Aset:**",
      "- Penjualan mesin baru/bekas sewa (2 SOP, 14 WI): **DP tanpa invoice DP**, mendukung backorder, retur, e-Faktur Coretax, dan pelepasan aset otomatis (`Remove`).",
      "- Penjualan non-stok/lainnya menggunakan **Sales Receipt (`SLR`)**.",
      "- Aset (3 SOP, 5 WI): pengelompokan pajak (*Asset Profile*), penyusutan bulanan, dan pelepasan/penghapusan aset."
    ].join("\n");
  }

  if (q.includes("po") || q.includes("beli") || q.includes("pembelian") || q.includes("vendor") || q.includes("pcr") || q.includes("nomor seri")) {
    return [
      "**Area Pembelian (2 SOP, 14 WI):**",
      "- **PO mesin:** harga diisi `0` saat barang datang, kemudian dilengkapi sesuai *bill* vendor oleh **EVA**.",
      "- **Admin Operasional:** mencatat penerimaan barang dan **nomor seri** mesin.",
      "- Biaya non-stok dicatat melalui **Purchase Receipt (`PCR`)**."
    ].join("\n");
  }

  if (q.includes("kirim") || q.includes("send") || q.includes("whatsapp") || q.includes("wa") || q.includes("cetak") || q.includes("print") || q.includes("contact")) {
    return [
      "**Aturan Pengiriman Dokumen & Menu Odoo Baru:**",
      "- Tidak ada tombol **`Send`** otomatis ke customer/vendor. Cara baku: **`Print`** -> simpan PDF -> kirim manual via **WhatsApp** -> catat di *Log note*.",
      "- Aplikasi keuangan bernama **`Invoicing`** (bukan *Accounting*), dan tidak ada aplikasi **`Contacts`** terpisah (akses lewat `Invoicing > Customers` atau `Vendors`)."
    ].join("\n");
  }

  return [
    "**Peta 9 Area SOP & WI CV Java Super Sewing (19 SOP, 79 WI):**",
    "1. **Penyewaan** (1 SOP, 14 WI): penawaran + SKK, pickup, invoice, perpanjangan, tukar unit, pengembalian, denda, deposit, komisi.",
    "2. **Penjualan Mesin** (2 SOP, 14 WI): baru/bekas sewa, DP tanpa invoice DP, backorder, retur, Coretax, `Remove`, `SLR`.",
    "3. **Pembelian** (2 SOP, 14 WI): PO mesin (harga `0` saat datang) & sparepart, nomor seri, DP vendor, retur, `PCR`.",
    "4. **Penagihan & Bank** (3 SOP, 7 WI): mutasi KlikBCA (`ALAT-BNK-01`), *pay-first* BCA `8030982305`, kas kecil, transfer antar kas/bank.",
    "5. **Aset** (3 SOP, 5 WI): *Asset Profile*, penyusutan bulanan, pelepasan/penghapusan aset.",
    "6. **Laporan Owner** (3 SOP, 9 WI): mingguan/bulanan, MIS Reports, arus kas, Riwayat Mesin, Omzet.",
    "7. **Master Data** (3 SOP, 8 WI): produk, customer & vendor (pajak Coretax, termin, batas kredit), `SOP-MD-03`.",
    "8. **Maintenance** (1 SOP, 4 WI): `WH/Perbaikan`, scrap sparepart (`65110080`), biaya perbaikan via `PCR`.",
    "9. **Stock Opname** (1 SOP, 4 WI): hitung fisik per `Tanggal Hitung`, opname kuartalan, `Apply`, `Undo`.",
    "Coba tanyakan topik spesifik (misalnya `/jss batal PO`, `/jss rekonsiliasi bank`, atau `/jss peran admin vs eva`). Untuk penalaran AI penuh bebas topik, Anda juga dapat menambahkan **Gemini API Key** di menu Pengaturan."
  ].join("\n");
}

function localGeneralAnswer(query) {
  return `Saya **Tanya Andika** (Mode Umum). Untuk membuka basis pengetahuan **SOP & WI CV Java Super Sewing**, ketik \`/jss\` di pesan Anda.\n\nSaat ini belum ada **Gemini API Key** yang dipasang di browser, sehingga jawaban bebas menggunakan mode offline ringan. Klik **Pengaturan Gemini API** di sidebar jika ingin mengaktifkan jawaban AI penuh untuk pertanyaan umum.`;
}

async function callGeminiAPI(apiKey, model, prompt, isJss) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = {
    systemInstruction: {
      parts: [
        {
          text: isJss
            ? SYSTEM_PROMPT_JSS
            : "Anda adalah Tanya Andika, asisten AI berbahasa Indonesia yang ramah, ringkas, dan membantu."
        }
      ]
    },
    contents: [
      ...history.slice(-8).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }]
      })),
      { role: "user", parts: [{ text: prompt }] }
    ]
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!reply) throw new Error("Respons kosong dari API");
  return reply;
}

async function handleSend(rawText) {
  const text = rawText.trim();
  if (!text) return;

  if (text.toLowerCase() === "/selesai") {
    jssMode = false;
    updateModeUI();
    addMessage("user", text);
    addMessage("assistant", "Mode `/jss` dinonaktifkan. Anda kembali ke **Mode Umum** Tanya Andika.");
    return;
  }

  const triggeredJss = /(^|\s)\/jss(\s|$)/i.test(text);
  if (triggeredJss) {
    jssMode = true;
    updateModeUI();
  }

  addMessage("user", text);
  history.push({ role: "user", text });

  const cleanPrompt = text.replace(/(^|\s)\/jss(\s|$)/gi, " ").trim() || "daftar 9 area sop dan wi cv java super sewing";
  const apiKey = (localStorage.getItem("ta_gemini_key") || "").trim();
  const model = (localStorage.getItem("ta_gemini_model") || "gemini-2.5-flash").trim();

  let reply = "";
  if (apiKey) {
    try {
      reply = await callGeminiAPI(apiKey, model, cleanPrompt, jssMode);
    } catch (err) {
      reply = jssMode
        ? localJssAnswer(cleanPrompt) + `\n\n*(Catatan: panggilan Gemini API gagal — ${err.message}, menampilkan jawaban basis lokal `/jss`.)*`
        : `Gagal menghubungi Gemini API (${err.message}). Periksa API key Anda di menu Pengaturan.`;
    }
  } else {
    reply = jssMode ? localJssAnswer(cleanPrompt) : localGeneralAnswer(cleanPrompt);
  }

  history.push({ role: "assistant", text: reply });
  addMessage("assistant", reply, jssMode);
}

// Events
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = userInput.value;
  userInput.value = "";
  handleSend(val);
});

userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    chatForm.requestSubmit();
  }
});

toggleJssBtn.addEventListener("click", () => {
  jssMode = !jssMode;
  updateModeUI();
});

newChatBtn.addEventListener("click", () => {
  history = [];
  jssMode = false;
  updateModeUI();
  messagesEl.innerHTML = "";
  addMessage(
    "assistant",
    "Percakapan baru dimulai. Ketik `/jss` di pesan Anda untuk masuk ke mode SOP & WI **CV Java Super Sewing**."
  );
});

clearBtn.addEventListener("click", () => {
  messagesEl.innerHTML = "";
});

document.querySelectorAll(".quick-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const prompt = btn.getAttribute("data-prompt");
    handleSend(prompt);
  });
});

openSettingsBtn.addEventListener("click", () => {
  loadSettings();
  settingsStatus.textContent = "";
  settingsModal.classList.remove("hidden");
});

closeSettingsBtn.addEventListener("click", () => {
  settingsModal.classList.add("hidden");
});

saveSettingsBtn.addEventListener("click", () => {
  localStorage.setItem("ta_gemini_key", apiKeyInput.value.trim());
  localStorage.setItem("ta_gemini_model", modelInput.value.trim() || "gemini-2.5-flash");
  settingsStatus.textContent = "Pengaturan berhasil disimpan di browser.";
});

resetKeyBtn.addEventListener("click", () => {
  localStorage.removeItem("ta_gemini_key");
  apiKeyInput.value = "";
  settingsStatus.textContent = "API Key dihapus. Kembali ke mode lokal bawaan.";
});

updateModeUI();
