import React, { useState } from "react";
import { collection, addDoc, updateDoc, doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { generatePayslipPDF } from "../utils/generatePayslip";
import {
  Calendar,
  CheckCircle2,
  FileDown,
  Users,
  DollarSign,
  Plus,
  Clock,
} from "lucide-react";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

export default function AdminPanel({
  users,
  shifts,
  reports,
  policies,
  adminUser,
}) {
  const today = new Date().toISOString().split("T")[0];
  const currentMonth = new Date().toISOString().slice(0, 7);

  // State Shift Live 8 Jam
  const [shiftDate, setShiftDate] = useState(today);
  const [shiftUserId, setShiftUserId] = useState("");
  const [shiftSlot, setShiftSlot] = useState("Shift 1 (09:00 - 13:00 • 4 Jam)");

  // State Kebijakan Gaji & Bonus Manual
  const [payMonth, setPayMonth] = useState(currentMonth);
  const [payUserId, setPayUserId] = useState("");
  const [baseSalary, setBaseSalary] = useState("");
  const [manualGmv, setManualGmv] = useState("");
  const [bonusPercent, setBonusPercent] = useState("");
  const [extraAllowance, setExtraAllowance] = useState("0");
  const [deduction, setDeduction] = useState("0");
  const [payNotes, setPayNotes] = useState("");

  // State Tambah Profil Karyawan Baru (Setelah dibuat di Firebase Auth)
  const [newUid, setNewUid] = useState("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("employee");
  const [newDivision, setNewDivision] = useState("Host Live MS Glow");
  const [newSalary, setNewSalary] = useState("1500000");

  const employees = users.filter((u) => u.role === "employee");

  // Simpan Jadwal Shift
  const handleAddShift = async (e) => {
    e.preventDefault();
    const emp = users.find((u) => u.id === shiftUserId);
    if (!emp) return alert("Pilih anggota tim terlebih dahulu!");

    await addDoc(collection(db, "shifts"), {
      date: shiftDate,
      userId: emp.id,
      userName: emp.name,
      division: emp.division,
      shiftSlot,
      clockIn: "-",
      clockOut: "-",
      status: "Terjadwal",
    });
    alert("Jadwal shift berhasil ditambahkan!");
  };

  // Validasi Laporan Harian
  const handleVerifyReport = async (reportId) => {
    await updateDoc(doc(db, "reports", reportId), {
      verified: true,
      verifiedBy: adminUser.name,
    });
  };

  // Simpan Kebijakan Gaji & Otomatis Catat Uang Keluar di Buku Kas
  const handleSavePayroll = async (e) => {
    e.preventDefault();
    const emp = users.find((u) => u.id === payUserId);
    if (!emp) return alert("Pilih karyawan terlebih dahulu!");

    const bonusAmount = Math.round(
      (Number(manualGmv || 0) * Number(bonusPercent || 0)) / 100
    );
    const totalNet =
      Number(baseSalary || 0) +
      bonusAmount +
      Number(extraAllowance || 0) -
      Number(deduction || 0);

    const policyId = `${payMonth}_${emp.id}`;
    const policyData = {
      month: payMonth,
      userId: emp.id,
      userName: emp.name,
      baseSalary: Number(baseSalary || 0),
      manualGmv: Number(manualGmv || 0),
      bonusPercent: Number(bonusPercent || 0),
      bonusAmount,
      extraAllowance: Number(extraAllowance || 0),
      deduction: Number(deduction || 0),
      totalNet,
      notes: payNotes || "-",
      status: "Approved & Paid",
      updatedAt: new Date().toISOString(),
    };

    await setDoc(doc(db, "payroll_policies", policyId), policyData);

    // Otomatis catat ke Cash Flow sebagai Uang Keluar (AUTO_PAYROLL)
    await addDoc(collection(db, "cash_flows"), {
      date: today,
      type: "OUT",
      source: "AUTO_PAYROLL",
      category: "Gaji & Bonus Karyawan",
      accountTag: emp.division,
      amount: totalNet,
      description: `Gaji & Bonus ${emp.name} (${payMonth})`,
      createdBy: adminUser.name,
      createdAt: new Date().toISOString(),
    });

    alert(
      `Kebijakan gaji ${emp.name} disimpan & Rp ${totalNet.toLocaleString(
        "id-ID"
      )} otomatis tercatat di Kas Keluar!`
    );
  };

  // Tambah Profil Anggota Tim Baru
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newUid || !newName) return;
    await setDoc(doc(db, "users", newUid.trim()), {
      name: newName,
      role: newRole,
      division: newDivision,
      baseSalary: Number(newSalary || 0),
      active: true,
    });
    setNewUid("");
    setNewName("");
    alert("Profil anggota tim berhasil ditambahkan ke sistem!");
  };

  return (
    <div className="space-y-8">
      {/* 1. ATUR JADWAL SHIFT LIVE (TARGET 8 JAM/HARI MS GLOW) */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-pink-500" /> Atur Jadwal Shift Live (Target 8 Jam/Hari MS Glow)
            </h3>
            <p className="text-xs text-slate-400">
              Bagi jadwal Host Live & Editor agar operasional studio terpantau real-time
            </p>
          </div>
        </div>

        <form onSubmit={handleAddShift} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="date"
            value={shiftDate}
            onChange={(e) => setShiftDate(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />
          <select
            value={shiftUserId}
            onChange={(e) => setShiftUserId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          >
            <option value="">-- Pilih Karyawan --</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.division})
              </option>
            ))}
          </select>
          <select
            value={shiftSlot}
            onChange={(e) => setShiftSlot(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="Shift 1 (09:00 - 13:00 • 4 Jam)">Shift 1 (09:00 - 13:00 • 4 Jam)</option>
            <option value="Shift 2 (13:00 - 17:00 • 4 Jam)">Shift 2 (13:00 - 17:00 • 4 Jam)</option>
            <option value="Shift Malam (19:00 - 23:00 • 4 Jam)">Shift Malam (19:00 - 23:00 • 4 Jam)</option>
            <option value="Full Editing & Upload 4 Akun + Shopee">Full Editing & Upload 4 Akun + Shopee</option>
          </select>
          <button
            type="submit"
            className="bg-pink-600 hover:bg-pink-500 text-white font-semibold text-sm px-4 py-2 rounded-lg"
          >
            + Terbitkan Jadwal
          </button>
        </form>

        {/* Tabel Absensi & Shift Hari Ini */}
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-2.5">Tanggal</th>
                <th className="p-2.5">Nama</th>
                <th className="p-2.5">Slot Shift</th>
                <th className="p-2.5">Masuk</th>
                <th className="p-2.5">Pulang</th>
                <th className="p-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {shifts.slice(0, 10).map((s) => (
                <tr key={s.id}>
                  <td className="p-2.5">{s.date}</td>
                  <td className="p-2.5 font-medium text-white">{s.userName}</td>
                  <td className="p-2.5 text-slate-300">{s.shiftSlot}</td>
                  <td className="p-2.5 text-emerald-400 font-mono">{s.clockIn}</td>
                  <td className="p-2.5 text-rose-400 font-mono">{s.clockOut}</td>
                  <td className="p-2.5">
                    <span className="px-2 py-0.5 rounded text-xs bg-slate-800 text-cyan-400">
                      {s.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. VALIDASI LAPORAN HARIAN (LIVE & UPLOAD KONTEN) */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-cyan-400" /> Validasi Laporan Kerja Tim
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-2.5">Tanggal</th>
                <th className="p-2.5">Karyawan</th>
                <th className="p-2.5">Akun Target</th>
                <th className="p-2.5">Capaian</th>
                <th className="p-2.5">Catatan</th>
                <th className="p-2.5 text-center">Validasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {reports.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-4 text-center text-slate-500">
                    Belum ada laporan masuk dari tim.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id}>
                    <td className="p-2.5">{r.date}</td>
                    <td className="p-2.5 font-medium text-white">{r.userName}</td>
                    <td className="p-2.5">{r.account}</td>
                    <td className="p-2.5 text-xs">
                      {r.liveHours > 0 && <div>Live: {r.liveHours} Jam</div>}
                      {r.videosUploaded > 0 && <div>Upload TikTok: {r.videosUploaded} Video</div>}
                      {r.shopeeMirrored && (
                        <span className="text-orange-400 font-semibold">✓ Mirror Shopee</span>
                      )}
                    </td>
                    <td className="p-2.5 text-slate-400">{r.notes}</td>
                    <td className="p-2.5 text-center">
                      {r.verified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 text-xs font-semibold">
                          <CheckCircle2 className="w-4 h-4" /> Approved
                        </span>
                      ) : (
                        <button
                          onClick={() => handleVerifyReport(r.id)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1 rounded-lg font-semibold"
                        >
                          Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. KEBIJAKAN GAJI, BONUS GMV MANUAL & SLIP GAJI PDF */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" /> Kebijakan Gaji & Bonus GMV Manual (Owner)
          </h3>
          <p className="text-xs text-slate-400">
            Isi manual Gaji Pokok, Total GMV bersih, & Persentase Bonus. Saat disimpan, otomatis terpotong di Buku Kas Keluar & Slip PDF siap diunduh.
          </p>
        </div>

        <form onSubmit={handleSavePayroll} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="month"
            value={payMonth}
            onChange={(e) => setPayMonth(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />
          <select
            value={payUserId}
            onChange={(e) => {
              const id = e.target.value;
              setPayUserId(id);
              const emp = users.find((u) => u.id === id);
              if (emp) setBaseSalary(emp.baseSalary || 0);
            }}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          >
            <option value="">-- Pilih Karyawan --</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.division})
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Gaji Pokok (Rp)"
            value={baseSalary}
            onChange={(e) => setBaseSalary(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />
          <input
            type="number"
            placeholder="Total GMV Manual (Rp)"
            value={manualGmv}
            onChange={(e) => setManualGmv(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />
          <input
            type="number"
            step="0.1"
            placeholder="Persentase Bonus (%)"
            value={bonusPercent}
            onChange={(e) => setBonusPercent(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />
          <input
            type="number"
            placeholder="Tunjangan Tambahan (Rp)"
            value={extraAllowance}
            onChange={(e) => setExtraAllowance(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <input
            type="number"
            placeholder="Potongan Kasbon/Absen (Rp)"
            value={deduction}
            onChange={(e) => setDeduction(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            placeholder="Catatan Slip (mis: Bonus target 8 jam)"
            value={payNotes}
            onChange={(e) => setPayNotes(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            className="md:col-span-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm py-2.5 rounded-lg"
          >
            Setujui Gaji, Catat Kas Keluar Otomatis & Terbitkan Slip PDF
          </button>
        </form>

        {/* Daftar Slip Gaji Terbit */}
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
              <tr>
                <th className="p-2.5">Periode</th>
                <th className="p-2.5">Karyawan</th>
                <th className="p-2.5">Gaji Pokok</th>
                <th className="p-2.5">Bonus GMV</th>
                <th className="p-2.5">Take Home Pay</th>
                <th className="p-2.5 text-center">Slip PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {policies.map((pol) => {
                const emp = users.find((u) => u.id === pol.userId) || {
                  name: pol.userName,
                  division: "Tim NovelKava",
                };
                return (
                  <tr key={pol.id}>
                    <td className="p-2.5">{pol.month}</td>
                    <td className="p-2.5 font-medium text-white">{pol.userName}</td>
                    <td className="p-2.5">{formatRp(pol.baseSalary)}</td>
                    <td className="p-2.5 text-cyan-400">
                      {formatRp(pol.bonusAmount)} ({pol.bonusPercent}%)
                    </td>
                    <td className="p-2.5 font-bold text-emerald-400">
                      {formatRp(pol.totalNet)}
                    </td>
                    <td className="p-2.5 text-center">
                      <button
                        onClick={() => generatePayslipPDF(emp, pol)}
                        className="inline-flex items-center gap-1 bg-pink-600 hover:bg-pink-500 text-white text-xs px-3 py-1.5 rounded-lg font-semibold"
                      >
                        <FileDown className="w-3.5 h-3.5" /> Unduh PDF
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. TAMBAH SLOT KARYAWAN / CO-ADMIN BARU */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-amber-400" /> Daftarkan Profil Tim / Slot Karyawan Baru
        </h3>
        <p className="text-xs text-slate-400">
          Buat dulu email & password di menu Authentication Firebase, lalu paste User UID-nya ke sini.
        </p>
        <form onSubmit={handleAddMember} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input
            type="text"
            placeholder="Paste User UID dari Firebase"
            value={newUid}
            onChange={(e) => setNewUid(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />
          <input
            type="text"
            placeholder="Nama Lengkap"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            required
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="employee">Karyawan (Employee)</option>
            <option value="admin">Co-Admin / Owner</option>
          </select>
          <select
            value={newDivision}
            onChange={(e) => setNewDivision(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
          >
            <option value="Host Live MS Glow">Host Live MS Glow</option>
            <option value="Video Editor & Uploader">Video Editor & Uploader</option>
            <option value="Co-Admin & Talent">Co-Admin & Talent</option>
            <option value="Tim Kreatif / Tambahan">Tim Kreatif / Tambahan</option>
          </select>
          <button
            type="submit"
            className="bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm px-4 py-2 rounded-lg flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4" /> Simpan Anggota
          </button>
        </form>
      </div>
    </div>
  );
}