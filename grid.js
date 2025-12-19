import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "fs";

async function addFineGrid() {
  const existingPdfBytes = fs.readFileSync("exemple.pdf");
  const pdfDoc = await PDFDocument.load(existingPdfBytes);
  const page = pdfDoc.getPages()[0];

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const { width, height } = page.getSize();

  const step = 10; // ubah ke 5 kalau mau lebih rapat lagi

  // Garis vertikal
  for (let x = 0; x < width; x += step) {
    page.drawLine({
      start: { x, y: 0 },
      end: { x, y: height },
      thickness: x % 50 === 0 ? 0.7 : 0.3, // garis besar tiap 50px
      color: rgb(0.8, 0.8, 0.8),
    });

    if (x % 50 === 0) {
      page.drawText(String(x), {
        x: x + 2,
        y: 5,
        size: 6,
        font,
        color: rgb(0.4, 0.4, 0.4),
      });
    }
  }

  // Garis horizontal
  for (let y = 0; y < height; y += step) {
    page.drawLine({
      start: { x: 0, y },
      end: { x: width, y },
      thickness: y % 50 === 0 ? 0.7 : 0.3,
      color: rgb(0.8, 0.8, 0.8),
    });

    if (y % 50 === 0) {
      page.drawText(String(y), {
        x: 5,
        y: y + 2,
        size: 6,
        font,
        color: rgb(0.4, 0.4, 0.4),
      });
    }
  }

  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync("invoice-grid-fine.pdf", pdfBytes);

  console.log("Grid detail berhasil dibuat");
}

addFineGrid();
