import { format } from 'date-fns';
import { safeParseDate } from '../../utils/dateUtils';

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
    pdf.text('Member directory', 14, 20);
    pdf.setFontSize(10);
    pdf.text(`Generated on ${new Date().toLocaleString()}`, 14, 28);
    autoTable(pdf, {
      head: [['ID', 'Name', 'Email', 'Phone', 'Branch', 'Status', 'Joined']],
      body: members.map((m) => [m.memberId || 'N/A', m.name, m.email || 'N/A', m.phone || 'N/A', m.branch || 'Main', m.status || 'Active', joined(m) || 'N/A']),
      startY: 35,
      theme: 'grid',
      headStyles: { fillColor: [91, 75, 219] },
    });
    pdf.save(`${fileName}.pdf`);
    return;
  }
  const XLSX = await import('xlsx');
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
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Members');
  XLSX.writeFile(workbook, `${fileName}.xlsx`);
};
