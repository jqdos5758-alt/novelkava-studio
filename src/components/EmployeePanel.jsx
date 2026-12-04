import React, { useState } from "react";
import { collection, addDoc, updateDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { generatePayslipPDF } from "../utils/generatePayslip";
import CaptionGenerator from "./CaptionGenerator";
import { Clock, Send, FileDown, CalendarCheck } from "lucide-react";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

const TIKTOK_ACCOUNTS = [
  { group: "Host Nila (4 Akun)", items: [
    "@nilakartika (Homeliving)",
    "@MamaNovelkafa (Fashion)",
    "@bukunyanila (Buku & Mainan Edukasi)",
    "@nkspill (Mix & Random)",
  ]},
  { group: "Host Arini (2 Akun)", items: [
    "@naystore1 (Buku & Mainan Edukasi)",
    "@neelaputry (Fashion & Mix)",
  ]},
  { group: "Host Ilma (2 Akun)", items: [
    "@teman.kulitmu (MS Glow Skincare)",
    "@buku.kita (Buku & Mainan Edukasi)",
  ]},
  { group: "Editor & Distribusi (Lia)", items: [
    "Edit Video Nila + Mirror Shopee, FB & IG",
  ]},
];

export default function EmployeePanel({ currentUser, shifts, reports, policies }) {
  const today = new Date().toISOString().split("T")[0];
  const [account, setAccount] = useState("@nilakartika (Homeliving)");
  const [liveHours, setLiveHours] = useState("4");
  const [videosUploaded, setVideosUploaded] = useState("0");
  const [shopeeMirrored, setShopeeMirrored] = useState(false);
  const [socialDistributed, setSocialDistributed] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const myShifts = shifts.filter((s) => s.userId === currentUser.id);
  const myPolicies = policies.filter((p) => p.userId === currentUser.id);

  const handleClockAction = async (shift, type) => {
    const timeNow = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    if (type === "IN") {
      await updateDoc(doc(db, "shifts", shift.id), {
        clockIn: timeNow,
        status: "Sedang Bertugas",
      });
    } else {
      await updateDoc(doc(db, "shifts", shift.id), {
        clockOut: timeNow,
        status: "Selesai",
      });
    }
  };

  const handleSendReport = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addDoc(collection(db, "reports"), {
        date: today,
        userId: currentUser.id,
        userName: currentUser.name,
        division: currentUser.division,
        account,
        liveHours: Number(liveHours || 0),
        videosUploaded: Number(videosUploaded || 0),
        shopeeMirrored,
        socialDistributed,
        notes: notes || "-",
        verified: false,
        createdAt: new Date().toISOString(),
      });
      setNotes("");
      alert("Laporan kerja berhasil dikirim ke Owner!");
    } catch (err) {
      alert("Gagal mengirim laporan: " + err.message);
    }
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      {/* 1. JADWAL SHIFT & ABSENSI REAL-TIME */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-pink-500" /> Jadwal Shift & Absensi Harian
        </h3>

        {myShifts.length === 0 ? (
          <p className="text-sm text-slate-400">Belum ada jadwal shift yang diterbitkan Owner.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myShifts.map((s) => (
              <div
                key={s.id}
                className="bg-[#060B19] border border-slate-800 p-4 rounded-xl flex items-center justify-between"
              >
                <div>
                  <div className="text-xs text-pink-400 font-semibold">{s.date}</div>
                  <div className="font-bold text-white text-sm">{s.shiftSlot}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    Masuk: <span className="text-emerald-400">{s.clockIn}</span> • Pulang:{" "}
                    <span className="text-rose-400">{s.clockOut}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {s.clockIn === "-" && (
                    <button
                      onClick={() => handleClockAction(s, "IN")}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                    >
                      Absen Masuk
                    </button>
                  )}
                  {s.clockIn !== "-" && s.clockOut === "-" && (
                    <button
                      onClick={() => handleClockAction(s, "OUT")}
                      className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                    >
                      Absen Pulang
                    </button>
                  )}
                  {s.clockOut !== "-" && (
                    <span className="text-xs text-cyan-400 font-semibold">✓ Selesai</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* GENERATOR CAPTION TIKTOK & SHOPEE <= 150 KARAKTER */}
      <CaptionGenerator />

      {/* 2. FORM LAPORAN KERJA HARIAN */}
      <form
        onSubmit={handleSendReport}
        className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4"
      >
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-cyan-400" /> Input Laporan Kerja Harian ({currentUser.name})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Akun TikTok / Tugas</label>
            <select
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              {TIKTOK_ACCOUNTS.map((grp) => (
                <optgroup key={grp.group} label={grp.group}>
                  {grp.items.map((acc) => (
                    <option key={acc} value={acc}>
                      {acc}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Durasi Live (Jam)</label>
            <input
              type="number"
              step="0.5"
              value={liveHours}
              onChange={(e) => setLiveHours(e.target.value)}
              className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Jumlah Video Selesai / Upload</label>
            <input
              type="number"
              value={videosUploaded}
              onChange={(e) => setVideosUploaded(e.target.value)}
              className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={shopeeMirrored}
              onChange={(e) => setShopeeMirrored(e.target.checked)}
              className="w-4 h-4 accent-emerald-500"
            />
            Mirroring ke <strong>Shopee Video</strong>
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={socialDistributed}
              onChange={(e) => setSocialDistributed(e.target.checked)}
              className="w-4 h-4 accent-cyan-500"
            />
            Posting Link Shopee ke <strong>Facebook & Instagram</strong>
          </label>
        </div>

        <input
          type="text"
          placeholder="Catatan sesi live / judul video / kendala hari ini..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
        />

        <button
          type="submit"
          disabled={submitting}
          className="bg-pink-600 hover:bg-pink-500 text-white font-semibold text-sm px-5 py-2.5 rounded-xl inline-flex items-center gap-2"
        >
          <Send className="w-4 h-4" /> {submitting ? "Mengirim..." : "Kirim Laporan ke Owner"}
        </button>
      </form>

      {/* 3. RIWAYAT GAJI & DOWNLOAD SLIP PDF */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <FileDown className="w-5 h-5 text-emerald-400" /> Slip Gaji Bulanan Resmi
        </h3>
        {myPolicies.length === 0 ? (
          <p className="text-sm text-slate-400">Belum ada slip gaji yang diterbitkan untuk periode ini.</p>
        ) : (
          <div className="space-y-2">
            {myPolicies.map((pol) => (
              <div
                key={pol.id}
                className="bg-[#060B19] border border-slate-800 p-4 rounded-xl flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-white">Periode {pol.month}</div>
                  <div className="text-xs text-slate-400">
                    Total Diterima:{" "}
                    <span className="text-emerald-400 font-bold">{formatRp(pol.totalNet)}</span>
                  </div>
                </div>
                <button
                  onClick={() => generatePayslipPDF(currentUser, pol)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5"
                >
                  <FileDown className="w-4 h-4" /> Unduh Slip PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}