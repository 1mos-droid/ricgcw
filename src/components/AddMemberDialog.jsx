import React, { useEffect, useState } from 'react';
import { Button, CircularProgress } from '@mui/material';
import { useWorkspace } from '../context/WorkspaceContext';
import { createMember, getMembers } from '../services/memberService';
import ResponsiveDialog from './page/ResponsiveDialog';
import MemberFormFields from './member/MemberFormFields';
import { applyFieldChange, buildMemberForm } from './member/memberOptions';

const blankForm = (branch, department) => ({
  ...buildMemberForm({ branch, department }),
  // Every new registry entry is a member. The old "Visitor" type was retired
  // for privacy: visitors are counted anonymously on the attendance record.
  membershipType: 'Member',
});

const trimOrNull = (value) => String(value || '').trim() || null;

const AddMemberDialog = ({ open, onClose, onAddMember, directory }) => {
  const { userBranch, isBranchRestricted, currentDepartment, isDepartmentRestricted } = useWorkspace();
  const initialBranch = isBranchRestricted ? userBranch : '';
  const initialDepartment = isDepartmentRestricted ? currentDepartment : '';
  const [submitting, setSubmitting] = useState(false);
  const [fetched, setFetched] = useState([]);
  const [form, setForm] = useState(() => blankForm(initialBranch, initialDepartment));
  const [errors, setErrors] = useState({});

  // The Members page passes its loaded directory; fetch only when used elsewhere.
  useEffect(() => {
    if (!open || directory) return undefined;
    let cancelled = false;
    getMembers()
      .then((result) => {
        if (!cancelled && result.success && result.data) {
          setFetched(result.data.map((entry) => ({ id: entry.id, name: entry.name, memberId: entry.memberId })));
        }
      })
      .catch((err) => console.error('Fetch members error:', err));
    return () => { cancelled = true; };
  }, [open, directory]);

  useEffect(() => {
    if (!open) {
      setForm(blankForm(initialBranch, initialDepartment));
      setErrors({});
      setSubmitting(false);
    }
  }, [open, initialBranch, initialDepartment]);

  const onField = (name, value) => {
    setForm((previous) => applyFieldChange(previous, name, value));
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!String(form.name || '').trim()) next.name = 'Full name is required';
    if (!form.branch) next.branch = 'Branch is required';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        status: 'active',
        // Empty optional fields are stored as null to keep records tidy.
        email: trimOrNull(form.email),
        phone: trimOrNull(form.phone),
        address: trimOrNull(form.address),
        country: trimOrNull(form.country),
        dob: form.dob || null,
        department: form.department || null,
        cellGroup: trimOrNull(form.cellGroup),
        position: form.position || null,
        baptismDate: form.baptismDate || null,
        confirmationDate: form.confirmationDate || null,
        occupation: trimOrNull(form.occupation),
        spouseId: form.spouseId || null,
        childrenIds: form.childrenIds || [],
        spouseName: trimOrNull(form.spouseName),
        childrenNames: trimOrNull(form.childrenNames),
      };
      delete payload.growthPath;
      if (typeof onAddMember === 'function') {
        await onAddMember(payload);
      } else {
        const result = await createMember(payload);
        if (!result.success) throw new Error(result.error);
        onClose?.();
      }
      // On success the parent closes the dialog, which resets the form.
    } catch (err) {
      console.error('Submission error:', err);
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={submitting ? undefined : onClose}
      title="Add member"
      description="Only a name and branch are required. Everything else can be added later."
      maxWidth="md"
      fullScreenOnMobile
      actions={(
        <>
          <Button variant="outlined" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={!form.name || submitting} sx={{ minWidth: 140 }}>
            {submitting ? <CircularProgress size={18} color="inherit" aria-label="Saving" /> : 'Create member'}
          </Button>
        </>
      )}
    >
      <form noValidate autoComplete="off" onSubmit={handleSubmit}>
        <MemberFormFields
          form={form}
          errors={errors}
          onField={onField}
          directory={directory || fetched}
          branchLocked={isBranchRestricted}
          departmentLocked={isDepartmentRestricted}
          autoFocus
        />
      </form>
    </ResponsiveDialog>
  );
};

export default AddMemberDialog;
