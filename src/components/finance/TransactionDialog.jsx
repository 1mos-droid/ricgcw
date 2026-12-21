import React, { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, IconButton, InputAdornment, MenuItem, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { ArrowDownLeft, ArrowUpRight, FileCheck, Link as LinkIcon, Paperclip, X } from 'lucide-react';
import ResponsiveDialog from '../page/ResponsiveDialog';
import FormSection from '../page/FormSection';
import { BRANCHES } from './financeUtils';
import { getISOStringDate } from '../../utils/dateUtils';

const ICON = { size: 18, strokeWidth: 1.75 };

const initialState = (transaction, defaultBranch) => ({
  amount: transaction ? String(transaction.amount ?? '') : '',
  description: transaction?.description || '',
  type: transaction?.type || 'contribution',
  category: transaction?.category || defaultBranch,
  date: getISOStringDate(transaction ? transaction.date : new Date()),
  receiptUrl: transaction?.receiptUrl || '',
});

/**
 * Record / edit a ledger transaction. Holds the draft; the page's
 * `onSubmit(values)` validates, uploads the receipt and writes, resolving
 * `true` on success.
 */
const TransactionDialog = ({ open, onClose, transaction, onSubmit, isBranchRestricted, userBranch }) => {
  const defaultBranch = isBranchRestricted ? userBranch : 'Mallam';
  const [values, setValues] = useState(() => initialState(transaction, defaultBranch));
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(initialState(transaction, defaultBranch));
      setReceiptFile(null);
    }
  }, [open, transaction, defaultBranch]);

  const set = (key) => (e) => setValues((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    setSubmitting(true);
    try {
      await onSubmit({ ...values, receiptFile });
    } finally {
      setSubmitting(false);
    }
  };

  const isIncome = values.type === 'contribution';

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      disableClose={submitting}
      title={transaction ? 'Edit transaction' : 'Record a transaction'}
      description={transaction ? 'Changes are saved to the ledger straight away.' : 'Log money received or spent, with a receipt if you have one.'}
      maxWidth="sm"
      fullScreenOnMobile
      actions={(
        <>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={submitting}>
            {submitting ? <CircularProgress size={18} color="inherit" /> : (transaction ? 'Update record' : 'Save transaction')}
          </Button>
        </>
      )}
    >
      <form onSubmit={handleSubmit} noValidate>
        <FormSection title="Amount">
          <ToggleButtonGroup
            className="pg-span-full"
            exclusive
            fullWidth
            value={values.type}
            onChange={(_, next) => next && setValues((prev) => ({ ...prev, type: next }))}
            aria-label="Transaction type"
          >
            <ToggleButton value="contribution" sx={{ gap: 1, '&.Mui-selected': { color: 'var(--color-success-text)', bgcolor: 'var(--color-success-soft)' } }}>
              <ArrowDownLeft {...ICON} /> Income
            </ToggleButton>
            <ToggleButton value="expense" sx={{ gap: 1, '&.Mui-selected': { color: 'var(--color-error-text)', bgcolor: 'var(--color-error-soft)' } }}>
              <ArrowUpRight {...ICON} /> Expense
            </ToggleButton>
          </ToggleButtonGroup>
          <TextField
            className="pg-span-full"
            autoFocus
            fullWidth
            label="Amount"
            type="number"
            value={values.amount}
            onChange={set('amount')}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { inputMode: 'decimal', min: 0, step: '0.01' },
              input: {
                startAdornment: <InputAdornment position="start">GHC</InputAdornment>,
                sx: { fontFamily: 'var(--font-figures)', fontSize: 22, fontWeight: 600, color: isIncome ? 'var(--color-success-text)' : 'var(--color-error-text)' },
              },
            }}
          />
        </FormSection>

        <FormSection title="Details">
          <TextField
            className="pg-span-full"
            fullWidth
            label="Description"
            value={values.description}
            onChange={set('description')}
            placeholder={isIncome ? 'e.g. Sunday offering, first service' : 'e.g. Generator fuel'}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField fullWidth label="Date" type="date" value={values.date} onChange={set('date')} slotProps={{ inputLabel: { shrink: true } }} />
          <TextField
            fullWidth
            select
            label="Branch"
            value={values.category}
            onChange={set('category')}
            disabled={isBranchRestricted}
            slotProps={{ inputLabel: { shrink: true } }}
          >
            {BRANCHES.map((b) => <MenuItem key={b} value={b}>{b}</MenuItem>)}
            {values.category && !BRANCHES.includes(values.category) && <MenuItem value={values.category}>{values.category}</MenuItem>}
          </TextField>
        </FormSection>

        <FormSection title="Receipt" description="PDF or image. Optional, but it helps the audit." columns={1}>
          <Box>
            <input
              accept="image/*,application/pdf"
              style={{ display: 'none' }}
              id="receipt-upload"
              type="file"
              onChange={(e) => setReceiptFile(e.target.files[0])}
            />
            <Box
              component="label"
              htmlFor="receipt-upload"
              sx={{
                display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 56, px: 1.5,
                borderRadius: 'var(--radius-md)', border: '1px dashed',
                borderColor: receiptFile || values.receiptUrl ? 'var(--color-success)' : 'var(--border-strong)',
                bgcolor: receiptFile || values.receiptUrl ? 'var(--color-success-soft)' : 'var(--bg-subtle)',
                cursor: 'pointer',
                '&:hover': { borderColor: 'primary.main' },
              }}
            >
              {receiptFile ? <FileCheck {...ICON} color="var(--color-success)" /> : values.receiptUrl ? <LinkIcon {...ICON} color="var(--color-success)" /> : <Paperclip {...ICON} />}
              <Typography variant="body2" fontWeight={500} sx={{ flex: 1, minWidth: 0 }} noWrap>
                {receiptFile ? receiptFile.name : values.receiptUrl ? 'Receipt attached' : 'Attach a receipt'}
              </Typography>
              {(receiptFile || values.receiptUrl) && (
                <IconButton
                  size="small"
                  aria-label="Remove receipt"
                  onClick={(e) => {
                    e.preventDefault();
                    if (receiptFile) setReceiptFile(null);
                    else setValues((prev) => ({ ...prev, receiptUrl: '' }));
                  }}
                >
                  <X size={16} strokeWidth={1.75} />
                </IconButton>
              )}
            </Box>
          </Box>
        </FormSection>
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </ResponsiveDialog>
  );
};

export default TransactionDialog;
