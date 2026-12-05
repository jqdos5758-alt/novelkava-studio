import React, { useState } from "react";
import { collection, addDoc, deleteDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { Wallet, ArrowUpCircle, ArrowDownCircle, Trash2 } from "lucide-react";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

export const ECOSYSTEM_ACCOUNTS = [
  "@nilakartika (Homeliving)",
  "@MamaNovelkafa (Fashion)",
  "@bukunyanila (Buku & Mainan)",
  "@nkspill (Mix & Random)",
  "@naystore1 (Buku & Mainan)",
  "@neelaputry (Fashion & Mix)",
  "@teman.kulitmu (MS Glow)",
  "@buku.kita (Buku & Mainan)",
  "Shopee Video / FB / IG",
  "Operasional Umum Studio",
];

export default function CashFlowPanel({ cashFlows = [], userName = "Admin" }) {
  const today = new Date().toISOString().split("T")[0];
  const [type, setType] = useState("IN");
  const [accountTag, setAccountTag] = useState(ECOSYSTEM_ACCOUNTS[0]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today);
  const [saving, setSaving] = useState(false);

  const totalIncome = cashFlows
    .filter((t) => t.type === "IN")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const totalExpense = cashFlows
    .filter((t) => t.type === "OUT")
    .reduce((acc, t) => acc + Number(t.amount || 0), 0);

  const netBalance = totalIncome - totalExpense;

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      return alert("Masukkan nominal rupiah yang valid.");
    }
    setSaving(true);
    try {
      await addDoc(collection(db, "cash_flows"), {
        type,
        accountTag,
        amount: Number(amount),
        note: note.trim() || (type === "IN" ? "Pencairan Komisi Affiliate" : "Pengeluaran Studio"),
        date,
        recordedBy: userName,
        createdAt: new Date().toISOString(),
      });
      setAmount("");
      setNote("");
    } catch (err) {
      alert("Gagal menyimpan transaksi: " + err.message);
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Hapus catatan transaksi ini?")) {
      await deleteDoc(doc(db, "cash_flows", id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-[#0B1224] border border-slate-800 p-4 rounded-2xl">
          <div className="text-xs text-slate-400">Total Pemasukan Komisi</div>
          <div className="text-xl font-bold text-emerald-400 mt-1">{formatRp(totalIncome)}</div>
        </div>
        <div className="bg-[#0B1224] border border-slate-800 p-4 rounded-2xl">
          <div className="text-xs text-slate-400">Total Pengeluaran & Gaji</div>
          <div className="text-xl font-bold text-rose-400 mt-1">{formatRp(totalExpense)}</div>
        </div>
        <div className="bg-[#0B1224] border border-slate-800 p-4 rounded-2xl">
          <div className="text-xs text-slate-400">Saldo Bersih Studio</div>
          <div className="text-xl font-bold text-cyan-400 mt-1">{formatRp(netBalance)}</div>
        </div>
      </div>

      <form
        onSubmit={handleAddTransaction}
        className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4"
      >
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Wallet className="w-5 h-5 text-emerald-400" /> Catat Arus Kas & Komisi 8 Akun
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            <option value="IN">Pemasukan (Komisi)</option>
            <option value="OUT">Pengeluaran (Biaya/Gaji)</option>
          </select>

          <select
            value={accountTag}
            onChange={(e) => setAccountTag(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            {ECOSYSTEM_ACCOUNTS.map((acc) => (
              <option key={acc} value={acc}>
                {acc}
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Nominal (Rp)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            placeholder="Keterangan (Misal: Cair Komisi Minggu 1)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-5 py-2.5 rounded-xl"
        >
          {saving ? "Menyimpan..." : "+ Simpan ke Buku Kas"}
        </button>
      </form>

      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-3">
        <h3 className="text-base font-bold text-white">Riwayat Mutasi Buku Kas</h3>
        {cashFlows.length === 0 ? (
          <p className="text-sm text-slate-400">Belum ada transaksi tercatat.</p>
        ) : (
          <div className="space-y-2">
            {cashFlows.map((t) => (
              <div
                key={t.id}
                className="bg-[#060B19] border border-slate-800 p-3.5 rounded-xl flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  {t.type === "IN" ? (
                    <ArrowUpCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <ArrowDownCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <div className="text-sm font-bold text-white">
                      {t.accountTag || "Umum"}{" "}
                      <span className="text-xs font-normal text-slate-400">• {t.date}</span>
                    </div>
                    <div className="text-xs text-slate-400">{t.note}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-bold ${
                      t.type === "IN" ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {t.type === "IN" ? "+" : "-"} {formatRp(t.amount)}
                  </span>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="text-slate-500 hover:text-rose-400"
                    title="Hapus"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}