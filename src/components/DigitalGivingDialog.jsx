import React, { useState } from 'react';
import { Button, CircularProgress, InputAdornment, TextField } from '@mui/material';
import { CreditCard, Lock, Smartphone, Wallet } from 'lucide-react';
import { usePaystackPayment } from 'react-paystack';
import { recordTransaction } from '../services/financialService';
import { useWorkspace } from '../context/WorkspaceContext';
import ResponsiveDialog from './page/ResponsiveDialog';
import FormSection from './page/FormSection';
import './finance/finance.css';

const PRESETS = [20, 50, 100, 200, 500, 1000];

const FUNDS = [
  { value: 'tithe', label: 'Tithe' },
  { value: 'offering', label: 'Offering' },
  { value: 'welfare', label: 'Welfare' },
  { value: 'pledge', label: 'Pledge' },
  { value: 'other', label: 'Other' },
];

// `channels` narrows the Paystack checkout; "any" leaves it to Paystack (the original behaviour).
const METHODS = [
  { value: 'any', label: 'Any method', icon: Wallet, channels: null },
  { value: 'mobile_money', label: 'Mobile money', icon: Smartphone, channels: ['mobile_money'] },
  { value: 'card', label: 'Card', icon: CreditCard, channels: ['card'] },
];

const DigitalGivingDialog = ({ open, onClose, user, memberProfile }) => {
  const { showNotification } = useWorkspace();
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('tithe');
  const [method, setMethod] = useState('any');
  const [loading, setLoading] = useState(false);

  const channels = METHODS.find((m) => m.value === method)?.channels;

  const config = {
    reference: (new Date()).getTime().toString(),
    email: user?.email,
    amount: Number(amount) * 100, // Paystack works in pesewas/kobo
    publicKey: import.meta.env.VITE_PAYSTACK_PUBLIC_KEY,
    currency: 'GHS',
    ...(channels ? { channels } : {}),
    metadata: {
      memberName: memberProfile?.name || user?.name,
      memberId: memberProfile?.id,
      givingType: type,
    },
  };

  const initializePayment = usePaystackPayment(config);

  const onSuccess = async (reference) => {
    setLoading(true);
    try {
      const payload = {
        amount: Number(amount),
        description: `${type.toUpperCase()} - Digital Giving`,
        type: 'contribution',
        category: memberProfile?.branch || user?.branch || 'Main',
        date: new Date().toISOString(),
        memberId: memberProfile?.id || null,
        giverEmail: user?.email || null,
        memberName: memberProfile?.name || user?.name,
        paymentReference: reference.reference,
        givingType: type,
        isDigital: true,
      };

      const result = await recordTransaction(payload);
      if (result.success) {
        showNotification(`Thank you! Your ${type} has been recorded.`, 'success');
        setAmount('');
        onClose();
      } else {
        throw new Error(result.error);
      }
    } catch (err) {
      console.error('Financial service save failed after payment:', err);
      showNotification('Payment successful, but failed to record in database. Please contact support.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const onCanceled = () => {
    showNotification('Payment canceled.', 'info');
  };

  const handlePay = () => {
    if (!amount || Number(amount) <= 0) {
      showNotification('Please enter a valid amount.', 'warning');
      return;
    }
    if (!config.publicKey || config.publicKey.includes('your_public_key')) {
      showNotification('Paystack is not properly configured.', 'error');
      return;
    }
    initializePayment(onSuccess, onCanceled);
  };

  const amountNumber = Number(amount) || 0;

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      disableClose={loading}
      title="Give online"
      description="Support the ministry with mobile money or a card."
      maxWidth="xs"
      actions={(
        <>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handlePay}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Lock size={16} strokeWidth={1.75} />}
          >
            {loading ? 'Processing…' : amountNumber > 0 ? `Give GHC ${amountNumber.toLocaleString()}` : 'Give now'}
          </Button>
        </>
      )}
    >
      <FormSection title="Amount" columns={1}>
        <div className="give-presets" role="group" aria-label="Quick amounts">
          {PRESETS.map((value) => (
            <button
              key={value}
              type="button"
              className="give-option mono"
              aria-pressed={amountNumber === value}
              onClick={() => setAmount(String(value))}
            >
              {value.toLocaleString()}
            </button>
          ))}
        </div>
        <TextField
          fullWidth
          label="Or enter an amount"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { inputMode: 'decimal', min: 0 },
            input: {
              startAdornment: <InputAdornment position="start">GHC</InputAdornment>,
              sx: { fontFamily: 'var(--font-figures)', fontWeight: 600 },
            },
          }}
        />
      </FormSection>

      <FormSection title="Fund" columns={1}>
        <div className="give-funds" role="group" aria-label="Giving category">
          {FUNDS.map((fund) => (
            <button key={fund.value} type="button" className="give-option" aria-pressed={type === fund.value} onClick={() => setType(fund.value)}>
              {fund.label}
            </button>
          ))}
        </div>
      </FormSection>

      <FormSection title="Pay with" columns={1}>
        <div className="give-methods" role="group" aria-label="Payment method">
          {METHODS.map((m) => {
            const Icon = m.icon;
            return (
              <button key={m.value} type="button" className="give-option" aria-pressed={method === m.value} onClick={() => setMethod(m.value)}>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                {m.label}
              </button>
            );
          })}
        </div>
        <div className="give-secure">
          <Lock size={14} strokeWidth={1.75} aria-hidden="true" />
          Processed securely by Paystack. MTN MoMo, Telecel Cash, AT Money and cards.
        </div>
      </FormSection>
    </ResponsiveDialog>
  );
};

export default DigitalGivingDialog;
