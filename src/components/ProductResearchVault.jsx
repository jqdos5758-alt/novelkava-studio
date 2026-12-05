import React, { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  Copy,
  Check,
  PlusCircle,
  Trash2,
  ExternalLink,
  ShieldCheck,
  Layers,
  FileText,
} from "lucide-react";

const CATEGORIES = [
  {
    id: "Homeliving",
    label: "Homeliving",
    accounts: "@nilakartika",
    defaultHook: "Sudut rumah langsung kelihatan rapi & estetik pakai ini 🏡",
    defaultCta: "Cek keranjang sebelum warna favorit habis!",
    tags: "#homeliving #dekorasirumah #perlengkapanrumah #estetik #fyp",
  },
  {
    id: "MS Glow",
    label: "MS Glow",
    accounts: "@teman.kulitmu",
    defaultHook: "Kulit kusam & bekas jerawat mulai memudar kalau rutin pakai ini ✨",
    defaultCta: "Amankan paketnya di keranjang sekarang!",
    tags: "#msglow #skincare #glowing #perawatanwajah #fyp",
  },
  {
    id: "Buku & Mainan",
    label: "Buku & Mainan",
    accounts: "@naystore1 • @bukunyanila • @buku.kita",
    defaultHook: "Bikin anak betah main sambil belajar tanpa gadget 📚🧩",
    defaultCta: "Pilih seri lengkapnya di keranjang bawah!",
    tags: "#mainanedukasi #bukuanak #bukubagus #edukasi #fyp",
  },
  {
    id: "Fashion",
    label: "Fashion",
    accounts: "@MamaNovelkafa • @neelaputry",
    defaultHook: "Cutting-nya jatuh rapi di badan, bahan adem dipakai seharian 👗",
    defaultCta: "Amankan size kamu di keranjang sebelum habis!",
    tags: "#ootd #fashion #outfit #baju #fyp",
  },
  {
    id: "Mix / Spill",
    label: "Mix / Spill",
    accounts: "@nkspill",
    defaultHook: "Barang fungsional yang bikin aktivitas harian jauh lebih praktis 🔥",
    defaultCta: "Langsung amankan di keranjang mumpung ready!",
    tags: "#barangunik #spill #lifehack #praktis #fyp",
  },
];

// Pembersih otomatis kata terlarang ("racun") & nominal harga agar aman shadowban
const buildSafeShopeeCaption = (productName, hook, cta, tags) => {
  const clean = (str) =>
    (str || "")
      .replace(/\bracun\b/gi, "spill")
      .replace(/rp\.?\s?\d+([.,]\d+)*/gi, "")
      .replace(/\s+/g, " ")
      .trim();

  const base = `${clean(productName)} — ${clean(hook)} ${clean(cta)} ${clean(tags)}`.trim();
  return base.length > 150 ? base.slice(0, 147).trim() + "..." : base;
};

// Konversi otomatis caption aman untuk Instagram Reels & Facebook
const buildMetaCaption = (productName, hookText, mainShopeeLink) => {
  const cleanHook = (hookText || "")
    .replace(/keranjang kuning/gi, "link di bio / komentar")
    .replace(/cek keranjang/gi, "cek link produk")
    .replace(/di keranjang/gi, "di link produk");

  const metaTags = "#reelsinstagram #rekomendasiproduk #spillproduk #belanjaonline #affiliate";
  const linkLine = mainShopeeLink ? `\n🛒 Link produk Shopee: ${mainShopeeLink}` : "";

  return `${productName} ✨\n${cleanHook}\n👉 Cek link produknya di Bio IG atau kolom komentar FB!${linkLine}\n\n${metaTags}`;
};

export default function ProductResearchVault({ currentUser }) {
  const [products, setProducts] = useState([]);
  const [activeCat, setActiveCat] = useState("Homeliving");
  const [copiedKey, setCopiedKey] = useState(null);
  const [quickSearch, setQuickSearch] = useState("");

  // State Form Tambah Paket Produk (1 Caption + Maksimal 6 Link Shopee)
  const [formCat, setFormCat] = useState("Homeliving");
  const [prodName, setProdName] = useState("");
  const [customCaption, setCustomCaption] = useState("");
  const [links, setLinks] = useState(["", "", "", "", "", ""]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "product_vault"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setProducts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  const handleLinkChange = (index, value) => {
    const updated = [...links];
    updated[index] = value;
    setLinks(updated);
  };

  const handleAutoCaption = () => {
    const catObj = CATEGORIES.find((c) => c.id === formCat) || CATEGORIES[0];
    const title = prodName.trim() || "Produk Pilihan";
    const generated = buildSafeShopeeCaption(
      title,
      catObj.defaultHook,
      catObj.defaultCta,
      catObj.tags
    );
    setCustomCaption(generated);
  };

  const handleSavePacket = async (e) => {
    e.preventDefault();
    const validLinks = links.map((l) => l.trim()).filter(Boolean);
    if (!prodName.trim() || validLinks.length === 0) {
      return alert("Nama Produk dan minimal 1 Link Seller Shopee wajib diisi!");
    }

    const catObj = CATEGORIES.find((c) => c.id === formCat) || CATEGORIES[0];
    const finalCaption = customCaption.trim()
      ? buildSafeShopeeCaption(customCaption, "", "", "")
      : buildSafeShopeeCaption(
          prodName.trim(),
          catObj.defaultHook,
          catObj.defaultCta,
          catObj.tags
        );

    setSaving(true);
    try {
      await addDoc(collection(db, "product_vault"), {
        category: formCat,
        name: prodName.trim(),
        caption: finalCaption,
        shopeeLinks: validLinks,
        addedBy: currentUser?.name || "Tim Studio",
        createdAt: new Date().toISOString(),
      });
      setProdName("");
      setCustomCaption("");
      setLinks(["", "", "", "", "", ""]);
      setActiveCat(formCat);
      alert(`Paket "${prodName.trim()}" (${validLinks.length} Link) siap dipakai di menu ${formCat}!`);
    } catch (err) {
      alert("Gagal menyimpan paket produk: " + err.message);
    }
    setSaving(false);
  };

  const handleCopy = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Hapus paket produk ini?")) {
      await deleteDoc(doc(db, "product_vault", id));
    }
  };

  const openShopeeSearch = () => {
    const kw = encodeURIComponent(quickSearch.trim() || activeCat);
    window.open(
      `https://shopee.co.id/search?keyword=${kw}&order=desc&page=0&ratingFilter=4&sortBy=sales`,
      "_blank"
    );
  };

  const filteredProducts = products.filter((p) => p.category === activeCat);
  const currentCatObj = CATEGORIES.find((c) => c.id === activeCat) || CATEGORIES[0];

  return (
    <div className="space-y-6">
      {/* 1. MENU KATEGORI SATU PINTU */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-pink-500" /> Bank Satu Pintu: Caption & 6 Link Seller
          </h3>
          <span className="text-xs text-cyan-400 font-semibold">
            Akun: {currentCatObj.accounts}
          </span>
        </div>

        {/* Tombol Kategori */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const count = products.filter((p) => p.category === cat.id).length;
            const isActive = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  isActive
                    ? "bg-pink-600 text-white shadow-lg shadow-pink-600/25"
                    : "bg-[#060B19] text-slate-300 border border-slate-800 hover:border-slate-600"
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] ${
                    isActive ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Daftar Paket Produk */}
        {filteredProducts.length === 0 ? (
          <div className="bg-[#060B19] border border-dashed border-slate-800 p-6 rounded-xl text-center text-sm text-slate-400">
            Belum ada paket produk di kategori <strong className="text-white">{activeCat}</strong>.
            Tambahkan lewat form di bawah agar sekali buka langsung copas caption + 6 link seller!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {filteredProducts.map((item) => (
              <div
                key={item.id}
                className="bg-[#060B19] border border-slate-800 p-4 rounded-2xl space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-white text-base">{item.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {item.shopeeLinks?.length || 0} Link Seller • Input: {item.addedBy}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-slate-500 hover:text-rose-400 p-1"
                    title="Hapus Paket"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Kotak Caption Shopee & IG/FB */}
                <div className="bg-[#0B1224] border border-slate-800 p-3 rounded-xl space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-semibold text-cyan-400 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> Shopee ({item.caption?.length || 0}/150)
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(`cap-${item.id}`, item.caption)}
                        className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1"
                      >
                        {copiedKey === `cap-${item.id}` ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Shopee OK
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Caption Shopee
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `meta-${item.id}`,
                            buildMetaCaption(
                              item.name,
                              item.caption.split("—")[1]?.split("#")[0]?.trim() || item.caption,
                              item.shopeeLinks?.[0]
                            )
                          )
                        }
                        className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1"
                      >
                        {copiedKey === `meta-${item.id}` ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> IG/FB OK
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Caption IG & FB
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.caption}</p>
                </div>

                {/* Grid 1 - 6 Tombol Copas Link Seller */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400">
                    Link Seller Terkurasi (Klik untuk Copas):
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(item.shopeeLinks || []).map((lnk, idx) => {
                      const key = `lnk-${item.id}-${idx}`;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleCopy(key, lnk)}
                          className={`text-xs font-bold py-2 px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 transition ${
                            copiedKey === key
                              ? "bg-emerald-600 text-white"
                              : "bg-orange-600/90 hover:bg-orange-500 text-white"
                          }`}
                        >
                          {copiedKey === key ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Link {idx + 1} OK
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" /> Link Seller {idx + 1}
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. FORM INPUT PAKET BARU (1 CAPTION + HINGGA 6 LINK SELLER) */}
      <form
        onSubmit={handleSavePacket}
        className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-emerald-400" /> Tambah Paket Produk Baru (1 Caption + 6 Link)
          </h3>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Cari seller di Shopee..."
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white w-44"
            />
            <button
              type="button"
              onClick={openShopeeSearch}
              className="bg-slate-800 hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-xl inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Buka Shopee
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Kategori Menu</label>
            <select
              value={formCat}
              onChange={(e) => setFormCat(e.target.value)}
              className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.accounts})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">
              Nama Produk (Misal: Rak Bumbu Dapur Estetik)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ketik nama produk..."
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="flex-1 bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
              <button
                type="button"
                onClick={handleAutoCaption}
                className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl whitespace-nowrap"
              >
                Auto-Buat Caption
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Caption Shopee Video (Otomatis &le; 150 karakter, bebas kata terlarang & harga)</span>
            <span className={customCaption.length > 150 ? "text-rose-400 font-bold" : "text-emerald-400"}>
              {customCaption.length}/150 karakter
            </span>
          </div>
          <textarea
            rows={2}
            placeholder="Klik 'Auto-Buat Caption' di atas atau ketik caption singkat di sini..."
            value={customCaption}
            onChange={(e) => setCustomCaption(e.target.value)}
            className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300 font-semibold">
              Tempel Maksimal 6 Link Seller Shopee:
            </span>
            <span className="text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Kriteria: Star+/Mall • Rating &ge; 4.8 • Stok Aman
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {links.map((val, idx) => (
              <input
                key={idx}
                type="url"
                placeholder={`Link Seller Shopee ${idx + 1} ${idx === 0 ? "(Wajib)" : "(Opsional)"}`}
                value={val}
                onChange={(e) => handleLinkChange(idx, e.target.value)}
                className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-5 py-2.5 rounded-xl"
        >
          {saving ? "Menyimpan..." : "+ Simpan Paket ke Menu Kategori"}
        </button>
      </form>
    </div>
  );
}