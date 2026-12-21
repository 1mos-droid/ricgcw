import React, { useState } from 'react';
import { Button, CircularProgress, TextField } from '@mui/material';
import { Send, Lock } from 'lucide-react';
import emailjs from '@emailjs/browser';
import Section from '../page/Section';
import { sendSMS } from '../../utils/communicationApi';
import { useWorkspace } from '../../context/WorkspaceContext';
import './dashboard.css';

/**
 * Confidential prayer request form. Emails the pastoral team through EmailJS
 * and, when an admin phone is configured, sends them an SMS heads-up.
 */
export default function PrayerRequestCard({ user, id }) {
  const { showNotification } = useWorkspace();
  const [prayerRequest, setPrayerRequest] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (!prayerRequest.trim()) {
      showNotification('Please enter your prayer request.', 'warning');
      return;
    }
    setSending(true);

    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    if (!serviceId || !templateId || !publicKey) {
      showNotification('Email service not configured. Please contact IT.', 'error');
      setSending(false);
      return;
    }

    const templateParams = {
      to_email: 'prayer@ricgcw.org',
      to_name: 'Pastoral Team',
      from_name: user?.name || user?.email,
      branch: user?.branch || 'Main',
      message: prayerRequest,
      subject: `🙏 Prayer Request: ${user?.name || user?.email}`,
    };

    try {
      await emailjs.send(serviceId, templateId, templateParams, publicKey);
      const adminPhone = import.meta.env.VITE_ADMIN_PHONE;
      if (adminPhone) {
        await sendSMS(adminPhone, `🙏 New Prayer Request from ${user?.name || user?.email} (${user?.branch || 'Main'}). Check the portal.`);
      }
      showNotification('Your prayer request has been sent to the pastoral team.', 'success');
      setPrayerRequest('');
    } catch (error) {
      console.error('Prayer request error:', error);
      showNotification('Failed to send request. Please try again later.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <Section id={id} title="Prayer request" description="Shared only with the pastoral team." sx={{ height: '100%' }}>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 12 }}>
        <TextField
          label="What can we pray with you about?"
          value={prayerRequest}
          onChange={(e) => setPrayerRequest(e.target.value)}
          multiline
          minRows={4}
          fullWidth
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <span className="db-row-meta"><Lock size={13} strokeWidth={1.75} aria-hidden="true" />Held in confidence</span>
          <Button
            type="submit"
            variant="contained"
            disabled={sending || !prayerRequest.trim()}
            startIcon={sending ? <CircularProgress size={16} color="inherit" /> : <Send size={18} strokeWidth={1.75} />}
          >
            Send request
          </Button>
        </div>
      </form>
    </Section>
  );
}
