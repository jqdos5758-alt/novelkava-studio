import React, { useState, useMemo } from "react";
import { Sparkles, Copy, Check, ShieldAlert } from "lucide-react";

const NICHE_PRESETS = {
  "MS Glow": {
    hook: "Kulit kusam & bekas jerawat mulai memudar kalau rutin pakai rangkaian ini ✨",
    cta: "Cek keranjang kuning sebelum stok paketnya habis!",
    tiktokTags: "#msglow #skincareviral #glowingskin #perawatanwajah #skincareroutine",
    shopeeTags: "#msglow #skincare #glowing #perawatan #fyp",
  },
  Homeliving: {
    hook: "Sudut rumah langsung kelihatan lebih rapi & estetik pakai perlengkapan ini 🏡",
    cta: "Amankan stoknya di keranjang sebelum kehabisan warna favorit!",
    tiktokTags: "#homeliving #dekorasirumah #perlengkapanrumah #rumahminimalis #homefinds",
    shopeeTags: "#homeliving #dekorasi #rumah #estetik #fyp",
  },
  "Buku & Mainan": {
    hook: "Bikin anak betah main sambil belajar tanpa ketergantungan gadget 📚🧩",
    cta: "Pilih seri lengkapnya lewat keranjang di bawah!",
    tiktokTags: "#mainanedukasi #bukuanak #rekomendasibuku #parentingindonesia #literasi",
    shopeeTags: "#mainanedukasi #bukuanak #bukubagus #edukasi #fyp",
  },
  Fashion: {
    hook: "Cutting-nya jatuh rapi di badan, bahan adem & nyaman dipakai seharian 👗",
    cta: "Pilih warna favoritmu di keranjang sebelum kehabisan size!",
    tiktokTags: "#ootdfashion #outfitkondangan #bajuadat #fashionwanita #styleinspo",
    shopeeTags: "#ootd #fashion #outfit #baju #fyp",
  },
  "Mix / Spill": {
    hook: "Barang fungsional yang bikin aktivitas harian jauh lebih praktis 🔥",
    cta: "Langsung amankan di keranjang mumpung stok masih ready!",
    tiktokTags: "#barangunik #spillproduk #lifehacks #rekomendasiproduk #produkvirus",
    shopeeTags: "#barangunik #spill #lifehack #praktis #fyp",
  },
};

// Fungsi pembersih otomatis kata "racun" & nominal harga
const sanitizeText = (raw) => {
  if (!raw) return "";
  return raw
    .replace(/\bracun\b/gi, "rekomendasi")
    .replace(/rp\.?\s*\d[\d.,]*/gi, "")
    .replace(/\b\d+[\d.,]*\s*(rb|ribu|jt|juta|k)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
};

export default function CaptionGenerator() {
  const [niche, setNiche] = useState("MS Glow");
  const [productName, setProductName] = useState("");
  const [keyBenefit, setKeyBenefit] = useState("");
  const [copiedType, setCopiedType] = useState("");

  const { tiktokCaption, shopeeCaption, hadBlockedWords } = useMemo(() => {
    const rawCombined = `${productName} ${keyBenefit}`;
    const hadBlocked = /(\bracun\b|rp\.?\s*\d|\d+\s*(rb|ribu|jt|k)\b)/i.test(rawCombined);

    const cleanName = sanitizeText(productName) || "Produk Pilihan";
    const cleanBenefit =
      sanitizeText(keyBenefit) || "Kualitas premium, praktis & nyaman digunakan setiap hari";
    const preset = NICHE_PRESETS[niche];

    // 1. Versi TikTok (Bebas tapi bersih dari harga & kata racun + 5 hashtag)
    const tt = `${preset.hook}\n\n${cleanName} — ${cleanBenefit}.\n${preset.cta}\n\n${preset.tiktokTags}`;

    // 2. Versi Shopee Video (Strict <= 150 karakter termasuk 5 hashtag)
    const tags = preset.shopeeTags;
    const maxBodyLen = 150 - tags.length - 1; // 1 spasi pemisah
    let shortBody = `${cleanName}: ${cleanBenefit}. Cek keranjang!`;
    if (shortBody.length > maxBodyLen) {
      shortBody = shortBody.slice(0, Math.max(10, maxBodyLen - 3)).trim() + "...";
    }
    const sp = `${shortBody} ${tags}`.slice(0, 150);

    return {
      tiktokCaption: tt,
      shopeeCaption: sp,
      hadBlockedWords: hadBlocked,
    };
  }, [niche, productName, keyBenefit]);

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopiedType(label);
    setTimeout(() => setCopiedType(""), 2000);
  };

  return (
    <div className="bg-[#0B1224]/95 border border-cyan-500/40 p-5 rounded-2xl space-y-4 shadow-[0_0_25px_rgba(6,182,212,0.12)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400" /> Generator Caption Anti-Shadowban (TikTok & Shopee)
          </h3>
          <p className="text-xs text-slate-400">
            Otomatis hapus kata terlarang & nominal harga • Shopee Video terkunci maksimal 150 karakter
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {Object.keys(NICHE_PRESETS).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setNiche(n)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                niche === n
                  ? "bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950"
                  : "bg-slate-900 text-slate-300 border border-slate-700 hover:border-cyan-500/50"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {hadBlockedWords && (
        <div className="flex items-center gap-2 text-xs bg-amber-500/15 border border-amber-500/40 text-amber-300 px-3 py-2 rounded-lg">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          Kata "racun" atau nominal harga terdeteksi dan otomatis dibersihkan agar aman dari pelanggaran!
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input
          type="text"
          placeholder="Nama Produk (mis: Paket Whitening MS Glow / Dress Aluna)"
          value={productName}
          onChange={(e) => setProductName(e.target.value)}
          className="bg-[#060B19] border border-slate-700 focus:border-cyan-400 outline-none rounded-xl px-3.5 py-2.5 text-sm text-white"
        />
        <input
          type="text"
          placeholder="Keunggulan Singkat (mis: Bahan rayon adem, busui friendly)"
          value={keyBenefit}
          onChange={(e) => setKeyBenefit(e.target.value)}
          className="bg-[#060B19] border border-slate-700 focus:border-cyan-400 outline-none rounded-xl px-3.5 py-2.5 text-sm text-white"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {/* Output TikTok */}
        <div className="bg-[#060B19] border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-pink-400 uppercase tracking-wider">
                TikTok Affiliate (5 Hashtag)
              </span>
              <span className="text-[11px] text-slate-500">{tiktokCaption.length} kar</span>
            </div>
            <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
              {tiktokCaption}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(tiktokCaption, "TIKTOK")}
            className="w-full bg-slate-800 hover:bg-pink-600 text-white text-xs font-bold py-2 rounded-lg inline-flex items-center justify-center gap-1.5 transition"
          >
            {copiedType === "TIKTOK" ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" /> Tersalin!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> Salin Caption TikTok
              </>
            )}
          </button>
        </div>

        {/* Output Shopee Video <= 150 Karakter */}
        <div className="bg-[#060B19] border border-emerald-500/30 p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Shopee Video Mirroring
              </span>
              <span
                className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
                  shopeeCaption.length <= 150
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-rose-500/20 text-rose-300"
                }`}
              >
                {shopeeCaption.length}/150 kar
              </span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{shopeeCaption}</p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(shopeeCaption, "SHOPEE")}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 rounded-lg inline-flex items-center justify-center gap-1.5 transition"
          >
            {copiedType === "SHOPEE" ? (
              <>
                <Check className="w-4 h-4" /> Tersalin!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" /> Salin Caption Shopee (&le;150)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}