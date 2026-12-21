import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { format } from 'date-fns';
import { Button, CircularProgress, Tab, Tabs, useMediaQuery, useTheme } from '@mui/material';
import { CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { publishCheckInDirectory } from '../utils/checkInDirectory';
import { getMembers } from '../services/memberService';
import {
  buildAttendanceRecordId,
  getAttendanceRecords,
  recordAttendance,
  updateAttendanceRecord,
  deleteAttendanceRecord,
} from '../services/attendanceService';
import { safeParseDate } from '../utils/dateUtils';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import StatusChip from '../components/page/StatusChip';
import ServiceBar from '../components/attendance/ServiceBar';
import LiveCounter from '../components/attendance/LiveCounter';
import MemberCheckInList from '../components/attendance/MemberCheckInList';
import QrScannerPanel from '../components/attendance/QrScannerPanel';
import ServiceHistory from '../components/attendance/ServiceHistory';
import AttendanceRecordDialog, { PrintableReport } from '../components/attendance/AttendanceRecordDialog';
import { QrTiles, ServiceQrDialog, WelcomeQrDialog } from '../components/attendance/QrDialogs';
import VisitorFollowUpInbox from '../components/visitors/VisitorFollowUpInbox';
import '../components/attendance/attendance.css';

const TABS = ['checkin', 'history', 'followups'];
const TAB_DESCRIPTIONS = {
  checkin: 'Mark who is in the room for a service.',
  history: 'Past services and who attended.',
};

const safeFormat = (dateVal, formatStr) => {
  try {
    return format(safeParseDate(dateVal), formatStr);
  } catch {
    return 'Invalid Date';
  }
};

const sameBranch = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
const attendeeIds = (record) => (record?.attendees || []).filter((a) => a && a.id).map((a) => a.id);

const Attendance = () => {
  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));
  const { filterData, isBranchRestricted, userBranch, showNotification, showConfirmation } = useWorkspace();
  const { user } = useAuth();
  const today = format(new Date(), 'yyyy-MM-dd');

  // --- STATE ---
  const [members, setMembers] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedAttendees, setSelectedAttendees] = useState(new Set());
  const [selectedBranch, setSelectedBranch] = useState(isBranchRestricted ? userBranch : '');
  const [tab, setTab] = useState('checkin');

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedAttendees, setEditedAttendees] = useState(new Set());
  const [scannerMode, setScannerMode] = useState(false);
  const [serviceQrOpen, setServiceQrOpen] = useState(false);
  const [welcomeQrOpen, setWelcomeQrOpen] = useState(false);
  const loadedOnce = useRef(false);

  useEffect(() => {
    document.title = 'Attendance | RICGCW';
  }, []);

  const serviceBranch = isBranchRestricted ? userBranch : selectedBranch;
  const currentRecordId = buildAttendanceRecordId(selectedDate, serviceBranch);

  const filteredMembers = useMemo(() => filterData(members), [members, filterData]);
  const roster = useMemo(() => filteredMembers
    .filter((m) => m && m.id && (!selectedBranch || sameBranch(m.branch, selectedBranch)))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))), [filteredMembers, selectedBranch]);

  const filteredRecords = useMemo(() => {
    const records = filterData(attendanceRecords);
    return selectedBranch ? records.filter((r) => sameBranch(r.branch, selectedBranch)) : records;
  }, [attendanceRecords, filterData, selectedBranch]);

  const currentRecord = useMemo(
    () => attendanceRecords.find((r) => r.id === currentRecordId) || null,
    [attendanceRecords, currentRecordId],
  );

  // Start each service from what is already saved (including self check-ins),
  // so saving never drops people who checked themselves in.
  const savedIds = useMemo(() => attendeeIds(currentRecord), [currentRecord]);
  const syncKey = loading ? null : `${currentRecordId}|${savedIds.join(',')}`;
  const [syncedKey, setSyncedKey] = useState(null);
  if (syncKey !== null && syncKey !== syncedKey) {
    setSyncedKey(syncKey);
    setSelectedAttendees(new Set(savedIds));
  }
  const dirty = selectedAttendees.size !== savedIds.length || savedIds.some((id) => !selectedAttendees.has(id));
  const presentCount = useMemo(() => {
    const ids = new Set(roster.map((m) => m.id));
    let n = 0;
    selectedAttendees.forEach((id) => { if (ids.has(id)) n += 1; });
    return n;
  }, [roster, selectedAttendees]);

  const recordRoster = useCallback((record) => {
    const recordBranch = record?.branch || '';
    return filteredMembers.filter((m) => m && m.id && (!recordBranch || sameBranch(m.branch, recordBranch)));
  }, [filteredMembers]);

  const selectedAbsent = useMemo(() => {
    if (!selectedRecord) return [];
    const presentIds = new Set(attendeeIds(selectedRecord));
    return recordRoster(selectedRecord).filter((m) => !presentIds.has(m.id));
  }, [selectedRecord, recordRoster]);

  const fetchData = useCallback(async () => {
    try {
      if (!loadedOnce.current) setLoading(true);

      const [membersRes, attendanceRes] = await Promise.all([
        getMembers(),
        getAttendanceRecords(),
      ]);

      if (!membersRes.success) {
        showNotification(membersRes.error || 'Failed to load members.', 'error');
      }
      if (!attendanceRes.success) {
        showNotification(attendanceRes.error || 'Failed to load attendance.', 'error');
      }

      const membersData = membersRes.data || [];
      const attendanceData = attendanceRes.data || [];

      setMembers(membersData);

      // Keep the public check-in roster (names only) in step with the registry
      if (membersRes.success && membersData.length > 0) {
        publishCheckInDirectory(membersData);
      }

      setAttendanceRecords([...attendanceData].sort((a, b) => safeParseDate(b.date) - safeParseDate(a.date)));
    } catch (err) {
      console.error('Attendance Sync Error:', err);
      showNotification('Failed to load data.', 'error');
    } finally {
      loadedOnce.current = true;
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDecode = useCallback((decodedText) => {
    const code = String(decodedText).trim().toLowerCase();
    const member = members.find((m) =>
      String(m.memberId || '').trim().toLowerCase() === code
      || String(m.id || '').trim().toLowerCase() === code);
    if (!member) {
      showNotification('Unknown member code', 'warning');
      return;
    }
    if (selectedAttendees.has(member.id)) return;
    setSelectedAttendees((prev) => new Set(prev).add(member.id));
    showNotification(`Checked in: ${member.name}`, 'success');
    if (navigator.vibrate) navigator.vibrate(200);
  }, [members, selectedAttendees, showNotification]);

  const handleToggle = useCallback((id) => {
    setSelectedAttendees((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectMany = useCallback((ids) => {
    setSelectedAttendees((prev) => new Set([...prev, ...ids]));
  }, []);

  const handleToggleEdited = (id) => {
    const next = new Set(editedAttendees);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setEditedAttendees(next);
  };

  // Keeps page state in step after a visitor stepper saves.
  const patchVisitors = useCallback((recordId, visitors) => {
    setAttendanceRecords((prev) => {
      if (prev.some((r) => r.id === recordId)) {
        return prev.map((r) => (r.id === recordId ? { ...r, visitors } : r));
      }
      const [day, ...rest] = recordId.split('_');
      const [year, month, d] = day.split('-').map(Number);
      const stub = {
        id: recordId,
        date: new Date(Date.UTC(year, month - 1, d, 12, 0, 0)).toISOString(),
        branch: rest.join('_'),
        attendees: [],
        visitors,
      };
      return [stub, ...prev].sort((a, b) => safeParseDate(b.date) - safeParseDate(a.date));
    });
    setSelectedRecord((prev) => (prev && prev.id === recordId ? { ...prev, visitors } : prev));
  }, []);

  const notifyError = useCallback((msg) => showNotification(msg, 'error'), [showNotification]);

  const handleSave = async () => {
    if (selectedAttendees.size === 0) {
      showNotification('Please select at least one member.', 'warning');
      return;
    }

    setSubmitting(true);
    const attendeesList = members.filter((m) => m && m.id && selectedAttendees.has(m.id));

    try {
      // Noon UTC keeps the stored date on the same calendar day everywhere
      const [year, month, day] = selectedDate.split('-').map(Number);
      const recordDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));

      const recordData = {
        date: recordDate.toISOString(),
        attendees: attendeesList,
        branch: serviceBranch,
        createdAt: new Date().toISOString(),
      };

      const res = await recordAttendance({ id: currentRecordId, ...recordData });

      if (!res.success) {
        showNotification(res.error || 'Failed to save attendance.', 'error');
        return;
      }

      await fetchData();
      showNotification('Attendance saved successfully!', 'success');
    } catch (err) {
      console.error('Save Attendance Error:', err);
      showNotification('Failed to save attendance.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openRecord = useCallback((record) => {
    setSelectedRecord(record);
    setIsEditing(false);
    setEditedAttendees(new Set(attendeeIds(record)));
  }, []);

  const closeRecord = () => {
    setSelectedRecord(null);
    setIsEditing(false);
  };

  const handleUpdate = async () => {
    if (!selectedRecord || !selectedRecord.id) return;

    setSubmitting(true);
    const attendeesList = members.filter((m) => m && m.id && editedAttendees.has(m.id));

    try {
      const updatedRecord = { ...selectedRecord, attendees: attendeesList };
      const { id, ...dataToSave } = updatedRecord;
      const res = await updateAttendanceRecord(id, dataToSave);

      if (!res.success) {
        showNotification(res.error || 'Failed to update attendance.', 'error');
        return;
      }

      await fetchData();
      showNotification('Attendance updated successfully!', 'success');
      setIsEditing(false);
      setSelectedRecord(updatedRecord);
    } catch (err) {
      console.error('Update Attendance Error:', err);
      showNotification('Failed to update attendance.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = () => {
    if (!selectedRecord || !selectedRecord.id) return;

    showConfirmation({
      title: 'Delete Attendance',
      message: `Are you sure you want to delete the attendance record for ${safeFormat(selectedRecord.date, 'MMMM dd, yyyy')}? This action cannot be undone.`,
      onConfirm: async () => {
        setSubmitting(true);
        try {
          const res = await deleteAttendanceRecord(selectedRecord.id);
          if (!res.success) {
            showNotification(res.error || 'Failed to delete attendance record.', 'error');
            return;
          }
          setSelectedRecord(null);
          await fetchData();
          showNotification('Attendance record deleted successfully!', 'success');
        } catch (err) {
          console.error('Delete Attendance Error:', err);
          showNotification('Failed to delete attendance record.', 'error');
        } finally {
          setSubmitting(false);
        }
      },
    });
  };

  const handleTabChange = (e, index) => {
    setTab(TABS[index]);
    if (TABS[index] !== 'checkin') setScannerMode(false);
  };

  const statusChip = loading ? null : dirty
    ? <StatusChip tone="warning" label="Unsaved changes" />
    : currentRecord ? <StatusChip tone="success" label="Saved" /> : <StatusChip tone="neutral" label="Not started" />;

  return (
    <div>
      <PageHeader
        className="no-print"
        title="Attendance"
        description={TAB_DESCRIPTIONS[tab]}
        meta={tab === 'checkin' ? statusChip : null}
        tabs={(
          <Tabs value={TABS.indexOf(tab)} onChange={handleTabChange} variant="scrollable" allowScrollButtonsMobile aria-label="Attendance sections">
            <Tab label="Check-in" />
            <Tab label="History" />
            <Tab label="Visitor follow-ups" />
          </Tabs>
        )}
      />

      {tab === 'checkin' && (
        <>
          <ServiceBar
            date={selectedDate}
            onDateChange={setSelectedDate}
            today={today}
            branch={isBranchRestricted ? userBranch : selectedBranch}
            onBranchChange={setSelectedBranch}
            branchLocked={isBranchRestricted}
            scanning={scannerMode}
            onToggleScan={() => setScannerMode((on) => !on)}
            onShowCheckInQr={() => setServiceQrOpen(true)}
            onShowWelcomeQr={() => setWelcomeQrOpen(true)}
          />

          <div className="att-layout no-print">
            <div className="att-rail">
              <LiveCounter
                present={presentCount}
                roster={roster.length}
                dirty={dirty}
                saved={Boolean(currentRecord)}
                recordId={currentRecordId}
                visitors={currentRecord?.visitors}
                onVisitorsChange={(visitors) => patchVisitors(currentRecordId, visitors)}
                onError={notifyError}
                onSave={handleSave}
                submitting={submitting}
                showSave={!isPhone}
              />
              <QrTiles
                date={selectedDate}
                branch={serviceBranch}
                onOpenCheckIn={() => setServiceQrOpen(true)}
                onOpenWelcome={() => setWelcomeQrOpen(true)}
              />
            </div>

            <MemberCheckInList
              members={roster}
              selected={selectedAttendees}
              onToggle={handleToggle}
              onSelectMany={handleSelectMany}
              onClear={() => setSelectedAttendees(new Set())}
              loading={loading}
              branch={selectedBranch}
              scanner={scannerMode ? <QrScannerPanel onDecode={handleDecode} /> : null}
            />
          </div>

          {isPhone && (
            <div className="att-savebar no-print">
              <div className="att-savebar-text">
                <b>{presentCount} present</b>
                {dirty ? 'Not saved yet' : currentRecord ? 'Everything is saved' : 'Tap names to mark them'}
              </div>
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={submitting || selectedAttendees.size === 0}
                startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckCircle2 size={18} strokeWidth={1.75} />}
                sx={{ minHeight: 44 }}
              >
                Save attendance
              </Button>
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
        <div className="no-print">
          <ServiceHistory records={filteredRecords} loading={loading} onOpen={openRecord} />
        </div>
      )}

      {tab === 'followups' && (
        <Section className="no-print">
          <VisitorFollowUpInbox staffEmail={user?.email} onNotify={showNotification} />
        </Section>
      )}

      <AttendanceRecordDialog
        record={selectedRecord}
        absent={selectedAbsent}
        roster={selectedRecord ? recordRoster(selectedRecord) : []}
        isEditing={isEditing}
        editedAttendees={editedAttendees}
        onToggleEdited={handleToggleEdited}
        onStartEdit={() => setIsEditing(true)}
        onCancelEdit={() => setIsEditing(false)}
        onSave={handleUpdate}
        onDelete={handleDelete}
        onPrint={() => window.print()}
        onClose={closeRecord}
        onVisitorsChange={(visitors) => selectedRecord && patchVisitors(selectedRecord.id, visitors)}
        onError={notifyError}
        submitting={submitting}
      />

      {selectedRecord && <PrintableReport record={selectedRecord} absent={selectedAbsent} />}

      <ServiceQrDialog open={serviceQrOpen} onClose={() => setServiceQrOpen(false)} date={selectedDate} branch={serviceBranch} />
      <WelcomeQrDialog open={welcomeQrOpen} onClose={() => setWelcomeQrOpen(false)} />
    </div>
  );
};

export default Attendance;
