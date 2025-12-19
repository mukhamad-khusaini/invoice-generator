import { PDFDocument, StandardFonts } from "pdf-lib";
import fs from "fs";

import XLSX from "xlsx";

function cleanNumber(n) {
  if (typeof n === "number") return Math.round(n).toLocaleString("id-ID");
  if (!n) return n;
  const parsed = Number(n);
  return isNaN(parsed) ? n : Math.round(parsed).toLocaleString("id-ID");
}

function loadInvoiceFromUploadedExcel(path) {
  const workbook = XLSX.readFile(path);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }).flat();

  let section = null;
  let guestData = [];
  let ordersData = [];
  let totalsData = [];

  for (let i = 0; i < rows.length; i++) {
    const cell = rows[i];

    if (cell === "GUEST") {
      section = "guest";
      continue;
    }
    if (cell === "ORDERS") {
      section = "orders";
      continue;
    }
    if (cell === "TOTALS") {
      section = "totals";
      continue;
    }

    if (section === "guest") guestData.push(cell);
    if (section === "orders") ordersData.push(cell);
    if (section === "totals") totalsData.push(cell);
  }

  // --- GUEST ---
  const invoiceData = {
    name: guestData[6],
    invNumber: guestData[7],
    dateOrder: guestData[8],
    checkIn: guestData[9],
    checkOut: guestData[10],
    room: guestData[11],
  };

  // --- ORDERS ---
  // Header:
  // Jumlah Malam | Rate | Is Discount? | Total Rate | Keterangan

  const orders = [];
  for (let i = 5; i < ordersData.length; i += 5) {
    const row = {
      nights: cleanNumber(ordersData[i]) + " Malam",
      rate: cleanNumber(ordersData[i + 1]),
      isDiscount: ordersData[i + 2],
      totalRate: cleanNumber(ordersData[i + 3]),
      description: ordersData[i + 4],
    };

    orders.push(row);
  }

  invoiceData.orders = orders;

  // --- TOTALS ---
  invoiceData.subtotal = cleanNumber(totalsData[4]);
  invoiceData.pajak = cleanNumber(totalsData[5]);
  invoiceData.total = cleanNumber(totalsData[6]);
  invoiceData.dp = "= " + cleanNumber(totalsData[7]);

  return invoiceData;
}

// Contoh pemakaian:
const data = loadInvoiceFromUploadedExcel("data.xlsx");

function drawCenteredAtPoint(page, font, text, fontSize, anchorX, anchorY) {
  const textWidth = font.widthOfTextAtSize(text, fontSize);

  const x = anchorX - textWidth / 2;
  const y = anchorY;

  page.drawText(text, {
    x,
    y,
    size: fontSize,
    font,
  });
}

function drawOrder(page, font, orders, fontSize, anchorX, anchorY) {
  drawCenteredAtPoint(page, font, orders.nights, fontSize, anchorX, anchorY);
  drawCenteredAtPoint(
    page,
    font,
    orders.description,
    fontSize,
    anchorX + 130,
    anchorY
  );
  drawCenteredAtPoint(
    page,
    font,
    orders.rate,
    fontSize,
    anchorX + 280,
    anchorY
  );
  drawCenteredAtPoint(
    page,
    font,
    orders.totalRate,
    fontSize,
    anchorX + 390,
    anchorY
  );
}

async function fillInvoice() {
  // 1. Baca file template invoice
  const existingPdfBytes = fs.readFileSync("exemple.pdf");

  // 2. Load PDF ke pdf-lib
  const pdfDoc = await PDFDocument.load(existingPdfBytes);

  // 3. Ambil halaman pertama (misal invoice hanya 1 halaman)
  const page = pdfDoc.getPages()[0];

  // 4. Siapkan font
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // 5. Tulis teks ke posisi tertentu (x, y)
  // Sesuaikan koordinat dengan template PDF kamu

  // Name
  page.drawText(data.name, {
    x: 130,
    y: 653,
    size: 18,
    font: fontBold,
  });

  // Invoice Number
  drawCenteredAtPoint(page, font, data.invNumber, 12, 490, 630);

  // Order Date
  page.drawText(data.dateOrder, {
    x: 203,
    y: 620,
    size: 12,
    font,
  });

  // Check-in Date
  page.drawText(data.checkIn, {
    x: 203,
    y: 600,
    size: 12,
    font,
  });

  // Check-out Date
  page.drawText(data.checkOut, {
    x: 203,
    y: 582,
    size: 12,
    font,
  });

  // Room
  page.drawText(data.room, {
    x: 203,
    y: 566,
    size: 12,
    font,
  });

  // Orders
  for (let i = 0; i < data.orders.length; i++) {
    drawOrder(page, font, data.orders[i], 12, 85, 500 - i * 20);
  }

  // DP
  page.drawText("Minimal DP 50%", {
    x: 123,
    y: 285,
    size: 12,
    font,
  });
  page.drawText(data.dp, {
    x: 130,
    y: 267,
    size: 12,
    font: fontBold,
  });

  // Subtotal
  drawCenteredAtPoint(page, font, data.subtotal, 12, 475, 233);

  // Pajak
  drawCenteredAtPoint(page, font, data.pajak, 12, 475, 205);

  // Total
  drawCenteredAtPoint(page, fontBold, data.total, 12, 475, 177);

  // 6. Simpan hasilnya
  const pdfBytes = await pdfDoc.save();
  fs.writeFileSync(`Invoice/${data.name}_${data.invNumber}.pdf`, pdfBytes);

  console.log("Invoice berhasil dibuat");
}

fillInvoice();
