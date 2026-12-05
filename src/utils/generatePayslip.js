import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const formatRp = (num) => "Rp " + Number(num || 0).toLocaleString("id-ID");

export function generatePayslipPDF(staff, policy) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const baseSalary = Number(policy.baseSalary || 0);
  const bonusAmount = Number(policy.bonusAmount || 0);
  const bonusNote = policy.bonusNote || "Bonus Komisi GMV / Video";
  const deduction = Number(policy.deduction || 0);
  const deductionNote =
    deduction > 0 ? policy.deductionNote || "Potongan Izin / Off" : "-";
  const totalNet =
    policy.totalNet !== undefined
      ? Number(policy.totalNet)
      : Math.max(0, baseSalary + bonusAmount - deduction);

  // Header Hitam-Navy
  doc.setFillColor(11, 18, 36);
  doc.rect(0, 0, 210, 36, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("NOVELKAVA STUDIO", 14, 17);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text("Affiliate Ecosystem Command Center • Slip Gaji Resmi", 14, 25);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text(`Periode: ${policy.month || "-"}`, 196, 25, { align: "right" });

  // Identitas Staf
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`Nama: ${staff.name || policy.userName || "-"}`, 14, 48);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Divisi: ${staff.division || "-"}`, 14, 55);

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("Status: Paid / Approved", 196, 48, { align: "right" });

  // Tabel Rincian Gaji
  autoTable(doc, {
    startY: 63,
    head: [["Komponen Pendapatan / Potongan", "Keterangan", "Nominal"]],
    body: [
      ["Gaji Pokok", "Sesuai kebijakan bulanan", formatRp(baseSalary)],
      ["Bonus / Insentif", bonusNote, formatRp(bonusAmount)],
      [
        "Potongan (Izin / Off / Kasbon)",
        deductionNote,
        deduction > 0 ? `- ${formatRp(deduction)}` : "Rp 0",
      ],
      [
        {
          content: "TOTAL DITERIMA (TAKE HOME PAY)",
          styles: {
            fillColor: [11, 18, 36],
            textColor: [255, 255, 255],
            fontStyle: "bold",
          },
        },
        {
          content: "",
          styles: { fillColor: [11, 18, 36] },
        },
        {
          content: formatRp(totalNet),
          styles: {
            fillColor: [11, 18, 36],
            textColor: [255, 255, 255],
            fontStyle: "bold",
          },
        },
      ],
    ],
    headStyles: {
      fillColor: [236, 72, 153],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 75 },
      1: { cellWidth: 70 },
      2: { cellWidth: 37, halign: "right" },
    },
    styles: {
      fontSize: 9.5,
      cellPadding: 3.5,
    },
    theme: "grid",
  });

  const finalY = (doc.lastAutoTable?.finalY || 110) + 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text("Diterbitkan otomatis oleh sistem NovelKava Studio.", 14, finalY);
  doc.text("Owner NovelKava Studio", 196, finalY + 14, { align: "right" });

  const safeName = (staff.name || policy.userName || "Staf").replace(/\s+/g, "_");
  doc.save(`Slip_Gaji_${safeName}_${policy.month || "Bulanan"}.pdf`);
}