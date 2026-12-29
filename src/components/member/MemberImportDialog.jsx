import React, { useRef, useState } from 'react';
import { Button, CircularProgress } from '@mui/material';
import { FileSpreadsheet, Upload } from 'lucide-react';
import ResponsiveDialog from '../page/ResponsiveDialog';
import StatusChip from '../page/StatusChip';
import { findHeadingRow, mapImportRows } from './memberImport';
import './MemberProfile.css';

/**
 * Spreadsheet import: pick an .xlsx/.xls/.csv file, preview what will be
 * created (duplicates by name are skipped), then confirm. `onImport(rows)`
 * creates the records and resolves when done.
 */
export default function MemberImportDialog({ open, onClose, existingNames, forcedBranch, onImport }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [result, setResult] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setFileName(''); setResult(null); setError(''); setParsing(false); setImporting(false); };
  const close = () => { if (importing) return; reset(); onClose(); };

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFileName(file.name);
    setError('');
    setParsing(true);
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const headingRow = findHeadingRow(XLSX.utils.sheet_to_json(sheet, { header: 1, range: 0, blankrows: true }));
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '', range: headingRow });
      setResult(mapImportRows(rows, { existingNames, forcedBranch }));
    } catch (err) {
      console.error('Member import parse error:', err);
      setError('That file could not be read. Use an Excel or CSV file with a "Name" column.');
      setResult(null);
    } finally {
      setParsing(false);
    }
  };

  const handleImport = async () => {
    if (!result?.ready.length) return;
    setImporting(true);
    try {
      await onImport(result.ready);
      reset();
      onClose();
    } catch {
      setImporting(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={close}
      title="Import members"
      description="Upload a spreadsheet with a Name column. Phone, branch, department and other details are picked up when present."
      actions={(
        <>
          <Button variant="outlined" onClick={close} disabled={importing}>Cancel</Button>
          <Button variant="contained" onClick={handleImport} disabled={!result?.ready.length || importing}>
            {importing ? <CircularProgress size={18} color="inherit" aria-label="Importing" /> : `Import ${result?.ready.length || ''} ${result?.ready.length === 1 ? 'member' : 'members'}`.replace('  ', ' ')}
          </Button>
        </>
      )}
    >
      <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleFile} />
      <Button
        fullWidth
        variant="outlined"
        onClick={() => inputRef.current?.click()}
        startIcon={parsing ? <CircularProgress size={16} /> : fileName ? <FileSpreadsheet size={18} strokeWidth={1.75} /> : <Upload size={18} strokeWidth={1.75} />}
        sx={{ minHeight: 72, borderStyle: 'dashed', justifyContent: 'center' }}
        disabled={importing}
      >
        {fileName || 'Choose a spreadsheet'}
      </Button>
      {error && <p className="mp-muted" role="alert" style={{ color: 'var(--color-error-text)', marginTop: 12 }}>{error}</p>}
      {result && (
        <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
          <div className="mp-chip-row">
            <StatusChip tone="success" label={`${result.ready.length} ready`} />
            {result.duplicates.length > 0 && <StatusChip tone="warning" label={`${result.duplicates.length} already in directory, skipped`} />}
            {result.invalid > 0 && <StatusChip tone="danger" label={`${result.invalid} without a name, skipped`} />}
          </div>
          {result.ready.length > 0 && (
            <ul className="mp-list">
              {result.ready.slice(0, 6).map((row, index) => (
                <li key={`${row.name}-${index}`}>
                  <span className="mp-list-main"><strong>{row.name}</strong><span>{[row.phone, row.branch, row.department].filter(Boolean).join(' · ')}</span></span>
                </li>
              ))}
              {result.ready.length > 6 && <li><span className="mp-muted">and {result.ready.length - 6} more</span></li>}
            </ul>
          )}
        </div>
      )}
    </ResponsiveDialog>
  );
}
