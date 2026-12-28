import { jsPDF } from "jspdf";

export function exportConsultationToPDF(
  title: string,
  messages: { role: string; content: string }[]
) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  doc.setFillColor(16, 28, 44);
  doc.rect(0, 0, pageWidth, 24, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text("LawLens — Indian Legal Consultation", 14, 15);

  y = 36;
  doc.setTextColor(16, 28, 44);
  doc.setFontSize(11);
  doc.text(`Subject: ${title}`, 14, y);
  y += 10;

  messages.forEach((msg) => {
    doc.setFont("helvetica", "bold");
    doc.text(msg.role === "user" ? "Query:" : "LawLens Analysis:", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");

    const lines = doc.splitTextToSize(msg.content, pageWidth - 28);
    lines.forEach((line: string) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, 14, y);
      y += 6;
    });
    y += 6;
  });

  doc.save(`LawLens-${Date.now()}.pdf`);
}
