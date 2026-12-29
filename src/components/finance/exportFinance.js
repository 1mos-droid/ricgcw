import { format } from 'date-fns';
import { saveBrandedWorkbook } from '../../utils/brandedWorkbook';
import { safeParseDate } from '../../utils/dateUtils';
import { addPdfFooters, addPdfLetterhead, PDF_BRAND, PDF_INK, PDF_MARGIN } from '../../utils/pdfLetterhead';

/**
 * Exports the given ledger rows as a PDF report (summary + ledger table).
 * jsPDF and autotable load on demand so they never weigh on page load.
 * @param {Array<object>} data
 * @param {{ scope: string, fileName: string }} options
 * @returns {Promise<void>}
 */
export const exportFinancePdf = async (data, { scope, fileName }) => {
  const [jspdfModule, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const JsPDF = jspdfModule.jsPDF || jspdfModule.default;
  const autoTable = autoTableModule.default || autoTableModule.autoTable;

  const doc = new JsPDF();
  const startY = await addPdfLetterhead(doc, {
    title: 'Financial report',
    lines: [scope, `Generated ${new Date().toLocaleString()}`],
  });

  const income = data.filter((t) => t.type === 'contribution');
  const expenses = data.filter((t) => t.type === 'expense');
  const incomeTotal = income.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const expenseTotal = expenses.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  autoTable(doc, {
    head: [['Summary Category', 'Total Amount']],
    body: [
      ['Total Income', `GHC ${incomeTotal.toLocaleString()}`],
      ['Total Expenses', `GHC ${expenseTotal.toLocaleString()}`],
      ['Net Balance', `GHC ${(incomeTotal - expenseTotal).toLocaleString()}`],
    ],
    startY,
    margin: PDF_MARGIN,
    theme: 'grid',
    headStyles: { fillColor: PDF_BRAND },
  });

  doc.setFontSize(14);
  doc.setTextColor(...PDF_INK);
  doc.text('Transaction Ledger', 14, doc.lastAutoTable.finalY + 15);

  autoTable(doc, {
    head: [['Date', 'Description', 'Branch', 'Type', 'Amount']],
    body: data.map((t) => [
      format(safeParseDate(t.date), 'yyyy-MM-dd'),
      t.description,
      t.category,
      String(t.type || '').toUpperCase(),
      `GHC ${Number(t.amount).toLocaleString()}`,
    ]),
    startY: doc.lastAutoTable.finalY + 20,
    margin: PDF_MARGIN,
    theme: 'striped',
    headStyles: { fillColor: PDF_BRAND },
    styles: { fontSize: 8 },
  });
  await addPdfFooters(doc);
  doc.save(`${fileName}.pdf`);
};

/**
 * Exports the given ledger rows as an Excel workbook (one row per record).
 * @param {Array<object>} data
 * @param {{ fileName: string }} options
 * @returns {Promise<void>}
 */
export const exportFinanceXlsx = (data, { fileName }) => saveBrandedWorkbook({
  title: 'Financial report',
  sheets: [{ name: 'Transactions', rows: data }],
  fileName,
});
