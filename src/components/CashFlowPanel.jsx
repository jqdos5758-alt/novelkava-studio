import React, { useState, useMemo } from "react";
import { collection, addDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { ArrowUpCircle, ArrowDownCircle, Wallet, Trash2, PlusCircle } from "lucide-react";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

export default function CashFlowPanel({ cashFlows, userName }) {
  const today = new Date().toISOString().split("T")[0];
  const [period, setPeriod] = useState("BULANAN"); // HARIAN | MINGGUAN | BULANAN | TAHUNAN
  const [type, setType] = useState("IN");
  const [date, setDate] = useState(today);
  const [category, setCategory] = useState("Komisi TikTok");
  const [accountTag, setAccountTag] = useState("MS Glow");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTypeChange = (newType) => {
    setType(newType);
    setCategory(newType === "IN" ? "Komisi TikTok" : "Alat Konten & Kamera");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    setLoading(true);
    try {
      await addDoc(collection(db, "cash_flows"), {
        date,
        type,
        source: "MANUAL",
        category,
        accountTag,
        amount: Number(amount),
        description: description || "-",
        createdBy: userName,
        createdAt: new Date().toISOString(),
      });
      setAmount("");
      setDescription("");
    } catch (err) {
      alert("Gagal menyimpan transaksi: " + err.message);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Hapus catatan kas ini?")) return;
    await deleteDoc(doc(db, "cash_flows", id));
  };

  const filteredFlows = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear().toString();
    const currentMonth = now.toISOString().slice(0, 7);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];

    return cashFlows
      .filter((item) => {
        if (period === "HARIAN") return item.date === today;
        if (period === "MINGGUAN") return item.date >= sevenDaysAgo && item.date <= today;
        if (period === "BULANAN") return item.date?.startsWith(currentMonth);
        if (period === "TAHUNAN") return item.date?.startsWith(currentYear);
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [cashFlows, period, today]);

  const summary = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    filteredFlows.forEach((item) => {
      if (item.type === "IN") totalIn += Number(item.amount || 0);
      else totalOut += Number(item.amount || 0);
    });
    return { totalIn, totalOut, net: totalIn - totalOut };
  }, [filteredFlows]);

  return (
    <div className="space-y-6">
      {/* Filter Periode */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
        <div>
          <h2 className="text-lg font-bold text-white">Arus Kas Studio (Hybrid Cash Flow)</h2>
          <p className="text-xs text-slate-400">
            Input manual komisi & belanja alat • Potong otomatis saat gaji karyawan disetujui
          </p>
        </div>
        <div className="flex gap-2">
          {["HARIAN", "MINGGUAN", "BULANAN", "TAHUNAN"].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                period === p
                  ? "bg-pink-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Kartu Ringkasan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-emerald-500/30 p-5 rounded-xl">
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-semibold uppercase">Uang Masuk ({period})</span>
            <ArrowUpCircle className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-white">{formatRp(summary.totalIn)}</p>
        </div>

        <div className="bg-slate-900 border border-rose-500/30 p-5 rounded-xl">
          <div className="flex items-center justify-between text-rose-400 mb-2">
            <span className="text-xs font-semibold uppercase">Uang Keluar ({period})</span>
            <ArrowDownCircle className="w-5 h-5" />
          </div>
          <p className="text-2xl font-bold text-white">{formatRp(summary.totalOut)}</p>
        </div>

        <div className="bg-slate-900 border border-cyan-500/30 p-5 rounded-xl">
          <div className="flex items-center justify-between text-cyan-400 mb-2">
            <span className="text-xs font-semibold uppercase">Saldo Bersih ({period})</span>
            <Wallet className="w-5 h-5" />
          </div>
          <p
            className={`text-2xl font-bold ${
              summary.net >= 0 ? "text-cyan-400" : "text-rose-400"
            }`}
          >
            {formatRp(summary.net)}
          </p>
        </div>
      </div>

      {/* Form Input Manual */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-white flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-pink-500" /> Catat Transaksi Manual
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleTypeChange("IN")}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                type === "IN"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              + Uang Masuk
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("OUT")}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                type === "OUT"
                  ? "bg-rose-600 text-white"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              - Uang Keluar (Alat/Ops)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          >
            {type === "IN" ? (
              <>
                <option value="Komisi TikTok">Komisi TikTok Affiliate</option>
                <option value="Komisi Shopee">Komisi Shopee Video</option>
                <option value="Modal / Lainnya">Suntikan Modal / Lainnya</option>
              </>
            ) : (
              <>
                <option value="Alat Konten & Kamera">Alat Support (Kamera/Mic/Lighting)</option>
                <option value="Sampel Produk">Beli Sampel Produk</option>
                <option value="Operasional Studio">Operasional (Kuota/Listrik/Properti)</option>
                <option value="Pengeluaran Lain">Pengeluaran Lainnya</option>
              </>
            )}
          </select>

          <select
            value={accountTag}
            onChange={(e) => setAccountTag(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="MS Glow">Akun MS Glow Skincare</option>
            <option value="Buku">Akun Buku</option>
            <option value="Fashion">Akun Fashion / Baju Adat</option>
            <option value="Palugada">Akun Palugada</option>
            <option value="Shopee">Shopee Video</option>
            <option value="Umum Studio">Umum Studio</option>
          </select>

          <input
            type="number"
            placeholder="Nominal (Rp)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />

          <input
            type="text"
            placeholder="Keterangan (mis: Beli tripod / Cair komisi)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-pink-600 hover:bg-pink-500 text-white text-sm font-semibold px-5 py-2 rounded-lg transition"
        >
          {loading ? "Menyimpan..." : "Simpan ke Buku Kas"}
        </button>
      </form>

      {/* Tabel Riwayat Transaksi */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Jenis</th>
                <th className="p-3">Kategori & Akun</th>
                <th className="p-3">Keterangan</th>
                <th className="p-3 text-right">Nominal</th>
                <th className="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {filteredFlows.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-slate-500">
                    Belum ada transaksi kas pada periode {period.toLowerCase()} ini.
                  </td>
                </tr>
              ) : (
                filteredFlows.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40">
                    <td className="p-3 whitespace-nowrap">{item.date}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          item.type === "IN"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-rose-500/20 text-rose-400"
                        }`}
                      >
                        {item.type === "IN" ? "MASUK" : "KELUAR"}
                      </span>
                      {item.source === "AUTO_PAYROLL" && (
                        <span className="ml-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300">
                          AUTO GAJI
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="font-medium text-white">{item.category}</div>
                      <div className="text-xs text-slate-400">{item.accountTag}</div>
                    </td>
                    <td className="p-3 text-slate-300">{item.description}</td>
                    <td
                      className={`p-3 text-right font-bold whitespace-nowrap ${
                        item.type === "IN" ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {item.type === "IN" ? "+" : "-"} {formatRp(item.amount)}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}