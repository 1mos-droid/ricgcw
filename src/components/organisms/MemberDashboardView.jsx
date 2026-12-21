import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Avatar,
  Skeleton,
  CircularProgress,
  ListItem,
  ListItemAvatar,
  ListItemText,
  List,
  Button,
  TextField,
} from '@mui/material';
import { Plus, HeartHandshake, Send, History, Clock, CalendarDays, Link2 } from 'lucide-react';
import { format } from 'date-fns';
import { db } from '../../firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { safeParseDate } from '../../utils/dateUtils';
import emailjs from '@emailjs/browser';
import { sendSMS } from '../../utils/communicationApi';
import DigitalGivingDialog from '../DigitalGivingDialog';
import { useWorkspace } from '../../context/WorkspaceContext';
import PageHeader from '../page/PageHeader';
import Section from '../page/Section';
import StatCard from '../page/StatCard';
import EmptyState from '../page/EmptyState';

export default function MemberDashboardView({ user, transactions, events }) {
  const navigate = useNavigate();
  const { showNotification } = useWorkspace();
  const [prayerRequest, setPrayerRequest] = useState('');
  const [sending, setSending] = useState(false);
  const [memberProfile, setMemberProfile] = useState(null);
  const [fetchingProfile, setFetchingProfile] = useState(true);
  const [givingOpen, setGivingOpen] = useState(false);

  useEffect(() => {
    const fetchMemberProfile = async () => {
      try {
        // Members can only read the registry record that carries their own email
        const membersSnap = await getDocs(query(collection(db, "members"), where("email", "==", user.email)));
        const matched = membersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))[0];
        setMemberProfile(matched || null);
      } catch (err) {
        console.error("Error matching member profile:", err);
      } finally {
        setFetchingProfile(false);
      }
    };
    if (user?.email) fetchMemberProfile();
  }, [user]);

  const personalTransactions = useMemo(() => {
    // `transactions` already holds only the gifts recorded under this login
    return transactions.filter(t => !memberProfile || !t.memberId || String(t.memberId) === String(memberProfile.id));
  }, [memberProfile, transactions]);

  const totalPersonalGiving = useMemo(() => {
    return personalTransactions
      .filter(t => t.type === 'contribution')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  }, [personalTransactions]);

  const handlePrayerRequest = async () => {
    if (!prayerRequest.trim()) {
        showNotification("Please enter your prayer request.", "warning");
        return;
    }
    setSending(true);
    
    const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      showNotification("Email service not configured. Please contact IT.", "error");
      setSending(false);
      return;
    }

    const templateParams = {
      to_email: 'prayer@ricgcw.org', 
      to_name: 'Pastoral Team',
      from_name: user?.name || user?.email,
      branch: user?.branch || 'Main',
      message: prayerRequest,
      subject: `🙏 Prayer Request: ${user?.name || user?.email}`
    };

    try {
      await emailjs.send(serviceId, templateId, templateParams, publicKey);
      
      const adminPhone = import.meta.env.VITE_ADMIN_PHONE;
      if (adminPhone) {
        await sendSMS(adminPhone, `🙏 New Prayer Request from ${user?.name || user?.email} (${user?.branch || 'Main'}). Check the portal.`);
      }

      showNotification("Your prayer request has been sent to the pastoral team.", "success");
      setPrayerRequest('');
    } catch (error) {
      console.error("Prayer Request Error:", error);
      showNotification("Failed to send request. Please try again later.", "error");
    } finally {
      setSending(false);
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'friend';
  const recent = personalTransactions.slice(0, 5);

  return (
    <Box className="member-dashboard">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Your giving, prayer requests and what is coming up at church."
        actions={<Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setGivingOpen(true)}>Give online</Button>}
      />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(12, 1fr)' } }}>
        <Box sx={{ gridColumn: { xs: 'span 1', lg: 'span 4' } }}>
          <StatCard label="Total given" value={`GH₵ ${totalPersonalGiving.toLocaleString()}`} icon={HeartHandshake} tone="brand" loading={fetchingProfile} />
        </Box>
        <Box sx={{ gridColumn: { xs: 'span 1', lg: 'span 4' } }}>
          <StatCard label="Gifts recorded" value={personalTransactions.length.toLocaleString()} icon={History} tone="success" loading={fetchingProfile} />
        </Box>
        <Box sx={{ gridColumn: { xs: 'span 2', lg: 'span 4' } }}>
          <StatCard label="Upcoming events" value={events.length.toLocaleString()} icon={CalendarDays} footnote="on the church calendar" onClick={() => navigate('/events')} />
        </Box>

        <Box sx={{ gridColumn: { xs: 'span 2', lg: 'span 7' } }}>
          <Section title="Recent giving" description="Your last five recorded gifts." padding="none" sx={{ height: '100%' }}>
            {fetchingProfile ? (
              <Box sx={{ p: 2.5, display: 'grid', gap: 1.5 }}>
                {[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={40} />)}
              </Box>
            ) : !memberProfile ? (
              <EmptyState
                compact
                icon={Link2}
                title="Account linking required"
                description={`Ask the church office to link ${user?.email || 'your login'} to your giving records.`}
              />
            ) : recent.length === 0 ? (
              <EmptyState compact icon={HeartHandshake} title="No gifts yet" description="Gifts you make will be listed here." />
            ) : (
              <List disablePadding>
                {recent.map((tx, idx) => (
                  <ListItem key={tx.id || idx} divider={idx < recent.length - 1} sx={{ px: 2.5, py: 1.25 }}>
                    <ListItemAvatar sx={{ minWidth: 48 }}>
                      <Avatar sx={{ width: 34, height: 34, borderRadius: '10px', bgcolor: 'var(--color-primary-soft)', color: 'var(--color-primary)' }}>
                        <HeartHandshake size={16} />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={tx.description || 'Contribution'}
                      secondary={format(safeParseDate(tx.date), 'd MMM yyyy')}
                      primaryTypographyProps={{ fontWeight: 500 }}
                    />
                    <Typography className="mono" sx={{ fontWeight: 600 }}>
                      GH₵ {Number(tx.amount).toLocaleString()}
                    </Typography>
                  </ListItem>
                ))}
              </List>
            )}
          </Section>
        </Box>

        <Box sx={{ gridColumn: { xs: 'span 2', lg: 'span 5' } }}>
          <Section title="Upcoming events" padding="none" sx={{ height: '100%' }} actions={<Button size="small" onClick={() => navigate('/events')}>Calendar</Button>}>
            {events.length === 0 ? (
              <EmptyState compact icon={CalendarDays} title="Nothing scheduled" description="New gatherings will appear here." />
            ) : (
              <List disablePadding>
                {events.slice(0, 5).map((event, idx) => (
                  <ListItem key={event.id || idx} divider={idx < Math.min(events.length, 5) - 1} sx={{ px: 2.5, py: 1.25, gap: 1.75 }}>
                    <Box sx={{ width: 44, height: 46, flexShrink: 0, borderRadius: '10px', bgcolor: 'var(--color-primary-soft)', color: 'var(--color-primary-soft-text)', display: 'grid', placeContent: 'center', textAlign: 'center' }}>
                      <Typography sx={{ fontSize: 11, fontWeight: 600, lineHeight: 1 }}>{format(safeParseDate(event.date), 'MMM')}</Typography>
                      <Typography className="mono" sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.15 }}>{format(safeParseDate(event.date), 'dd')}</Typography>
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body1" fontWeight={600} noWrap>{event.name}</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Clock size={12} /> {event.time || 'TBD'}
                      </Typography>
                    </Box>
                  </ListItem>
                ))}
              </List>
            )}
          </Section>
        </Box>

        <Box sx={{ gridColumn: { xs: 'span 2', lg: 'span 12' } }}>
          <Section title="Prayer request" description="Sent privately to the pastoral team.">
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: '1fr auto' }, alignItems: 'end' }}>
              <TextField
                label="How can we pray for you?"
                value={prayerRequest}
                onChange={(e) => setPrayerRequest(e.target.value)}
                multiline
                minRows={3}
              />
              <Button
                variant="contained"
                onClick={handlePrayerRequest}
                disabled={sending || !prayerRequest.trim()}
                startIcon={sending ? <CircularProgress size={16} color="inherit" /> : <Send size={16} />}
              >
                {sending ? 'Sending' : 'Send request'}
              </Button>
            </Box>
          </Section>
        </Box>
      </Box>

      <DigitalGivingDialog
        open={givingOpen}
        onClose={() => setGivingOpen(false)}
        user={user}
        memberProfile={memberProfile}
      />
    </Box>
  );
}
