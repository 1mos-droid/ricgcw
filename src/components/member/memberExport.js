import { format } from 'date-fns';
import { saveBrandedWorkbook } from '../../utils/brandedWorkbook';
import { safeParseDate } from '../../utils/dateUtils';
import { addPdfFooters, addPdfLetterhead, PDF_BRAND, PDF_MARGIN } from '../../utils/pdfLetterhead';

const joined = (member) => (member.createdAt ? format(safeParseDate(member.createdAt), 'yyyy-MM-dd') : '');

/**
 * Download the given members as a PDF or Excel file. The PDF and spreadsheet
 * libraries are loaded only at the moment of export.
 * @param {Array<object>} members
 * @param {'pdf'|'excel'} formatType
 * @returns {Promise<void>}
 */
export const exportMembers = async (members, formatType) => {
  const fileName = `member_directory_${new Date().toISOString().slice(0, 10)}`;
  if (formatType === 'pdf') {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
    const pdf = new jsPDF();
    const startY = await addPdfLetterhead(pdf, {
      title: 'Member directory',
      lines: [`${members.length} ${members.length === 1 ? 'person' : 'people'}`, `Generated ${new Date().toLocaleString()}`],
    });
    autoTable(pdf, {
      head: [['ID', 'Name', 'Email', 'Phone', 'Branch', 'Status', 'Joined']],
      body: members.map((m) => [m.memberId || 'N/A', m.name, m.email || 'N/A', m.phone || 'N/A', m.branch || 'Main', m.status || 'Active', joined(m) || 'N/A']),
      startY,
      margin: PDF_MARGIN,
      theme: 'grid',
      headStyles: { fillColor: PDF_BRAND },
    });
    await addPdfFooters(pdf);
    pdf.save(`${fileName}.pdf`);
    return;
  }
  const rows = members.map((m) => ({
    ID: m.memberId || '',
    Name: m.name,
    Email: m.email || '',
    Phone: m.phone || '',
    Branch: m.branch || '',
    Department: m.department || '',
    Status: m.status || '',
    Joined: joined(m),
  }));
  await saveBrandedWorkbook({ title: 'Member directory', sheets: [{ name: 'Members', rows }], fileName });
};
