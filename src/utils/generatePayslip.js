import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

export const generatePayslipPDF = (employee, policy) => {
  const doc = new jsPDF();

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("NOVELKAVA STUDIO", 14, 18);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(148, 163, 184);
  doc.text("Affiliate Ecosystem Command Center • Slip Gaji Resmi", 14, 26);
  doc.text(`Periode: ${policy.month}`, 196, 26, { align: "right" });

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`Nama: ${employee.name}`, 14, 50);
  doc.setFont("helvetica", "normal");
  doc.text(`Divisi: ${employee.division}`, 14, 57);
  doc.text(`Status: ${policy.status || "Paid / Approved"}`, 196, 50, { align: "right" });

  const bonusAmount = Math.round((Number(policy.manualGmv || 0) * Number(policy.bonusPercent || 0)) / 100);
  const totalTakeHome =
    Number(policy.baseSalary || 0) +
    bonusAmount +
    Number(policy.extraAllowance || 0) -
    Number(policy.deduction || 0);

  autoTable(doc, {
    startY: 66,
    head: [["Komponen Pendapatan / Potongan", "Keterangan", "Nominal"]],
    body: [
      ["Gaji Pokok", "Sesuai kebijakan bulanan", formatRp(policy.baseSalary)],
      [
        "Bonus Performa GMV",
        `${policy.bonusPercent || 0}% dari GMV ${formatRp(policy.manualGmv)}`,
        formatRp(bonusAmount),
      ],
      ["Tunjangan / Insentif Tambahan", policy.notes || "-", formatRp(policy.extraAllowance || 0)],
      ["Potongan (Absen/Kasbon)", "-", `- ${formatRp(policy.deduction || 0)}`],
    ],
    foot: [["TOTAL DITERIMA (TAKE HOME PAY)", "", formatRp(totalTakeHome)]],
    theme: "grid",
    headStyles: { fillColor: [236, 72, 153] },
    footStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: "bold" },
  });

  const finalY = doc.lastAutoTable.finalY + 20;
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text("Diterbitkan otomatis oleh sistem NovelKava Studio.", 14, finalY);
  doc.text("Owner NovelKava Studio", 170, finalY + 18, { align: "center" });

  doc.save(`Slip_Gaji_${employee.name.replace(/\s+/g, "_")}_${policy.month}.pdf`);
};