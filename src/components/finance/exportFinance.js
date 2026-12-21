import { format } from 'date-fns';
import { safeParseDate } from '../../utils/dateUtils';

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
  doc.setFontSize(20);
  doc.setTextColor(91, 75, 219);
  doc.text('FINANCIAL REPORT', 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated on ${new Date().toLocaleString()}`, 14, 28);
  doc.text(`Scope: ${scope}`, 14, 34);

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
    startY: 40,
    theme: 'grid',
    headStyles: { fillColor: [22, 163, 74] },
  });

  doc.setFontSize(14);
  doc.setTextColor(0);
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
    theme: 'striped',
    headStyles: { fillColor: [91, 75, 219] },
    styles: { fontSize: 8 },
  });
  doc.save(`${fileName}.pdf`);
};

/**
 * Exports the given ledger rows as an Excel workbook (one row per record).
 * @param {Array<object>} data
 * @param {{ fileName: string }} options
 * @returns {Promise<void>}
 */
export const exportFinanceXlsx = async (data, { fileName }) => {
  const XLSX = await import('xlsx');
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
};
