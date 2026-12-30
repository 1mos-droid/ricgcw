import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, Checkbox, Divider, IconButton, ListItemIcon, Menu, MenuItem, TextField, ToggleButton, ToggleButtonGroup, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import { Download, FileSpreadsheet, FileText, Hash, LayoutGrid, List, MoreHorizontal, QrCode, Upload, UserPlus, Users, UserX } from 'lucide-react';
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useWorkspace } from '../context/WorkspaceContext';
import { safeParseDate } from '../utils/dateUtils';
import { normalizeDirectoryText, sortMembersAlphabetically, nextMemberSequence } from '../utils/memberDirectory';
import { createMember, deleteMember, getMembers, updateMember } from '../services/memberService';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import Toolbar from '../components/page/Toolbar';
import DataList from '../components/page/DataList';
import EmptyState from '../components/page/EmptyState';
import StatusChip from '../components/page/StatusChip';
import UserAvatar from '../components/atoms/UserAvatar';
import AddMemberDialog from '../components/AddMemberDialog';
import MemberDetailsDialog from '../components/MemberDetailsDialog';
import MemberDirectory from '../components/member/MemberDirectory';
import MemberMobileList from '../components/member/MemberMobileList';
import MemberImportDialog from '../components/member/MemberImportDialog';
import JoinQrDialog from '../components/member/JoinQrDialog';
import { exportMembers } from '../components/member/memberExport';
import { BRANCHES, DEPARTMENTS, STATUSES, getStatusMeta, isLegacyVisitor } from '../components/member/memberOptions';
import '../components/member/MemberDirectory.css';

const ICON = { size: 18, strokeWidth: 1.75 };
const VIEW_KEY = 'ricgcw.members.view';
const readView = () => {
  const saved = localStorage.getItem(VIEW_KEY);
  return saved === 'grid' || saved === 'pills' ? 'grid' : 'list';
};

// Member IDs are a branch letter plus a zero-padded sequence number.
const BRANCH_PREFIX = { mallam: 'M', kokrobitey: 'K', langma: 'L', diaspora: 'D' };
const branchPrefix = (branch) => BRANCH_PREFIX[String(branch || '').toLowerCase()] || 'M';
const memberIdFor = (branch, sequence) => `${branchPrefix(branch)}${String(sequence).padStart(3, '0')}`;
const byNewest = (a, b) => safeParseDate(b.createdAt || 0) - safeParseDate(a.createdAt || 0);

const Members = () => {
  const [searchParams] = useSearchParams();
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down('md'));
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));
  const { filterData, showNotification, showConfirmation, userBranch, isBranchRestricted } = useWorkspace();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState(readView);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBranch, setSelectedBranch] = useState(isBranchRestricted ? userBranch : '');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [recordType, setRecordType] = useState('all');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [openAdd, setOpenAdd] = useState(() => searchParams.get('action') === 'new');
  const [openImport, setOpenImport] = useState(false);
  const [openQr, setOpenQr] = useState(false);
  const [exportAnchor, setExportAnchor] = useState(null);
  const [moreAnchor, setMoreAnchor] = useState(null);
  const [rowMenu, setRowMenu] = useState({ anchor: null, member: null });

  useEffect(() => { document.title = 'Members | RICGCW'; }, []);

  const fetchMembers = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const result = await getMembers();
      if (result.success) setMembers((result.data || []).sort(byNewest));
      else showNotification(result.error || 'Failed to sync member database.', 'error');
    } catch (err) {
      console.error('Members Fetch Error:', err);
      showNotification('Failed to sync member database.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const toggleSelectMode = () => {
    if (selectMode) setSelectedMemberIds([]);
    setSelectMode((on) => !on);
  };

  const changeView = (_, value) => {
    if (!value) return;
    setViewMode(value);
    localStorage.setItem(VIEW_KEY, value);
  };

  // --- Derived lists ---
  const authorized = useMemo(() => filterData(members) || [], [members, filterData]);
  const directory = useMemo(() => members.map((m) => ({ id: m.id, name: m.name, memberId: m.memberId })), [members]);
  const existingNames = useMemo(() => new Set(members.map((m) => String(m?.name || '').trim().toLowerCase()).filter(Boolean)), [members]);
  const departments = useMemo(() => {
    const found = new Set(DEPARTMENTS);
    authorized.forEach((m) => m?.department && found.add(m.department));
    return Array.from(found);
  }, [authorized]);
  const legacyCount = useMemo(() => authorized.filter(isLegacyVisitor).length, [authorized]);

  const filteredMembers = useMemo(() => {
    const search = normalizeDirectoryText(searchTerm);
    const branch = normalizeDirectoryText(selectedBranch);
    const department = normalizeDirectoryText(selectedDepartment);
    const status = selectedStatus === 'all' ? '' : selectedStatus;
    return sortMembersAlphabetically(authorized.filter((member) => {
      if (!member) return false;
      if (branch && normalizeDirectoryText(member.branch) !== branch) return false;
      if (department && normalizeDirectoryText(member.department) !== department) return false;
      if (status && normalizeDirectoryText(member.status || 'active') !== status) return false;
      if (recordType === 'legacy' && !isLegacyVisitor(member)) return false;
      if (recordType === 'members' && isLegacyVisitor(member)) return false;
      return !search || [member.name, member.email, member.memberId, member.phone]
        .some((value) => normalizeDirectoryText(value).includes(search));
    }));
  }, [authorized, searchTerm, selectedBranch, selectedDepartment, selectedStatus, recordType]);

  const hasFilters = Boolean(searchTerm.trim() || (!isBranchRestricted && selectedBranch) || selectedDepartment || selectedStatus !== 'all' || recordType !== 'all');
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedBranch(isBranchRestricted ? userBranch : '');
    setSelectedDepartment('');
    setSelectedStatus('all');
    setRecordType('all');
  };

  const visibleIds = useMemo(() => filteredMembers.map((m) => m.id), [filteredMembers]);
  const selectedSet = useMemo(() => new Set(selectedMemberIds), [selectedMemberIds]);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const toggleOne = (id) => setSelectedMemberIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleAllVisible = () => setSelectedMemberIds((prev) => (allVisibleSelected
    ? prev.filter((id) => !visibleIds.includes(id))
    : Array.from(new Set([...prev, ...visibleIds]))));

  // --- Mutations ---
  const handleAddMember = async (newMember) => {
    const newName = String(newMember?.name || '').trim().toLowerCase();
    if (newName && existingNames.has(newName)) {
      showNotification(`"${newMember.name}" already exists.`, 'warning');
      throw new Error('Duplicate member name');
    }
    try {
      setLoading(true);
      const memberId = memberIdFor(newMember.branch, nextMemberSequence(members));
      const result = await createMember({ ...newMember, memberId });
      if (!result.success) throw new Error(result.error);
      await fetchMembers(true);
      setOpenAdd(false);
      showNotification(`Member registered with ID: ${memberId}`, 'success');
      return { id: result.data.id, ...newMember, memberId };
    } catch (err) {
      showNotification(`Failed to register: ${err.message}`, 'error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (rows) => {
    let created = 0;
    const first = nextMemberSequence(members);
    for (const row of rows) {
      const result = await createMember({ ...row, memberId: memberIdFor(row.branch, first + created) });
      if (result.success) created += 1;
    }
    await fetchMembers(true);
    const failed = rows.length - created;
    showNotification(failed ? `Imported ${created} members; ${failed} could not be saved.` : `Imported ${created} members.`, failed ? 'warning' : 'success');
  };

  const handleEdit = async (id, updatedMember) => {
    try {
      const result = await updateMember(id, updatedMember);
      if (!result.success) throw new Error(result.error);
      await fetchMembers(true);
      setSelectedMember((prev) => (prev && prev.id === id ? { ...prev, ...updatedMember } : prev));
      showNotification('Profile updated.', 'success');
    } catch {
      showNotification('Update failed.', 'error');
    }
  };

  const handleDelete = (id) => {
    showConfirmation({
      title: 'Remove member',
      message: 'Permanently remove this member?',
      onConfirm: async () => {
        try {
          const result = await deleteMember(id);
          if (!result.success) throw new Error(result.error);
          await fetchMembers(true);
          setSelectedMember(null);
          setSelectedMemberIds((prev) => prev.filter((mId) => mId !== id));
          showNotification('Member removed.', 'info');
        } catch {
          showNotification('Delete failed.', 'error');
        }
      },
    });
  };

  const handleDeleteSelected = () => {
    if (selectedMemberIds.length === 0) return;
    showConfirmation({
      title: 'Remove selected members',
      message: `Permanently remove these ${selectedMemberIds.length} members?`,
      onConfirm: async () => {
        try {
          setLoading(true);
          await Promise.all(selectedMemberIds.map((id) => deleteMember(id)));
          await fetchMembers(true);
          setSelectedMemberIds([]);
          showNotification('Selected members removed.', 'info');
        } catch {
          showNotification('Delete failed.', 'error');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  // Re-numbers every member ID in creation order (oldest first).
  const syncMemberIds = async () => {
    setMoreAnchor(null);
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, 'members'));
      const all = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      const ordered = [...all].sort((a, b) => safeParseDate(a.createdAt || 0) - safeParseDate(b.createdAt || 0));
      let updated = 0;
      for (let i = 0; i < ordered.length; i += 1) {
        const nextId = memberIdFor(ordered[i].branch, i + 1);
        if (ordered[i].memberId !== nextId) {
          await setDoc(doc(db, 'members', ordered[i].id), { memberId: nextId }, { merge: true });
          updated += 1;
        }
      }
      await fetchMembers(true);
      showNotification(`${updated} member IDs updated.`, 'success');
    } catch (err) {
      console.error('ID Sync Error:', err);
      showNotification('Failed to sync member IDs.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (formatType) => {
    setExportAnchor(null);
    setMoreAnchor(null);
    if (filteredMembers.length === 0) return;
    try {
      await exportMembers(filteredMembers, formatType);
      showNotification(`Member directory exported as ${formatType === 'pdf' ? 'PDF' : 'Excel'}`);
    } catch (err) {
      console.error('Member export error:', err);
      showNotification('Export failed.', 'error');
    }
  };

  const openRowMenu = (event, member) => {
    event.stopPropagation();
    setRowMenu({ anchor: event.currentTarget, member });
  };
  const closeRowMenu = () => setRowMenu({ anchor: null, member: null });

  // --- List columns ---
  const columns = [
    {
      key: 'select',
      label: <Checkbox size="small" checked={allVisibleSelected} indeterminate={!allVisibleSelected && visibleIds.some((id) => selectedSet.has(id))} onChange={toggleAllVisible} slotProps={{ input: { 'aria-label': 'Select all shown members' } }} />,
      width: 44,
      mobile: 'hidden',
      render: (row) => (
        <span className="md-select" onClick={(event) => event.stopPropagation()}>
          <Checkbox size="small" checked={selectedSet.has(row.id)} onChange={() => toggleOne(row.id)} slotProps={{ input: { 'aria-label': `Select ${row.name}` } }} />
        </span>
      ),
    },
    {
      key: 'name',
      label: 'Name',
      mobile: 'title',
      render: (row) => (
        <span className="md-person">
          <UserAvatar name={row.name} src={row.photoURL || row.photoUrl || ''} size={32} />
          <span className="md-person-text"><strong>{row.name}</strong><span><span className="md-mono">{row.memberId || 'ID pending'}</span>{row.email ? ` · ${row.email}` : ''}</span></span>
        </span>
      ),
    },
    { key: 'phone', label: 'Phone', mobile: 'subtitle', render: (row) => (row.phone ? <span className="md-mono">{row.phone}</span> : <span className="md-muted">—</span>) },
    { key: 'department', label: 'Department', hideBelow: 'lg', render: (row) => row.department || <span className="md-muted">—</span> },
    { key: 'branch', label: 'Branch', render: (row) => row.branch || 'Main' },
    {
      key: 'status',
      label: 'Status',
      render: (row) => {
        const status = getStatusMeta(row.status);
        return (
          <span className="md-chips">
            <StatusChip tone={status.tone} label={status.label} />
            {isLegacyVisitor(row) && <StatusChip tone="neutral" dot={false} label="Legacy visitor record" />}
          </span>
        );
      },
    },
  ];

  const filterSelect = (label, value, onChange, options, props = {}) => (
    <TextField select size="small" value={value} onChange={(event) => onChange(event.target.value)} aria-label={label} slotProps={{ select: { displayEmpty: true, inputProps: { 'aria-label': label } } }} sx={{ minWidth: 140 }} {...props}>
      {options.map((option) => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
    </TextField>
  );

  const effectiveView = isPhone ? 'list' : viewMode;
  const showMobileList = isCompact && effectiveView === 'list';

  const emptyState = (
    <EmptyState
      icon={hasFilters ? UserX : Users}
      title={hasFilters ? 'No members match these filters' : 'No members yet'}
      description={hasFilters ? 'Try a different search or clear the filters.' : 'Add your first member, or import a spreadsheet.'}
      action={hasFilters
        ? <Button variant="outlined" onClick={clearFilters}>Clear filters</Button>
        : <Button variant="contained" startIcon={<UserPlus {...ICON} />} onClick={() => setOpenAdd(true)}>Add member</Button>}
    />
  );

  return (
    <div style={{ paddingBottom: 48 }}>
      <PageHeader
        title="Members"
        meta={!loading && <StatusChip tone="neutral" dot={false} label={`${authorized.length.toLocaleString()} total`} />}
        description="Everyone in the church directory, in one place."
        actions={isPhone ? (
          <>
            <Button variant="contained" startIcon={<UserPlus {...ICON} />} onClick={() => setOpenAdd(true)}>Add member</Button>
            <IconButton aria-label="More member actions" onClick={(event) => setMoreAnchor(event.currentTarget)} sx={{ border: '1px solid var(--border-strong)', borderRadius: '8px', width: 44, height: 44 }}><MoreHorizontal {...ICON} /></IconButton>
          </>
        ) : (
          <>
            <Button variant="outlined" startIcon={<Upload {...ICON} />} onClick={() => setOpenImport(true)}>Import</Button>
            <Button variant="outlined" startIcon={<Download {...ICON} />} onClick={(event) => setExportAnchor(event.currentTarget)} disabled={filteredMembers.length === 0}>Export</Button>
            <Tooltip title="More">
              <IconButton aria-label="More member actions" onClick={(event) => setMoreAnchor(event.currentTarget)} sx={{ border: '1px solid var(--border-strong)', borderRadius: '8px', width: 40, height: 40 }}><MoreHorizontal {...ICON} /></IconButton>
            </Tooltip>
            <Button variant="contained" startIcon={<UserPlus {...ICON} />} onClick={() => setOpenAdd(true)}>Add member</Button>
          </>
        )}
      />

      <Toolbar
        search={{ value: searchTerm, onChange: setSearchTerm, placeholder: 'Search name, phone, email or ID' }}
        filters={(
          <>
            {filterSelect('Branch', selectedBranch, setSelectedBranch, [{ value: '', label: 'All branches' }, ...BRANCHES.map((b) => ({ value: b, label: b }))], { disabled: isBranchRestricted })}
            {filterSelect('Department', selectedDepartment, setSelectedDepartment, [{ value: '', label: 'All departments' }, ...departments.map((d) => ({ value: d, label: d }))])}
            {filterSelect('Status', selectedStatus, setSelectedStatus, [{ value: 'all', label: 'Any status' }, ...STATUSES.map((s) => ({ value: s.value, label: s.label }))])}
            {legacyCount > 0 && filterSelect('Record type', recordType, setRecordType, [{ value: 'all', label: 'All records' }, { value: 'members', label: 'Members only' }, { value: 'legacy', label: `Legacy visitor records (${legacyCount})` }])}
            {hasFilters && <Button size="small" variant="text" onClick={clearFilters}>Clear</Button>}
          </>
        )}
      />

      {selectedMemberIds.length > 0 && (
        <div className="md-bulk" role="status">
          <strong>{selectedMemberIds.length} selected</strong>
          <Button size="small" onClick={() => setSelectedMemberIds([])}>Clear selection</Button>
          <Button size="small" variant="outlined" color="error" startIcon={<UserX size={16} strokeWidth={1.75} />} onClick={handleDeleteSelected}>Delete ({selectedMemberIds.length})</Button>
        </div>
      )}

      <div className="md-summary" aria-live="polite">
        <span>{loading ? 'Loading directory…' : <><strong>{filteredMembers.length.toLocaleString()}</strong> {filteredMembers.length === 1 ? 'member' : 'members'} {hasFilters ? 'match' : 'shown'} · A to Z</>}</span>
        <div className="md-summary-tools">
          {showMobileList && (
            <Button size="small" variant="text" onClick={toggleSelectMode} disabled={loading || filteredMembers.length === 0}>{selectMode ? 'Done' : 'Select'}</Button>
          )}
          {!isPhone && (
            <ToggleButtonGroup className="md-view-toggle" size="small" exclusive value={viewMode} onChange={changeView} aria-label="Directory layout">
              <ToggleButton value="list" aria-label="List view"><List {...ICON} /></ToggleButton>
              <ToggleButton value="grid" aria-label="Grid view"><LayoutGrid {...ICON} /></ToggleButton>
            </ToggleButtonGroup>
          )}
        </div>
      </div>

      {showMobileList ? (
        !loading && filteredMembers.length === 0 ? (
          <Section padding="none">{emptyState}</Section>
        ) : (
          <MemberMobileList members={filteredMembers} loading={loading} selectMode={selectMode} selectedIds={selectedMemberIds} onToggle={toggleOne} onOpen={setSelectedMember} />
        )
      ) : (
        <Section padding="none">
          {effectiveView === 'grid' && !loading && filteredMembers.length > 0 ? (
            <MemberDirectory members={filteredMembers} selectedIds={selectedMemberIds} onSelectionChange={setSelectedMemberIds} onOpen={setSelectedMember} onMenu={openRowMenu} />
          ) : (
            <DataList
              ariaLabel="Members"
              columns={columns}
              rows={filteredMembers}
              loading={loading}
              onRowClick={setSelectedMember}
              empty={emptyState}
              rowActions={(row) => (
                <IconButton size="small" aria-label={`Actions for ${row.name}`} onClick={(event) => openRowMenu(event, row)}><MoreHorizontal {...ICON} /></IconButton>
              )}
            />
          )}
        </Section>
      )}

      <Menu anchorEl={exportAnchor} open={Boolean(exportAnchor)} onClose={() => setExportAnchor(null)}>
        <MenuItem onClick={() => handleExport('pdf')}><ListItemIcon><FileText {...ICON} /></ListItemIcon>Export as PDF</MenuItem>
        <MenuItem onClick={() => handleExport('excel')}><ListItemIcon><FileSpreadsheet {...ICON} /></ListItemIcon>Export as Excel</MenuItem>
      </Menu>
      <Menu anchorEl={moreAnchor} open={Boolean(moreAnchor)} onClose={() => setMoreAnchor(null)}>
        {isPhone && [
          <MenuItem key="import" onClick={() => { setMoreAnchor(null); setOpenImport(true); }}><ListItemIcon><Upload {...ICON} /></ListItemIcon>Import members</MenuItem>,
          <MenuItem key="pdf" disabled={filteredMembers.length === 0} onClick={() => handleExport('pdf')}><ListItemIcon><FileText {...ICON} /></ListItemIcon>Export as PDF</MenuItem>,
          <MenuItem key="excel" disabled={filteredMembers.length === 0} onClick={() => handleExport('excel')}><ListItemIcon><FileSpreadsheet {...ICON} /></ListItemIcon>Export as Excel</MenuItem>,
          <Divider key="divider" />,
        ]}
        <MenuItem onClick={() => { setMoreAnchor(null); setOpenQr(true); }}><ListItemIcon><QrCode {...ICON} /></ListItemIcon>Join QR code</MenuItem>
        <MenuItem onClick={syncMemberIds}><ListItemIcon><Hash {...ICON} /></ListItemIcon>Re-number member IDs</MenuItem>
      </Menu>
      <Menu anchorEl={rowMenu.anchor} open={Boolean(rowMenu.anchor)} onClose={closeRowMenu}>
        <MenuItem onClick={() => { if (rowMenu.member) setSelectedMember(rowMenu.member); closeRowMenu(); }}>View Details</MenuItem>
        <MenuItem onClick={() => { if (rowMenu.member) handleDelete(rowMenu.member.id); closeRowMenu(); }} sx={{ color: 'error.main' }}>Delete</MenuItem>
      </Menu>

      <AddMemberDialog open={openAdd} onClose={() => setOpenAdd(false)} onAddMember={handleAddMember} directory={directory} />
      <MemberImportDialog open={openImport} onClose={() => setOpenImport(false)} existingNames={existingNames} forcedBranch={isBranchRestricted ? userBranch : undefined} onImport={handleImport} />
      <JoinQrDialog open={openQr} onClose={() => setOpenQr(false)} />
      {selectedMember && (
        <MemberDetailsDialog
          open={selectedMember !== null}
          onClose={() => setSelectedMember(null)}
          member={selectedMember}
          onEdit={handleEdit}
          onDelete={handleDelete}
          directory={directory}
        />
      )}
    </div>
  );
};

export default Members;
