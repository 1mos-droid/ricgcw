import React, { useState } from 'react';
import { Button, CircularProgress, TextField } from '@mui/material';
import { Send } from 'lucide-react';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { useAuth } from '../../../context/AuthContext';
import { Fact } from './ProfileOverview';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Salvation story, custom fields and a direct email composer. */
export default function ProfileNotes({ member, composerRef }) {
  const { showNotification } = useWorkspace();
  const { user } = useAuth();
  const [messageBody, setMessageBody] = useState('');
  const [sending, setSending] = useState(false);
  const emailTo = String(member.email || '').trim();
  const customFields = member.customFields && Object.entries(member.customFields);

  const handleSend = async () => {
    if (!emailTo) {
      showNotification('This member does not have a valid email address.', 'warning');
      return;
    }
    if (!EMAIL_PATTERN.test(emailTo)) {
      showNotification("The member's email address is invalid.", 'warning');
      return;
    }
    if (!messageBody.trim()) {
      showNotification('Please enter a message.', 'warning');
      return;
    }

    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
    if (!serviceId || serviceId === 'your_service_id' || !templateId || !publicKey) {
      showNotification('EmailJS is not properly configured.', 'error');
      return;
    }

    setSending(true);
    const senderName = user?.name || user?.email || 'Unknown Sender';
    const senderBranch = user?.branch === 'all' ? 'Main Sanctuary' : (user?.branch || 'Unknown Branch');
    try {
      // Loaded on first send so the directory does not carry the mail SDK.
      const { default: emailjs } = await import('@emailjs/browser');
      await emailjs.send(serviceId, templateId, {
        to_email: emailTo,
        to_name: member.name,
        from_name: senderName,
        branch: senderBranch,
        message: messageBody,
        subject: `Official Communication from ${senderBranch}`,
      }, publicKey);
      showNotification(`Message sent to ${member.name}!`, 'success');
      setMessageBody('');
    } catch (error) {
      console.error('EmailJS Error:', error);
      showNotification("Failed to send message. Please check the recipient's email address and try again.", 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mp-stack">
      <section>
        <h3 className="mp-group-title">Salvation story</h3>
        <div className="mp-note" data-empty={!member.salvationStory}>
          {member.salvationStory || 'No salvation story recorded.'}
        </div>
      </section>

      {customFields?.length > 0 && (
        <section>
          <h3 className="mp-group-title">Custom fields</h3>
          <dl className="mp-facts">
            {customFields.map(([key, value]) => <Fact key={key} label={key}>{String(value ?? '')}</Fact>)}
          </dl>
        </section>
      )}

      <section aria-labelledby="mp-compose-title">
        <h3 className="mp-group-title" id="mp-compose-title">Send an email</h3>
        <p className="mp-muted" style={{ marginBottom: 12 }}>
          {emailTo ? <>Goes to <strong>{emailTo}</strong>. Your name and branch are added to the subject.</> : 'This member has no email address on file.'}
        </p>
        <TextField
          inputRef={composerRef}
          fullWidth
          multiline
          minRows={5}
          placeholder="Write your message"
          value={messageBody}
          onChange={(event) => setMessageBody(event.target.value)}
          disabled={!emailTo}
          slotProps={{ htmlInput: { 'aria-label': 'Message' } }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <Button
            variant="contained"
            startIcon={sending ? <CircularProgress size={14} color="inherit" /> : <Send size={16} strokeWidth={1.75} />}
            onClick={handleSend}
            disabled={!emailTo || sending || !messageBody.trim()}
          >
            {sending ? 'Sending…' : 'Send message'}
          </Button>
        </div>
      </section>
    </div>
  );
}
