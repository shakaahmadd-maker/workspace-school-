import { jsPDF } from 'jspdf';
import type { FeeInvoiceItem } from '../shared/adminTypes.ts';

/**
 * Generates a print-ready A4 Landscape 3-Copy Fee Challan Voucher PDF
 * (Bank Copy | School Accounts Copy | Student & Guardian Copy)
 */
export function downloadFeeChallanPdf(invoice: FeeInvoiceItem): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = 297;
  const pageHeight = 210;
  const margin = 8;
  const colGap = 5;
  const copyWidth = (pageWidth - margin * 2 - colGap * 2) / 3;

  const copies = ['BANK COPY', 'SCHOOL ACCOUNTS COPY', 'STUDENT / GUARDIAN COPY'];

  copies.forEach((copyTitle, idx) => {
    const x = margin + idx * (copyWidth + colGap);
    const y = 10;

    // Outer voucher frame
    doc.setDrawColor(0, 33, 87);
    doc.setLineWidth(0.5);
    doc.rect(x, y, copyWidth, pageHeight - 20);

    // Collegiate Navy header band
    doc.setFillColor(0, 33, 87);
    doc.rect(x, y, copyWidth, 24, 'F');

    // Gold accent line under header
    doc.setFillColor(244, 180, 26);
    doc.rect(x, y + 24, copyWidth, 1.5, 'F');

    // School title
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('CORNERSTONE SCHOOL', x + copyWidth / 2, y + 8, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('420 Heritage Quadrangle · Est. 1988', x + copyWidth / 2, y + 13, { align: 'center' });

    doc.setTextColor(244, 180, 26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(copyTitle, x + copyWidth / 2, y + 20, { align: 'center' });

    // Invoice metadata
    let cursor = y + 32;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(8);

    const drawPair = (label: string, value: string) => {
      doc.setFont('helvetica', 'bold');
      doc.text(`${label}:`, x + 4, cursor);
      doc.setFont('helvetica', 'normal');
      doc.text(value, x + copyWidth - 4, cursor, { align: 'right' });
      cursor += 5.8;
    };

    drawPair('Challan / Invoice No', invoice.invoiceNo);
    drawPair('Billing Month', invoice.billingMonth);
    drawPair('Due Date', invoice.dueDate);
    drawPair('Receipt No', invoice.receiptNo || 'Pending Payment');
    drawPair('Status', invoice.status);

    // Divider
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.line(x + 4, cursor, x + copyWidth - 4, cursor);
    cursor += 5.5;

    // Student details
    drawPair('Student Name', invoice.studentName);
    drawPair('Roll Number', invoice.rollNumber);
    drawPair('Class / Section', `${invoice.gradeName.slice(0, 18)} · ${invoice.sectionName}`);
    drawPair('Guardian', invoice.guardianName);
    if (invoice.familyGroupId) {
      drawPair('Family Group', invoice.familyGroupId);
    }

    // Fee Breakdown Header
    cursor += 2;
    doc.setFillColor(238, 242, 247);
    doc.rect(x + 4, cursor - 3.5, copyWidth - 8, 6.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 33, 87);
    doc.text('Fee Particulars', x + 6, cursor + 1);
    doc.text('Amount ($)', x + copyWidth - 6, cursor + 1, { align: 'right' });
    cursor += 8;

    doc.setTextColor(15, 23, 42);
    const drawLineItem = (label: string, amount: string, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.text(label, x + 6, cursor);
      doc.text(amount, x + copyWidth - 6, cursor, { align: 'right' });
      cursor += 5.6;
    };

    drawLineItem('Monthly Tuition Fee', `$${invoice.tuitionAmount.toFixed(2)}`);
    drawLineItem('Science & Robotics Lab Fee', `$${invoice.labAmount.toFixed(2)}`);
    drawLineItem('Sports & Library Dues', `$${invoice.sportsLibraryAmount.toFixed(2)}`);
    if (invoice.siblingDiscount > 0) {
      drawLineItem('Sibling Concession', `-$${invoice.siblingDiscount.toFixed(2)}`);
    }
    if (invoice.scholarshipDiscount > 0) {
      drawLineItem('Merit Scholarship Waiver', `-$${invoice.scholarshipDiscount.toFixed(2)}`);
    }

    doc.setDrawColor(0, 33, 87);
    doc.line(x + 4, cursor - 1.5, x + copyWidth - 4, cursor - 1.5);
    cursor += 3.5;

    drawLineItem('NET PAYABLE', `$${invoice.netPayable.toFixed(2)}`, true);
    drawLineItem('Amount Paid to Date', `$${invoice.amountPaid.toFixed(2)}`);
    const balance = Math.max(0, invoice.netPayable - invoice.amountPaid);
    drawLineItem('Balance Due', `$${balance.toFixed(2)}`, true);

    if (invoice.notes) {
      cursor += 2;
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7);
      doc.setTextColor(71, 85, 105);
      const wrapped = doc.splitTextToSize(`Note: ${invoice.notes}`, copyWidth - 10);
      doc.text(wrapped, x + 5, cursor);
    }

    // Bank, Easypaisa & JazzCash Footer Stub
    const footerY = pageHeight - 38;
    doc.setDrawColor(203, 213, 225);
    doc.line(x + 4, footerY, x + copyWidth - 4, footerY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(0, 33, 87);
    doc.text('Digital & Bank Payment Channels (Cornerstone School Accounts):', x + 4, footerY + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text('Easypaisa: 0345-8824100 (Till 98241005) | JazzCash: 0300-8824100', x + 4, footerY + 9);
    doc.text('Meezan Bank / RAAST IBAN: PK48 MEZN 0002 1401 0458 9120', x + 4, footerY + 13.5);

    doc.setDrawColor(100, 116, 139);
    doc.line(x + 6, pageHeight - 16, x + 36, pageHeight - 16);
    doc.line(x + copyWidth - 36, pageHeight - 16, x + copyWidth - 6, pageHeight - 16);
    doc.text('Depositor Sign', x + 10, pageHeight - 12);
    doc.text('Accounts / Stamp', x + copyWidth - 33, pageHeight - 12);

    // Perforated cut line between copies
    if (idx < 2) {
      const cutX = x + copyWidth + colGap / 2;
      doc.setDrawColor(148, 163, 184);
      doc.setLineDashPattern([2, 2], 0);
      doc.line(cutX, 6, cutX, pageHeight - 6);
      doc.setLineDashPattern([], 0);
    }
  });

  doc.save(`Cornerstone-Challan-${invoice.invoiceNo}.pdf`);
}
