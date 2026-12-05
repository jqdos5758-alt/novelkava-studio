import React, { useState } from "react";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { generatePayslipPDF } from "../utils/generatePayslip";
import {
  CalendarPlus,
  CheckCircle2,
  FileText,
  UserPlus,
  Pencil,
  Trash2,
  MessageSquarePlus,
  Users,
} from "lucide-react";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

const SHIFT_PRESETS = [
  "Live @teman.kulitmu (05:00 - 07:00) + Konten 4 Akun",
  "Live @teman.kulitmu (07:00 - 10:00) + Konten 2 Akun",
  "Live @teman.kulitmu (10:00 - 13:00) + Konten 2 Akun",
  "Part-Time Edit Video Nila + Mirror Shopee, FB & IG",
];

export default function AdminPanel({
  users,
  shifts,
  reports,
  policies,
  evaluations = [],
  adminUser,
}) {
  const today = new Date().toISOString().split("T")[0];
  const currentMonth = today.slice(0, 7);

  // State Jadwal Shift Baru
  const [shiftUserId, setShiftUserId] = useState("");
  const [shiftDate, setShiftDate] = useState(today);
  const [shiftSlot, setShiftSlot] = useState(SHIFT_PRESETS[0]);

  // State Edit / Tukar Jadwal Shift
  const [editingShiftId, setEditingShiftId] = useState(null);
  const [editShiftUserId, setEditShiftUserId] = useState("");
  const [editShiftDate, setEditShiftDate] = useState("");
  const [editShiftSlot, setEditShiftSlot] = useState("");

  // State Kirim Evaluasi Kinerja Staf
  const [evalUserId, setEvalUserId] = useState("");
  const [evalStatus, setEvalStatus] = useState("Perlu Perbaikan");
  const [evalMessage, setEvalMessage] = useState("");
  const [sendingEval, setSendingEval] = useState(false);

  // State Slip Gaji, Bonus & Potongan Manual
  const [payUserId, setPayUserId] = useState("");
  const [payMonth, setPayMonth] = useState(currentMonth);
  const [bonusAmount, setBonusAmount] = useState("0");
  const [bonusNote, setBonusNote] = useState("Bonus Komisi GMV / Video");
  const [deduction, setDeduction] = useState("0");
  const [deductionNote, setDeductionNote] = useState("");

  // State Pendaftaran Personel Tim Baru
  const [newUid, setNewUid] = useState("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("employee");
  const [newDiv, setNewDiv] = useState("Host Live & Konten TikTok");
  const [newSalary, setNewSalary] = useState("0");

  // State Edit Profil & Gaji Pokok Personel
  const [editingUserId, setEditingUserId] = useState(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserRole, setEditUserRole] = useState("employee");
  const [editUserDiv, setEditUserDiv] = useState("");
  const [editUserSalary, setEditUserSalary] = useState("0");

  const employees = users.filter((u) => u.role === "employee");

  // 1. Terbitkan Jadwal Shift
  const handleAddShift = async (e) => {
    e.preventDefault();
    const targetUser = employees.find((u) => u.id === shiftUserId) || employees[0];
    if (!targetUser) return alert("Daftarkan akun karyawan terlebih dahulu.");
    await addDoc(collection(db, "shifts"), {
      userId: targetUser.id,
      userName: targetUser.name,
      date: shiftDate,
      shiftSlot,
      clockIn: "-",
      clockOut: "-",
      status: "Terjadwal",
      createdAt: new Date().toISOString(),
    });
    alert(`Jadwal shift ${targetUser.name} berhasil diterbitkan!`);
  };

  const startEditShift = (shift) => {
    setEditingShiftId(shift.id);
    setEditShiftUserId(shift.userId);
    setEditShiftDate(shift.date);
    setEditShiftSlot(shift.shiftSlot);
  };

  const handleSaveEditShift = async (shiftId) => {
    const selectedUser = employees.find((u) => u.id === editShiftUserId);
    await updateDoc(doc(db, "shifts", shiftId), {
      userId: editShiftUserId,
      userName: selectedUser ? selectedUser.name : "Staf",
      date: editShiftDate,
      shiftSlot: editShiftSlot,
    });
    setEditingShiftId(null);
  };

  const handleDeleteShift = async (shiftId) => {
    if (window.confirm("Hapus jadwal shift ini?")) {
      await deleteDoc(doc(db, "shifts", shiftId));
    }
  };

  // 2. Validasi Laporan Kerja Harian Staf
  const handleVerifyReport = async (reportId) => {
    await updateDoc(doc(db, "reports", reportId), { verified: true });
  };

  // 2B. Kirim Evaluasi Kinerja ke User
  const handleSendEvaluation = async (e) => {
    e.preventDefault();
    const targetUser = employees.find((u) => u.id === evalUserId) || employees[0];
    if (!targetUser) return alert("Pilih staf penerima evaluasi.");
    if (!evalMessage.trim()) return alert("Tuliskan isi evaluasi atau arahan untuk staf.");

    setSendingEval(true);
    try {
      await addDoc(collection(db, "evaluations"), {
        userId: targetUser.id,
        userName: targetUser.name,
        status: evalStatus,
        message: evalMessage.trim(),
        date: today,
        senderName: adminUser?.name || "Owner / Nila",
        createdAt: new Date().toISOString(),
      });
      setEvalMessage("");
      alert(`Evaluasi kinerja berhasil dikirim ke layar ${targetUser.name}!`);
    } catch (err) {
      alert("Gagal mengirim evaluasi: " + err.message);
    }
    setSendingEval(false);
  };

  const handleDeleteEvaluation = async (id) => {
    if (window.confirm("Hapus catatan evaluasi ini?")) {
      await deleteDoc(doc(db, "evaluations", id));
    }
  };

  // 3. Terbitkan Slip Gaji Bulanan (Termasuk Potongan Izin/Off & Keterangan)
  const handleCreatePayroll = async (e) => {
    e.preventDefault();
    const targetUser = employees.find((u) => u.id === payUserId) || employees[0];
    if (!targetUser) return alert("Pilih personel terlebih dahulu.");
    const base = Number(targetUser.baseSalary || 0);
    const bonus = Number(bonusAmount || 0);
    const cut = Number(deduction || 0);
    const totalNet = Math.max(0, base + bonus - cut);

    await addDoc(collection(db, "payroll_policies"), {
      userId: targetUser.id,
      userName: targetUser.name,
      month: payMonth,
      baseSalary: base,
      bonusAmount: bonus,
      bonusNote: bonusNote.trim() || "Bonus Komisi GMV / Video",
      deduction: cut,
      deductionNote: cut > 0 ? deductionNote.trim() || "Potongan Izin / Off" : "-",
      totalNet,
      createdAt: new Date().toISOString(),
    });
    setBonusAmount("0");
    setDeduction("0");
    setDeductionNote("");
    alert(`Slip gaji ${targetUser.name} periode ${payMonth} berhasil diterbitkan!`);
  };

  const handleDeletePayroll = async (id) => {
    if (window.confirm("Hapus slip gaji ini?")) {
      await deleteDoc(doc(db, "payroll_policies", id));
    }
  };

  // 4. Daftarkan Profil Personel Baru
  const handleRegisterUser = async (e) => {
    e.preventDefault();
    if (!newUid.trim() || !newName.trim()) {
      return alert("User UID dan Nama Lengkap wajib diisi.");
    }
    await setDoc(doc(db, "users", newUid.trim()), {
      name: newName.trim(),
      role: newRole,
      division: newDiv.trim(),
      baseSalary: Number(newSalary || 0),
      createdAt: new Date().toISOString(),
    });
    setNewUid("");
    setNewName("");
    setNewSalary("0");
    alert("Personel tim berhasil didaftarkan & aktif!");
  };

  // 4B. Edit Profil & Gaji Pokok Personel
  const startEditUser = (u) => {
    setEditingUserId(u.id);
    setEditUserName(u.name || "");
    setEditUserRole(u.role || "employee");
    setEditUserDiv(u.division || "");
    setEditUserSalary(String(u.baseSalary || 0));
  };

  const handleSaveEditUser = async (uid) => {
    await updateDoc(doc(db, "users", uid), {
      name: editUserName.trim(),
      role: editUserRole,
      division: editUserDiv.trim(),
      baseSalary: Number(editUserSalary || 0),
    });
    setEditingUserId(null);
    alert("Data & gaji pokok personel berhasil diperbarui!");
  };

  return (
    <div className="space-y-6">
      {/* 1. ATUR & EDIT / TUKAR JADWAL SHIFT */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <CalendarPlus className="w-5 h-5 text-cyan-400" /> Manajemen Jadwal Shift (Bisa Edit / Tukar)
          </h3>
          <span className="text-[11px] text-slate-400">
            Klik <strong className="text-cyan-400">Edit / Tukar</strong> jika staf berhalangan atau tukar jam live
          </span>
        </div>

        <form onSubmit={handleAddShift} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={shiftUserId}
            onChange={(e) => setShiftUserId(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            <option value="">-- Pilih Staf --</option>
            {employees.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={shiftDate}
            onChange={(e) => setShiftDate(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />

          <input
            type="text"
            list="shift-presets"
            value={shiftSlot}
            onChange={(e) => setShiftSlot(e.target.value)}
            placeholder="Slot Jam / Tugas Shift"
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />
          <datalist id="shift-presets">
            {SHIFT_PRESETS.map((preset) => (
              <option key={preset} value={preset} />
            ))}
          </datalist>

          <button
            type="submit"
            className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm px-4 py-2 rounded-xl"
          >
            + Terbitkan Shift
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {SHIFT_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setShiftSlot(preset)}
              className="text-[11px] bg-[#060B19] hover:bg-slate-800 border border-slate-800 text-slate-300 px-2.5 py-1 rounded-lg transition"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="space-y-2 pt-2">
          {shifts.length === 0 ? (
            <p className="text-sm text-slate-400">Belum ada jadwal shift yang diterbitkan.</p>
          ) : (
            shifts.map((s) => (
              <div
                key={s.id}
                className="bg-[#060B19] border border-slate-800 p-3.5 rounded-xl flex flex-col gap-2"
              >
                {editingShiftId === s.id ? (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
                    <select
                      value={editShiftUserId}
                      onChange={(e) => setEditShiftUserId(e.target.value)}
                      className="bg-[#0B1224] border border-cyan-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      {employees.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={editShiftDate}
                      onChange={(e) => setEditShiftDate(e.target.value)}
                      className="bg-[#0B1224] border border-cyan-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={editShiftSlot}
                      onChange={(e) => setEditShiftSlot(e.target.value)}
                      className="bg-[#0B1224] border border-cyan-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSaveEditShift(s.id)}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-1.5 rounded-lg"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingShiftId(null)}
                        className="px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-cyan-400">{s.date}</span>{" "}
                      <span className="text-slate-600">•</span>{" "}
                      <span className="text-sm font-bold text-white">{s.userName}</span>
                      <div className="text-xs text-slate-300 mt-0.5">{s.shiftSlot}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Masuk: <span className="text-emerald-400">{s.clockIn}</span> | Pulang:{" "}
                        <span className="text-rose-400">{s.clockOut}</span> ({s.status})
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditShift(s)}
                        className="bg-slate-800 hover:bg-cyan-600 text-slate-200 hover:text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Edit / Tukar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteShift(s.id)}
                        className="bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white p-1.5 rounded-lg transition"
                        title="Hapus Jadwal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. MENU EVALUASI KINERJA STAF */}
      <div className="bg-[#0B1224] border border-pink-500/40 p-5 rounded-2xl space-y-4 shadow-[0_12px_30px_rgba(236,72,153,0.12)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5 text-pink-500" /> Kirim Evaluasi & Arahan Kinerja Staf
          </h3>
          <span className="text-[11px] text-slate-400">
            Langsung tampil di menu Output akun staf (Arini, Ilma, Lia)
          </span>
        </div>

        <form onSubmit={handleSendEvaluation} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={evalUserId}
            onChange={(e) => setEvalUserId(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            <option value="">-- Pilih Staf --</option>
            {employees.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <select
            value={evalStatus}
            onChange={(e) => setEvalStatus(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            <option value="Apresiasi / Naik">Apresiasi / Performa Naik</option>
            <option value="Perlu Perbaikan">Perlu Perbaikan (Hook / Live)</option>
            <option value="Evaluasi Penurunan Komisi">Evaluasi Penurunan Komisi</option>
          </select>

          <input
            type="text"
            placeholder="Catatan evaluasi / arahan perbaikan..."
            value={evalMessage}
            onChange={(e) => setEvalMessage(e.target.value)}
            className="md:col-span-2 bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />

          <button
            type="submit"
            disabled={sendingEval}
            className="md:col-span-4 bg-gradient-to-r from-pink-600 to-purple-600 hover:opacity-95 text-white font-bold text-sm py-2.5 rounded-xl"
          >
            {sendingEval ? "Mengirim Evaluasi..." : "Kirim Evaluasi ke Layar Staf"}
          </button>
        </form>

        {evaluations.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold text-slate-400">Riwayat Evaluasi Terkirim:</div>
            {evaluations.slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className="bg-[#060B19] border border-slate-800 p-3 rounded-xl flex items-start justify-between gap-2"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{ev.userName}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        ev.status.includes("Apresiasi")
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {ev.status}
                    </span>
                    <span className="text-[11px] text-slate-500">{ev.date}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{ev.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteEvaluation(ev.id)}
                  className="text-slate-500 hover:text-rose-400 p-1"
                  title="Hapus Evaluasi"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. VALIDASI LAPORAN KERJA HARIAN TIM */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" /> Validasi Laporan Kerja Tim (8 Akun)
        </h3>
        {reports.length === 0 ? (
          <p className="text-sm text-slate-400">Belum ada laporan harian yang dikirim staf.</p>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => (
              <div
                key={r.id}
                className="bg-[#060B19] border border-slate-800 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-white">
                    {r.userName}{" "}
                    <span className="text-xs font-normal text-pink-400">({r.account})</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {r.date} • Live: <strong className="text-white">{r.liveHours} jam</strong> • Video:{" "}
                    <strong className="text-white">{r.videosUploaded}</strong>
                    {r.shopeeMirrored && (
                      <span className="ml-2 text-emerald-400">• ✓ Shopee Video</span>
                    )}
                    {r.socialDistributed && (
                      <span className="ml-2 text-cyan-400">• ✓ FB & IG</span>
                    )}
                  </div>
                  {r.notes && r.notes !== "-" && (
                    <div className="text-[11px] text-slate-500 mt-0.5">Catatan: {r.notes}</div>
                  )}
                </div>

                {r.verified ? (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-lg">
                    ✓ Terverifikasi
                  </span>
                ) : (
                  <button
                    onClick={() => handleVerifyReport(r.id)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg"
                  >
                    Setujui Laporan
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. INPUT BONUS, POTONGAN IZIN/OFF & TERBITKAN SLIP GAJI PDF */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-pink-500" /> Penggajian, Bonus, Potongan & Slip PDF
        </h3>

        <form onSubmit={handleCreatePayroll} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Pilih Personel</label>
              <select
                value={payUserId}
                onChange={(e) => setPayUserId(e.target.value)}
                className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              >
                <option value="">-- Pilih Staf --</option>
                {employees.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} (Pokok: {formatRp(u.baseSalary)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Periode Bulan</label>
              <input
                type="month"
                value={payMonth}
                onChange={(e) => setPayMonth(e.target.value)}
                className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-emerald-400 mb-1">
                Bonus / Fee Video (Rp)
              </label>
              <input
                type="number"
                placeholder="0"
                value={bonusAmount}
                onChange={(e) => setBonusAmount(e.target.value)}
                className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Keterangan Bonus</label>
              <input
                type="text"
                placeholder="Misal: Bonus Komisi GMV / Fee 40 Video"
                value={bonusNote}
                onChange={(e) => setBonusNote(e.target.value)}
                className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-rose-400 mb-1">
                Potongan Izin / Off / Kasbon (Rp)
              </label>
              <input
                type="number"
                placeholder="0"
                value={deduction}
                onChange={(e) => setDeduction(e.target.value)}
                className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Keterangan Potongan (Bila Perlu)
              </label>
              <input
                type="text"
                placeholder="Misal: Izin off 2 hari (tgl 10 & 18) / Kasbon"
                value={deductionNote}
                onChange={(e) => setDeductionNote(e.target.value)}
                className="w-full bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-pink-600 hover:bg-pink-500 text-white font-bold text-sm px-4 py-2.5 rounded-xl"
          >
            Terbitkan Slip Gaji
          </button>
        </form>

        <div className="space-y-2 pt-2">
          {policies.map((pol) => {
            const staffObj = users.find((u) => u.id === pol.userId) || {
              name: pol.userName,
              division: "-",
            };
            return (
              <div
                key={pol.id}
                className="bg-[#060B19] border border-slate-800 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-white text-sm">
                    {pol.userName} • Periode {pol.month}
                  </div>
                  <div className="text-xs text-slate-400">
                    Pokok: {formatRp(pol.baseSalary)} + Bonus: {formatRp(pol.bonusAmount)} (
                    {pol.bonusNote})
                  </div>
                  {Number(pol.deduction || 0) > 0 && (
                    <div className="text-xs text-rose-400">
                      Potongan: -{formatRp(pol.deduction)} ({pol.deductionNote || "Izin / Off"})
                    </div>
                  )}
                  <div className="text-xs text-slate-300 pt-0.5">
                    Total Bersih Diterima:{" "}
                    <strong className="text-emerald-400">{formatRp(pol.totalNet)}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => generatePayslipPDF(staffObj, pol)}
                    className="bg-slate-800 hover:bg-emerald-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg"
                  >
                    Unduh PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePayroll(pol.id)}
                    className="bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white p-1.5 rounded-lg transition"
                    title="Hapus Slip"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. DAFTAR PERSONEL TIM & EDIT GAJI POKOK */}
      <div className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" /> Daftar Personel Tim & Edit Gaji Pokok
          </h3>
          <span className="text-[11px] text-slate-400">
            Klik <strong className="text-cyan-400">Edit</strong> untuk mengubah nominal gaji pokok atau divisi
          </span>
        </div>

        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="bg-[#060B19] border border-slate-800 p-3.5 rounded-xl"
            >
              {editingUserId === u.id ? (
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2 items-center">
                  <input
                    type="text"
                    value={editUserName}
                    onChange={(e) => setEditUserName(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="bg-[#0B1224] border border-cyan-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <select
                    value={editUserRole}
                    onChange={(e) => setEditUserRole(e.target.value)}
                    className="bg-[#0B1224] border border-cyan-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="employee">Karyawan (Employee)</option>
                    <option value="admin">Admin / Co-Owner</option>
                  </select>
                  <input
                    type="text"
                    value={editUserDiv}
                    onChange={(e) => setEditUserDiv(e.target.value)}
                    placeholder="Divisi"
                    className="bg-[#0B1224] border border-cyan-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={editUserSalary}
                    onChange={(e) => setEditUserSalary(e.target.value)}
                    placeholder="Gaji Pokok (Rp)"
                    className="bg-[#0B1224] border border-cyan-500/50 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSaveEditUser(u.id)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-1.5 rounded-lg"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingUserId(null)}
                      className="px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{u.name}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          u.role === "admin"
                            ? "bg-cyan-500/20 text-cyan-300"
                            : "bg-pink-500/20 text-pink-300"
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {u.division || "-"} • Gaji Pokok:{" "}
                      <strong className="text-emerald-400">{formatRp(u.baseSalary)}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditUser(u)}
                    className="bg-slate-800 hover:bg-cyan-600 text-slate-200 hover:text-white text-xs font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1 transition"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit Gaji / Profil
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 6. DAFTARKAN PERSONEL TIM BARU */}
      <form
        onSubmit={handleRegisterUser}
        className="bg-[#0B1224] border border-slate-800 p-5 rounded-2xl space-y-4"
      >
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-amber-400" /> Daftarkan Personel Tim / Co-Owner Baru
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Tempel User UID dari Firebase"
            value={newUid}
            onChange={(e) => setNewUid(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Nama Lengkap (Misal: Nila)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          >
            <option value="employee">Karyawan (Employee)</option>
            <option value="admin">Admin / Co-Owner</option>
          </select>
          <input
            type="text"
            placeholder="Divisi / Akun Dipegang"
            value={newDiv}
            onChange={(e) => setNewDiv(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />
          <input
            type="number"
            placeholder="Gaji Pokok Bulanan (0 jika freelance)"
            value={newSalary}
            onChange={(e) => setNewSalary(e.target.value)}
            className="bg-[#060B19] border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm px-5 py-2 rounded-xl"
        >
          Simpan & Aktifkan Akun
        </button>
      </form>
    </div>
  );
}