import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { GradebookLedgerItem } from '../shared/adminTypes.ts';
import type {
  ComputedStudentLedgerRow,
  FullTestItem,
  LedgerColumnItem,
  PublishedResultCard,
} from '../shared/phase3Types.ts';

function drawLetterhead(doc: jsPDF, pageWidth: number, subtitle: string) {
  doc.setFillColor(0, 33, 87);
  doc.rect(0, 0, pageWidth, 24, 'F');
  doc.setFillColor(244, 180, 26);
  doc.rect(0, 24, pageWidth, 1.8, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('CORNERSTONE SCHOOL', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text('420 Heritage Quadrangle · Collegiate Preparatory & STEM Academy · Est. 1988', 14, 17.5);

  doc.setTextColor(244, 180, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(subtitle.toUpperCase(), pageWidth - 14, 14, { align: 'right' });
}

// ============================================================================
// 1. CLASS RESULT SHEET PDF (A4 Landscape)
// ============================================================================
export function downloadClassResultSheetPdf(params: {
  ledger: GradebookLedgerItem;
  columns: LedgerColumnItem[];
  rows: ComputedStudentLedgerRow[];
}): void {
  const { ledger, columns, rows } = params;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = 297;
  const pageHeight = 210;

  drawLetterhead(doc, pageWidth, 'Official Class Result Sheet');

  // Metadata strip
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`${ledger.subjectCode} — ${ledger.subjectName}`, 14, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Class: ${ledger.gradeName} · Section: ${ledger.sectionName} · Term: ${ledger.termName} · Faculty: ${ledger.teacherName}`,
    14,
    39.5,
  );
  doc.text(
    `Status: ${ledger.isLocked ? 'LOCKED & FINALIZED' : 'OPEN DRAFT'} · Generated: ${new Date().toLocaleDateString()}`,
    pageWidth - 14,
    39.5,
    { align: 'right' },
  );

  // Table layout
  const startX = 14;
  let y = 46;
  const tableWidth = pageWidth - 28;
  const rollW = 24;
  const nameW = 46;
  const summaryColsW = 68; // Raw, %, Grade, GPA, Rank
  const availColW = tableWidth - rollW - nameW - summaryColsW;
  const scoreColW = columns.length > 0 ? Math.min(34, availColW / columns.length) : 0;

  // Table Header
  doc.setFillColor(0, 33, 87);
  doc.rect(startX, y, tableWidth, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);

  let cx = startX;
  doc.text('Roll No', cx + 2, y + 6.2);
  cx += rollW;
  doc.text('Student Name', cx + 2, y + 6.2);
  cx += nameW;
  for (const col of columns) {
    const shortTitle = col.title.length > 14 ? `${col.title.slice(0, 13)}…` : col.title;
    doc.text(`${shortTitle}`, cx + 2, y + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text(`/${col.maxMarks} (${col.weightage}%)`, cx + 2, y + 8.3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    cx += scoreColW;
  }
  const summaryStart = startX + tableWidth - summaryColsW;
  doc.text('Total', summaryStart + 2, y + 6.2);
  doc.text('Wtd %', summaryStart + 18, y + 6.2);
  doc.text('Grade', summaryStart + 34, y + 6.2);
  doc.text('GPA', summaryStart + 47, y + 6.2);
  doc.text('Rank', summaryStart + 58, y + 6.2);
  y += 10;

  // Rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  rows.forEach((row, idx) => {
    if (y > pageHeight - 28) {
      doc.addPage();
      drawLetterhead(doc, pageWidth, 'Official Class Result Sheet (Cont.)');
      y = 34;
    }
    if (idx % 2 === 1) {
      doc.setFillColor(246, 248, 251);
      doc.rect(startX, y, tableWidth, 8, 'F');
    }
    doc.setDrawColor(220, 227, 236);
    doc.line(startX, y + 8, startX + tableWidth, y + 8);
    doc.setTextColor(15, 23, 42);

    let rx = startX;
    doc.text(row.rollNumber, rx + 2, y + 5.5);
    rx += rollW;
    doc.setFont('helvetica', 'bold');
    doc.text(row.studentName.slice(0, 24), rx + 2, y + 5.5);
    doc.setFont('helvetica', 'normal');
    rx += nameW;

    for (const col of columns) {
      const val = row.scores[col.id];
      doc.text(val === null || val === undefined ? '—' : String(val), rx + 2, y + 5.5);
      rx += scoreColW;
    }

    doc.text(`${row.rawObtained}/${row.rawMax}`, summaryStart + 2, y + 5.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`${row.weightedPercentage.toFixed(1)}%`, summaryStart + 18, y + 5.5);
    doc.text(row.letterGrade, summaryStart + 34, y + 5.5);
    doc.text(row.gpa.toFixed(2), summaryStart + 47, y + 5.5);
    doc.text(`#${row.rank}`, summaryStart + 58, y + 5.5);
    doc.setFont('helvetica', 'normal');
    y += 8;
  });

  // Class Average footer row
  const avgPct =
    rows.length > 0
      ? (rows.reduce((s, r) => s + r.weightedPercentage, 0) / rows.length).toFixed(1)
      : '0.0';
  const avgGpa =
    rows.length > 0 ? (rows.reduce((s, r) => s + r.gpa, 0) / rows.length).toFixed(2) : '0.00';

  doc.setFillColor(238, 242, 247);
  doc.rect(startX, y, tableWidth, 8.5, 'F');
  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.text(`CLASS AVERAGE (${rows.length} Students)`, startX + 2, y + 5.7);
  doc.text(`${avgPct}%`, summaryStart + 18, y + 5.7);
  doc.text(avgGpa, summaryStart + 47, y + 5.7);

  // Signature block
  const sigY = Math.min(pageHeight - 16, y + 22);
  doc.setDrawColor(100, 116, 139);
  doc.line(14, sigY, 74, sigY);
  doc.line(115, sigY, 175, sigY);
  doc.line(220, sigY, 283, sigY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Subject Teacher (${ledger.teacherName})`, 14, sigY + 4.5);
  doc.text('Head of Department', 115, sigY + 4.5);
  doc.text('Controller of Examinations', 220, sigY + 4.5);

  const safeCode = ledger.subjectCode.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`cornerstone-result-sheet-${safeCode}.pdf`);
}

// ============================================================================
// 2. PRINT-READY QUESTION PAPER PDF (A4 Portrait)
// ============================================================================
export function downloadTestQuestionPaperPdf(test: FullTestItem): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentW = pageWidth - margin * 2;

  drawLetterhead(doc, pageWidth, 'Examination Question Paper');

  let y = 33;
  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(test.title, pageWidth / 2, y, { align: 'center' });
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${test.subjectCode} · ${test.subjectName} | ${test.sectionLabel} | ${test.termName}`,
    pageWidth / 2,
    y,
    { align: 'center' },
  );
  y += 6;

  // Student info box
  doc.setDrawColor(0, 33, 87);
  doc.setLineWidth(0.35);
  doc.rect(margin, y, contentW, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text('Student Name: ___________________________________', margin + 4, y + 6.5);
  doc.text('Roll Number: ___________________', margin + 115, y + 6.5);
  doc.text(`Time Allowed: ${test.durationMinutes} Minutes`, margin + 4, y + 13.5);
  doc.text(`Maximum Marks: ${test.totalMarks}`, margin + 74, y + 13.5);
  doc.text('Date: _____________________', margin + 128, y + 13.5);
  y += 23;

  // Instructions
  doc.setFillColor(246, 248, 251);
  doc.rect(margin, y, contentW, 13, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(0, 33, 87);
  doc.text('INSTRUCTIONS:', margin + 3, y + 4.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const instLines = doc.splitTextToSize(test.instructions, contentW - 6);
  doc.text(instLines.slice(0, 2), margin + 3, y + 9.5);
  y += 19;

  // Questions
  test.questions.forEach((q, idx) => {
    const promptLines = doc.splitTextToSize(`Q${idx + 1}. ${q.prompt}`, contentW - 22);
    const estHeight =
      promptLines.length * 4.8 +
      (q.questionType === 'MCQ' || q.questionType === 'TRUE_FALSE'
        ? (q.options?.length || 2) * 5 + 6
        : q.questionType === 'LONG_ESSAY'
          ? 30
          : q.questionType === 'SHORT_ANSWER'
            ? 18
            : 10);

    if (y + estHeight > pageHeight - 20) {
      doc.addPage();
      drawLetterhead(doc, pageWidth, 'Question Paper (Continued)');
      y = 33;
    }

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(promptLines, margin, y);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(138, 103, 16);
    doc.text(`[${q.maxMarks} ${q.maxMarks === 1 ? 'mark' : 'marks'}]`, pageWidth - margin, y, {
      align: 'right',
    });

    y += promptLines.length * 4.8 + 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);

    if (q.questionType === 'MCQ' && q.options && q.options.length > 0) {
      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
      q.options.forEach((opt, oIdx) => {
        doc.text(`   (${letters[oIdx] || oIdx + 1})  ${opt}`, margin + 3, y);
        y += 5;
      });
      y += 2;
    } else if (q.questionType === 'TRUE_FALSE') {
      doc.text('   [  ] True          [  ] False', margin + 3, y);
      y += 7;
    } else if (q.questionType === 'FILL_BLANK') {
      doc.setDrawColor(148, 163, 184);
      doc.line(margin + 3, y + 3, margin + 90, y + 3);
      y += 9;
    } else {
      const lineCount = q.questionType === 'LONG_ESSAY' ? 5 : 3;
      doc.setDrawColor(203, 213, 225);
      for (let l = 0; l < lineCount; l++) {
        doc.line(margin + 2, y + 4, pageWidth - margin, y + 4);
        y += 6.5;
      }
      y += 3;
    }
  });

  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('— End of Question Paper —', pageWidth / 2, pageHeight - 10, { align: 'center' });

  const safeTitle = test.subjectCode.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`cornerstone-question-paper-${safeTitle}.pdf`);
}

// ============================================================================
// 3. CONFIDENTIAL ANSWER KEY & RUBRIC PDF (A4 Portrait)
// ============================================================================
export function downloadTestAnswerKeyPdf(test: FullTestItem): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentW = pageWidth - margin * 2;

  drawLetterhead(doc, pageWidth, 'Confidential Answer Key & Rubric');

  let y = 33;
  doc.setTextColor(153, 27, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('FOR FACULTY USE ONLY — DO NOT DISTRIBUTE PRIOR TO ASSESSMENT', margin, y);
  y += 6;

  doc.setTextColor(0, 33, 87);
  doc.setFontSize(12);
  doc.text(`${test.title} (${test.subjectCode})`, margin, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Section: ${test.sectionLabel} · Teacher: ${test.teacherName} · Total Marks: ${test.totalMarks}`,
    margin,
    y,
  );
  y += 8;

  test.questions.forEach((q, idx) => {
    const qLines = doc.splitTextToSize(`Q${idx + 1} (${q.questionType}, ${q.maxMarks}m): ${q.prompt}`, contentW - 6);
    const ansLines = doc.splitTextToSize(`Model Answer: ${q.correctAnswer}`, contentW - 6);
    const rubLines = doc.splitTextToSize(`Grading Rubric: ${q.gradingRubric}`, contentW - 6);
    const blockH = (qLines.length + ansLines.length + rubLines.length) * 4.5 + 10;

    if (y + blockH > pageHeight - 16) {
      doc.addPage();
      drawLetterhead(doc, pageWidth, 'Answer Key & Rubric (Cont.)');
      y = 33;
    }

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(220, 227, 236);
    doc.rect(margin, y, contentW, blockH, 'FD');

    let cy = y + 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(0, 33, 87);
    doc.text(qLines, margin + 3, cy);
    cy += qLines.length * 4.5 + 1.5;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(22, 101, 52);
    doc.text(ansLines, margin + 3, cy);
    cy += ansLines.length * 4.5 + 1.5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(rubLines, margin + 3, cy);

    y += blockH + 4;
  });

  const safeCode = test.subjectCode.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`cornerstone-answer-key-${safeCode}.pdf`);
}

// ============================================================================
// 4. OFFICIAL STUDENT REPORT CARD PDF (A4 Portrait + Verification QR)
// ============================================================================
export async function downloadOfficialReportCardPdf(data: {
  student: {
    fullName: string;
    rollNumber?: string;
    admissionNo?: string;
    gradeName?: string;
    sectionName?: string;
    guardianName?: string;
  };
  sessionName: string;
  attendance: {
    percentage: number;
    present: number;
    late: number;
    absent: number;
    excused: number;
    totalDays: number;
  };
  subjects: Array<{
    subjectCode: string;
    subjectName: string;
    teacherName: string;
    rawObtained: number;
    rawMax: number;
    weightedPercentage: number;
    letterGrade: string;
    gpa: number;
    rank: number;
  }>;
  summary: {
    overallPercentage: number;
    overallGrade: string;
    overallGpa: number;
    overallRank: number;
    classSize: number;
    verificationCode: string;
  };
}): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentW = pageWidth - margin * 2;

  drawLetterhead(doc, pageWidth, 'Official Academic Report Card');

  // Student Details Box
  let y = 32;
  doc.setDrawColor(0, 33, 87);
  doc.setLineWidth(0.35);
  doc.rect(margin, y, contentW, 28);
  doc.setFillColor(246, 248, 251);
  doc.rect(margin, y, contentW, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 33, 87);
  doc.text(`SCHOLAR PARTICULARS · ${data.sessionName.toUpperCase()}`, margin + 4, y + 4.8);

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text('Student Name:', margin + 4, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(data.student.fullName, margin + 32, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Roll Number:', margin + 105, y + 13);
  doc.setFont('helvetica', 'normal');
  doc.text(data.student.rollNumber || 'N/A', margin + 132, y + 13);

  doc.setFont('helvetica', 'bold');
  doc.text('Class & Section:', margin + 4, y + 19.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${data.student.gradeName || ''} · ${data.student.sectionName || ''}`, margin + 32, y + 19.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Admission No:', margin + 105, y + 19.5);
  doc.setFont('helvetica', 'normal');
  doc.text(data.student.admissionNo || 'N/A', margin + 132, y + 19.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Parent / Guardian:', margin + 4, y + 25.5);
  doc.setFont('helvetica', 'normal');
  doc.text(data.student.guardianName || '—', margin + 36, y + 25.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Issue Date:', margin + 105, y + 25.5);
  doc.setFont('helvetica', 'normal');
  doc.text(new Date().toLocaleDateString(), margin + 132, y + 25.5);

  y += 35;

  // Subject Marks Table
  doc.setFillColor(0, 33, 87);
  doc.rect(margin, y, contentW, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Code', margin + 3, y + 5.8);
  doc.text('Subject & Instructor', margin + 22, y + 5.8);
  doc.text('Marks', margin + 108, y + 5.8);
  doc.text('Weighted %', margin + 130, y + 5.8);
  doc.text('Grade', margin + 153, y + 5.8);
  doc.text('GPA', margin + 168, y + 5.8);
  y += 9;

  data.subjects.forEach((subj, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(246, 248, 251);
      doc.rect(margin, y, contentW, 11, 'F');
    }
    doc.setDrawColor(220, 227, 236);
    doc.line(margin, y + 11, margin + contentW, y + 11);

    doc.setTextColor(0, 33, 87);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(subj.subjectCode, margin + 3, y + 5.5);

    doc.setTextColor(15, 23, 42);
    doc.text(subj.subjectName.slice(0, 40), margin + 22, y + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(`Faculty: ${subj.teacherName}`, margin + 22, y + 9);

    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${subj.rawObtained}/${subj.rawMax}`, margin + 108, y + 6.5);
    doc.setFont('helvetica', 'bold');
    doc.text(`${subj.weightedPercentage.toFixed(1)}%`, margin + 130, y + 6.5);
    doc.text(subj.letterGrade, margin + 154, y + 6.5);
    doc.text(subj.gpa.toFixed(2), margin + 168, y + 6.5);
    y += 11;
  });

  // Overall Summary Strip
  y += 6;
  const cardW = (contentW - 9) / 4;
  const summaryBoxes = [
    { label: 'OVERALL AVERAGE', value: `${data.summary.overallPercentage.toFixed(1)}%` },
    { label: 'CUMULATIVE GPA', value: `${data.summary.overallGpa.toFixed(2)} / 4.00` },
    { label: 'CLASS STANDING', value: `Rank #${data.summary.overallRank} of ${data.summary.classSize}` },
    { label: 'ATTENDANCE', value: `${data.attendance.percentage}% (${data.attendance.present + data.attendance.late}/${data.attendance.totalDays})` },
  ];

  summaryBoxes.forEach((box, idx) => {
    const bx = margin + idx * (cardW + 3);
    doc.setFillColor(246, 248, 251);
    doc.setDrawColor(220, 227, 236);
    doc.rect(bx, y, cardW, 18, 'FD');
    doc.setFillColor(244, 180, 26);
    doc.rect(bx, y, cardW, 1.4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(box.label, bx + 3, y + 6.5);
    doc.setFontSize(10);
    doc.setTextColor(0, 33, 87);
    doc.text(box.value, bx + 3, y + 13.5);
  });

  y += 28;

  // Attendance & Grading Legend + QR Verification Block
  const qrPayload = `CORNERSTONE-TRANSCRIPT|${data.summary.verificationCode}|${data.student.rollNumber || ''}|GPA:${data.summary.overallGpa.toFixed(2)}`;
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 140,
    margin: 1,
    color: { dark: '#002157', light: '#FFFFFF' },
  });

  doc.setDrawColor(220, 227, 236);
  doc.rect(margin, y, contentW, 34);
  doc.addImage(qrDataUrl, 'PNG', margin + 4, y + 3, 28, 28);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(0, 33, 87);
  doc.text('DIGITAL TRANSCRIPT VERIFICATION', margin + 37, y + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(`Verification Reference Code: ${data.summary.verificationCode}`, margin + 37, y + 15);
  doc.text(
    `Attendance Breakdown: Present ${data.attendance.present} · Late ${data.attendance.late} · Absent ${data.attendance.absent} · Excused ${data.attendance.excused}`,
    margin + 37,
    y + 21,
  );
  doc.text(
    'Grading Scale: A+ (90+) · A (85+) · A- (80+) · B+ (75+) · B (70+) · C+ (65+) · C (60+) · D (50+)',
    margin + 37,
    y + 27,
  );

  // Signatures
  const sigY = pageHeight - 28;
  doc.setDrawColor(100, 116, 139);
  doc.line(margin, sigY, margin + 52, sigY);
  doc.line(margin + 65, sigY, margin + 117, sigY);
  doc.line(margin + 130, sigY, margin + 182, sigY);
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Class Advisor', margin, sigY + 5);
  doc.text('Office of the Registrar', margin + 65, sigY + 5);
  doc.text('Principal, Cornerstone School', margin + 130, sigY + 5);

  const safeRoll = (data.student.rollNumber || 'student').replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`cornerstone-report-card-${safeRoll}.pdf`);
}

// ============================================================================
// 5. PRINTABLE DIGITAL STUDENT ID CARD PDF
// ============================================================================
export async function downloadStudentIdCardPdf(card: {
  fullName: string;
  rollNumber: string;
  admissionNo: string;
  gradeName: string;
  sectionName: string;
  guardianName: string;
  guardianPhone: string;
  sessionName: string;
  validThru: string;
  campusAddress: string;
  verificationToken: string;
}): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a5' });
  const pageWidth = 210;

  drawLetterhead(doc, pageWidth, 'Official Student Identity Card');

  const qrDataUrl = await QRCode.toDataURL(card.verificationToken, {
    width: 160,
    margin: 1,
    color: { dark: '#002157', light: '#FFFFFF' },
  });

  // Two side-by-side CR80-proportioned cards (88mm x 56mm each)
  const cardW = 88;
  const cardH = 56;
  const frontX = 14;
  const backX = 108;
  const cardY = 44;

  // FRONT CARD
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(0, 33, 87);
  doc.setLineWidth(0.5);
  doc.roundedRect(frontX, cardY, cardW, cardH, 3, 3, 'FD');

  doc.setFillColor(0, 33, 87);
  doc.rect(frontX, cardY, cardW, 14, 'F');
  doc.setFillColor(244, 180, 26);
  doc.rect(frontX, cardY + 14, cardW, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('CORNERSTONE SCHOOL', frontX + 4, cardY + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(244, 180, 26);
  doc.text(`STUDENT IDENTITY CARD · ${card.sessionName}`, frontX + 4, cardY + 11.2);

  // Monogram photo placeholder
  doc.setFillColor(238, 242, 247);
  doc.setDrawColor(0, 33, 87);
  doc.rect(frontX + 4, cardY + 19, 20, 24, 'FD');
  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  const initials = card.fullName
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  doc.text(initials, frontX + 14, cardY + 33, { align: 'center' });

  // Student front fields
  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(card.fullName, frontX + 28, cardY + 23.5);

  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.text(`Roll No: ${card.rollNumber}`, frontX + 28, cardY + 29.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Class: ${card.gradeName}`, frontX + 28, cardY + 34.5);
  doc.text(`Section: ${card.sectionName}`, frontX + 28, cardY + 39.5);
  doc.text(`Admission: ${card.admissionNo}`, frontX + 28, cardY + 44.5);

  doc.setFillColor(246, 248, 251);
  doc.rect(frontX + 0.5, cardY + 48.5, cardW - 1, 7, 'F');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Valid Through: ${card.validThru}`, frontX + 4, cardY + 53);
  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.text('ACTIVE SCHOLAR', frontX + cardW - 4, cardY + 53, { align: 'right' });

  // BACK CARD
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(0, 33, 87);
  doc.roundedRect(backX, cardY, cardW, cardH, 3, 3, 'FD');

  doc.setFillColor(244, 180, 26);
  doc.rect(backX, cardY, cardW, 2.5, 'F');

  doc.addImage(qrDataUrl, 'PNG', backX + 4, cardY + 7, 25, 25);

  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('EMERGENCY & GUARDIAN', backX + 33, cardY + 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(51, 65, 85);
  doc.text(`Guardian: ${card.guardianName}`, backX + 33, cardY + 16.5);
  doc.text(`Phone: ${card.guardianPhone}`, backX + 33, cardY + 21.5);
  doc.text('Campus Office: +1 (555) 210-4000', backX + 33, cardY + 26.5);
  doc.text('If found, please return to:', backX + 33, cardY + 32);

  doc.setFontSize(6.8);
  doc.text(card.campusAddress, backX + 4, cardY + 38.5);
  doc.text(
    'This card remains the property of Cornerstone School and must be carried on campus.',
    backX + 4,
    cardY + 43,
  );

  doc.setDrawColor(148, 163, 184);
  doc.line(backX + 48, cardY + 50, backX + 83, cardY + 50);
  doc.setFontSize(6.2);
  doc.text('Authorized Registrar Signature', backX + 65.5, cardY + 53.5, { align: 'center' });

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('FRONT SIDE', frontX + cardW / 2, cardY + cardH + 7, { align: 'center' });
  doc.text('REVERSE SIDE (QR VERIFICATION)', backX + cardW / 2, cardY + cardH + 7, {
    align: 'center',
  });

  const safeRoll = card.rollNumber.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`cornerstone-id-card-${safeRoll}.pdf`);
}

// ============================================================================
// 6. PUBLISHED RESULT CARD PDF PAGE RENDERER (SINGLE & BULK PACK WITH QR)
// ============================================================================
async function renderPublishedResultCardPage(
  doc: jsPDF,
  card: PublishedResultCard,
): Promise<void> {
  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentW = pageWidth - margin * 2;

  drawLetterhead(doc, pageWidth, `Official Result Card · ${card.termName}`);

  const qrDataUrl = await QRCode.toDataURL(
    `CORNERSTONE-RESULT|${card.verificationCode}|${card.rollNumber}|${card.percentage}%|${card.letterGrade}`,
    { width: 140, margin: 1, color: { dark: '#002157', light: '#FFFFFF' } },
  );

  // Student info card
  let y = 32;
  doc.setFillColor(246, 248, 251);
  doc.setDrawColor(220, 227, 236);
  doc.roundedRect(margin, y, contentW - 32, 30, 2, 2, 'FD');

  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(card.studentName, margin + 4, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Roll Number: ${card.rollNumber}`, margin + 4, y + 14.5);
  doc.text(`Class & Section: ${card.gradeName} · ${card.sectionName}`, margin + 4, y + 20);
  doc.text(`Academic Session: ${card.sessionCode} · Term: ${card.termName}`, margin + 4, y + 25.5);

  doc.text(`Attendance: ${card.attendancePct}%`, margin + 96, y + 14.5);
  doc.text(`Merit Points: ${card.conductPoints}`, margin + 96, y + 20);
  doc.text(`Verification: ${card.verificationCode}`, margin + 96, y + 25.5);

  doc.addImage(qrDataUrl, 'PNG', pageWidth - margin - 28, y + 1, 28, 28);
  y += 37;

  // KPI highlight strip
  const boxW = (contentW - 9) / 4;
  const kpis = [
    { label: 'TOTAL MARKS', val: `${card.totalObtained} / ${card.totalMax}` },
    { label: 'PERCENTAGE', val: `${card.percentage.toFixed(1)}%` },
    { label: 'GRADE & GPA', val: `${card.letterGrade} (${card.gpa.toFixed(2)})` },
    { label: 'SECTION RANK', val: `#${card.sectionRank} of ${card.sectionSize}` },
  ];
  kpis.forEach((k, idx) => {
    const bx = margin + idx * (boxW + 3);
    doc.setFillColor(0, 33, 87);
    doc.roundedRect(bx, y, boxW, 18, 2, 2, 'F');
    doc.setTextColor(244, 180, 26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(k.label, bx + 4, y + 6.2);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.text(k.val, bx + 4, y + 13.8);
  });
  y += 25;

  // Subjects table
  doc.setFillColor(0, 33, 87);
  doc.rect(margin, y, contentW, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text('SUBJECT', margin + 4, y + 6);
  doc.text('OBTAINED', margin + 102, y + 6, { align: 'right' });
  doc.text('MAX MARKS', margin + 128, y + 6, { align: 'right' });
  doc.text('PERCENTAGE', margin + 154, y + 6, { align: 'right' });
  doc.text('GRADE', margin + contentW - 4, y + 6, { align: 'right' });
  y += 9;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  card.subjects.forEach((sub, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(246, 248, 251);
      doc.rect(margin, y, contentW, 9, 'F');
    }
    doc.setDrawColor(220, 227, 236);
    doc.line(margin, y + 9, margin + contentW, y + 9);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(sub.subjectName, margin + 4, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.text(String(sub.obtained), margin + 102, y + 6, { align: 'right' });
    doc.text(String(sub.maxMarks), margin + 128, y + 6, { align: 'right' });
    doc.text(`${sub.percentage.toFixed(1)}%`, margin + 154, y + 6, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 33, 87);
    doc.text(sub.grade, margin + contentW - 4, y + 6, { align: 'right' });
    y += 9;
  });

  // Aggregate total row
  doc.setFillColor(238, 242, 247);
  doc.rect(margin, y, contentW, 10, 'F');
  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('AGGREGATE TOTAL', margin + 4, y + 6.6);
  doc.text(String(card.totalObtained), margin + 102, y + 6.6, { align: 'right' });
  doc.text(String(card.totalMax), margin + 128, y + 6.6, { align: 'right' });
  doc.text(`${card.percentage.toFixed(1)}%`, margin + 154, y + 6.6, { align: 'right' });
  doc.text(card.letterGrade, margin + contentW - 4, y + 6.6, { align: 'right' });
  y += 18;

  // Remarks box
  doc.setFillColor(254, 252, 232);
  doc.setDrawColor(244, 180, 26);
  doc.roundedRect(margin, y, contentW, 24, 2, 2, 'FD');
  doc.setTextColor(0, 33, 87);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('FACULTY & PRINCIPAL REMARKS', margin + 4, y + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  const remarkLines = doc.splitTextToSize(card.remarks, contentW - 8);
  doc.text(remarkLines.slice(0, 3), margin + 4, y + 12.5);

  // Signatures & Official Dispatch Footer
  const sigY = pageHeight - 30;
  doc.setDrawColor(100, 116, 139);
  doc.line(margin, sigY, margin + 52, sigY);
  doc.line(margin + 66, sigY, margin + 118, sigY);
  doc.line(margin + 130, sigY, pageWidth - margin, sigY);
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Class Advisor', margin, sigY + 4.5);
  doc.text('Controller of Examinations', margin + 66, sigY + 4.5);
  doc.text('Principal · Cornerstone School', margin + 130, sigY + 4.5);

  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Officially Dispatched by ${card.sentBy} on ${new Date(card.sentAt).toLocaleDateString()} · Verify QR code ${card.verificationCode}`,
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' },
  );
}

export async function downloadSinglePublishedResultPdf(card: PublishedResultCard): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  await renderPublishedResultCardPage(doc, card);
  const safeRoll = card.rollNumber.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`cornerstone-result-${safeRoll}-${card.termName.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}

export async function downloadBulkMasterResultsPdf(
  cards: PublishedResultCard[],
  packLabel = 'bulk-results',
): Promise<void> {
  if (cards.length === 0) return;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  for (let i = 0; i < cards.length; i++) {
    if (i > 0) doc.addPage();
    await renderPublishedResultCardPage(doc, cards[i]);
  }
  const safeLabel = packLabel.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase();
  doc.save(`cornerstone-${safeLabel}-${cards.length}-students.pdf`);
}

