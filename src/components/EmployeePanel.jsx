import React, { useState, useMemo } from "react";
import { collection, addDoc, updateDoc, doc } from "firebase/firestore";
import { db } from "../firebase";
import { generatePayslipPDF } from "../utils/generatePayslip";
import CaptionGenerator from "./CaptionGenerator";
import {
  Clock,
  Send,
  FileDown,
  CalendarCheck,
  BarChart3,
  Trophy,
  MessageSquareWarning,
} from "lucide-react";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

const formatCompactRp = (num) => {
  const n = Number(num || 0);
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}Jt`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(0)}rb`;
  return `${n}`;
};

const TIKTOK_ACCOUNTS = [
  {
    group: "Khusus Live Streaming (Estafet 05:00 - 13:00)",
    items: ["LIVE @teman.kulitmu (MS Glow Skincare)"],
  },
  {
    group: "Produksi Video — Host Nila (4 Akun)",
    items: [
      "@nilakartika (Homeliving)",
      "@MamaNovelkafa (Fashion)",
      "@bukunyanila (Buku & Mainan Edukasi)",
      "@nkspill (Mix & Random)",
    ],
  },
  {
    group: "Produksi Video — Host Arini (2 Akun)",
    items: [
      "@naystore1 (Buku & Mainan Edukasi)",
      "@neelaputry (Fashion & Mix)",
    ],
  },
  {
    group: "Produksi Video — Host Ilma (2 Akun)",
    items: [
      "@teman.kulitmu (Video MS Glow)",
      "@buku.kita (Buku & Mainan Edukasi)",
    ],
  },
  {
    group: "Editor & Distribusi Freelance — Lia",
    items: ["Edit Video Nila + Mirror Shopee, FB & IG"],
  },
];

// Pemetaan akun yang dipegang tiap personel untuk grafik komisi 6 hari terakhir
const getOwnedAccountPrefixes = (user) => {
  const lower = `${user?.name || ""} ${user?.division || ""}`.toLowerCase();
  if (lower.includes("arini")) return ["@naystore1", "@neelaputry"];
  if (lower.includes("ilma")) return ["@teman.kulitmu", "@buku.kita"];
  if (lower.includes("lia")) return ["Shopee Video", "@nilakartika", "@MamaNovelkafa", "@bukunyanila", "@nkspill"];
  if (lower.includes("nila")) return ["@nilakartika", "@MamaNovelkafa", "@bukunyanila", "@nkspill", "@teman.kulitmu"];
  return ["@"];
};

export default function EmployeePanel({
  currentUser,
  users = [],
  shifts = [],
  reports = [],
  policies = [],
  cashFlows = [],
  evaluations = [],
}) {
  const today = new Date().toISOString().split("T")[0];
  const [account, setAccount] = useState("LIVE @teman.kulitmu (MS Glow Skincare)");
  const [liveHours, setLiveHours] = useState("0");
  const [videosUploaded, setVideosUploaded] = useState("0");
  const [shopeeMirrored, setShopeeMirrored] = useState(false);
  const [socialDistributed, setSocialDistributed] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isLiveSession = account.startsWith("LIVE ");
  const myShifts = shifts.filter((s) => s.userId === currentUser.id);
  const myPolicies = policies.filter((p) => p.userId === currentUser.id);
  const myEvaluations = evaluations
    .filter((ev) => ev.userId === currentUser.id)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

  // 1. Grafik Batang Neon: Komisi Akun Pegangan User (Hari Ini s/d 5 Hari Lalu = 6 Hari)
  const commission6Days = useMemo(() => {
    const prefixes = getOwnedAccountPrefixes(currentUser);
    const days = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().split("T")[0];
      const label =
        i === 0
          ? "Hari Ini"
          : d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
      const total = cashFlows
        .filter(
          (c) =>
            c.type === "IN" &&
            c.date === iso &&
            prefixes.some((p) => (c.accountTag || "").startsWith(p))
        )
        .reduce((s, x) => s + Number(x.amount || 0), 0);
      days.push({ iso, label, total });
    }
    const maxVal = Math.max(50000, ...days.map((d) => d.total));
    return days.map((d) => ({
      ...d,
      heightPct: d.total > 0 ? Math.max(18, Math.round((d.total / maxVal) * 100)) : 10,
    }));
  }, [cashFlows, currentUser]);

  // 2. Output Poin Kerja Tim (Leaderboard Kompetitif Seluruh Staf)
  const teamLeaderboard = useMemo(() => {
    const employees = users.filter((u) => u.role === "employee");
    const list = (employees.length > 0 ? employees : [currentUser]).map((u) => {
      const userReps = reports.filter((r) => r.userId === u.id);
      const score = userReps.reduce(
        (s, r) => s + Number(r.liveHours || 0) + Number(r.videosUploaded || 0),
        0
      );
      return {
        id: u.id,
        name: u.name.split(" ")[0],
        score,
        isMe: u.id === currentUser.id,
      };
    });
    const sorted = [...list].sort((a, b) => b.score - a.score);
    const maxScore = Math.max(10, ...sorted.map((b) => b.score));
    return sorted.map((b) => ({
      ...b,
      heightPct: Math.max(18, Math.round((b.score / maxScore) * 100)),
    }));
  }, [users, reports, currentUser]);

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
        liveHours: isLiveSession ? Number(liveHours || 0) : 0,
        videosUploaded: Number(videosUploaded || 0),
        shopeeMirrored,
        socialDistributed,
        notes: notes || "-",
        verified: false,
        createdAt: new Date().toISOString(),
      });
      setLiveHours("0");
      setVideosUploaded("0");
      setNotes("");
      alert("Laporan kerja berhasil dikirim ke Owner!");
    } catch (err) {
      alert("Gagal mengirim laporan: " + err.message);
    }
    setSubmitting(false);
  };

  const ownedAccountsLabel = getOwnedAccountPrefixes(currentUser).slice(0, 3).join(", ");

  return (
    <div className="space-y-6">
      {/* MENU OUTPUT KINERJA, GRAFIK KOMISI 6 HARI & EVALUASI ADMIN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* GRAFIK BATANG NEON: KOMISI AKUN PEGANGAN (HARI INI S/D 5 HARI LALU) */}
        <div className="lg:col-span-2 bg-gradient-to-br from-[#0B1224] via-[#091022] to-[#060B19] border border-cyan-500/40 rounded-2xl p-5 shadow-[0_12px_32px_rgba(6,182,212,0.18)] flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                Tren Komisi Akun Kamu (6 Hari Terakhir)
              </h3>
              <p className="text-[11px] text-slate-400">
                Akun: <span className="text-cyan-300 font-semibold">{ownedAccountsLabel}</span>
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
              Hari Ini s/d H-5
            </span>
          </div>

          <div className="grid grid-cols-6 gap-2.5 sm:gap-4 items-end h-40 pt-5 px-1">
            {commission6Days.map((day, idx) => (
              <div key={day.iso} className="flex flex-col items-center h-full justify-end gap-1.5">
                <span className="text-[11px] font-extrabold text-emerald-300 drop-shadow-[0_0_8px_rgba(52,211,153,0.6)]">
                  {day.total > 0 ? formatCompactRp(day.total) : "0"}
                </span>
                <div
                  style={{ height: `${day.heightPct}%` }}
                  className={`w-full max-w-[42px] rounded-t-xl transition-all duration-500 ${
                    idx === 5
                      ? "bg-gradient-to-t from-pink-600 via-cyan-400 to-emerald-300 shadow-[0_0_22px_rgba(34,211,238,0.65)]"
                      : "bg-gradient-to-t from-cyan-600/80 to-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.4)]"
                  }`}
                />
                <span
                  className={`text-[10px] sm:text-[11px] truncate max-w-full ${
                    idx === 5 ? "text-cyan-300 font-bold" : "text-slate-400"
                  }`}
                >
                  {day.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* OUTPUT POIN KERJA TIM (LEADERBOARD KOMPETITIF) */}
        <div className="bg-gradient-to-br from-[#0B1224] via-[#091022] to-[#060B19] border border-emerald-500/40 rounded-2xl p-5 shadow-[0_12px_32px_rgba(16,185,129,0.16)] flex flex-col justify-between">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
              Output Poin Kerja Tim
            </h3>
            <p className="text-[11px] text-slate-400">
              Total Jam Live + Video Tim (Ayo kejar peringkat 1!)
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 items-end h-40 pt-5 px-1">
            {teamLeaderboard.map((member) => (
              <div
                key={member.id}
                className="flex flex-col items-center h-full justify-end gap-1.5"
              >
                <span className="text-[11px] font-extrabold text-cyan-300">{member.score} pt</span>
                <div
                  style={{ height: `${member.heightPct}%` }}
                  className={`w-full max-w-[38px] rounded-t-xl transition-all duration-500 ${
                    member.isMe
                      ? "bg-gradient-to-t from-pink-600 to-amber-300 shadow-[0_0_20px_rgba(236,72,153,0.6)]"
                      : "bg-gradient-to-t from-emerald-600 to-cyan-400 shadow-[0_0_14px_rgba(16,185,129,0.35)]"
                  }`}
                />
                <span
                  className={`text-[11px] truncate max-w-full ${
                    member.isMe ? "text-pink-400 font-extrabold" : "text-slate-400"
                  }`}
                >
                  {member.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* KOTAK OUTPUT EVALUASI & ARAHAN DARI ADMIN / NILA */}
      <div className="bg-[#0B1224] border border-pink-500/40 p-5 rounded-2xl space-y-3 shadow-[0_10px_28px_rgba(236,72,153,0.12)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MessageSquareWarning className="w-5 h-5 text-pink-500" /> Output Evaluasi & Arahan Admin untuk {currentUser.name}
          </h3>
          <span className="text-[11px] text-slate-400">
            Sinkron dengan tren komisi akun di atas
          </span>
        </div>

        {myEvaluations.length === 0 ? (
          <p className="text-sm text-slate-400">
            Belum ada catatan evaluasi baru dari Owner / Nila. Pertahankan performa konten dan live!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myEvaluations.map((ev) => (
              <div
                key={ev.id}
                className="bg-[#060B19] border border-slate-800 p-4 rounded-xl space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                      ev.status.includes("Apresiasi")
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    }`}
                  >
                    {ev.status}
                  </span>
                  <span className="text-[11px] text-slate-500">{ev.date}</span>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{ev.message}</p>
                <div className="text-[11px] text-slate-500">Oleh: {ev.senderName}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 1. JADWAL SHIFT & ABSENSI REAL-TIME */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <CalendarCheck className="w-5 h-5 text-pink-500" /> Jadwal Shift & Absensi Harian
          </h3>
          <span className="text-[11px] bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 px-2.5 py-1 rounded-lg font-semibold">
            Live Estafet @teman.kulitmu: Nila (05-07) • Arini (07-10) • Ilma (10-13)
          </span>
        </div>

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
            <label className="block text-xs text-slate-400 mb-1">Jenis Tugas / Akun</label>
            <select
              value={account}
              onChange={(e) => {
                setAccount(e.target.value);
                if (!e.target.value.startsWith("LIVE ")) setLiveHours("0");
              }}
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
            <label className="block text-xs text-slate-400 mb-1">
              Durasi Live @teman.kulitmu (Jam)
            </label>
            <input
              type="number"
              step="0.5"
              disabled={!isLiveSession}
              value={liveHours}
              onChange={(e) => setLiveHours(e.target.value)}
              className="w-full bg-[#060B19] border border-slate-700 disabled:opacity-40 rounded-xl px-3 py-2 text-sm text-white"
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