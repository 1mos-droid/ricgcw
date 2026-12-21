import React, { useState, useEffect, useRef } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Button, CircularProgress } from '@mui/material';
import { ArrowLeft, ArrowRight, PartyPopper } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useWorkspace } from '../context/WorkspaceContext';
import { getDepartmentByAge } from '../utils/dateUtils';
import PublicShell from '../components/public/PublicShell';
import SuccessState from '../components/public/SuccessState';
import { AboutYouStep, ChurchLifeStep, JOIN_STEPS, MilestonesStep, StepProgress } from '../components/public/JoinSteps';

// Which step holds each validated field, so a failed submit can jump back.
const FIELD_STEP = { name: 0, branch: 1 };

const Join = () => {
  const { showNotification } = useWorkspace();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState(0);
  const cardRef = useRef(null);

  useEffect(() => {
    document.title = 'Become a member | RICGCW';
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    country: '',
    dob: '',
    branch: '',
    department: '',
    position: '',
    membershipType: 'Member',
    baptismDate: '',
    confirmationDate: '',
    occupation: '',
    spouseName: '',
    childrenNames: ''
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    let newFormData = { ...formData, [name]: value };

    if (name === 'dob' && value) {
      const suggestedDept = getDepartmentByAge(value);
      if (suggestedDept) {
        newFormData.department = suggestedDept;
      }
    }

    setFormData(newFormData);
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  // Same rules as before the form was split into steps.
  const collectErrors = () => {
    let tempErrors = {};
    if (!String(formData.name || "").trim()) tempErrors.name = "Full Name is required";
    if (!formData.branch) tempErrors.branch = "Please select a branch";
    return tempErrors;
  };

  const validate = () => {
    const tempErrors = collectErrors();
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const goTo = (next) => {
    setStep(next);
    cardRef.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
  };

  const handleNext = () => {
    const stepErrors = Object.fromEntries(Object.entries(collectErrors()).filter(([field]) => FIELD_STEP[field] === step));
    if (Object.keys(stepErrors).length > 0) {
      setErrors({ ...errors, ...stepErrors });
      return;
    }
    goTo(step + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < JOIN_STEPS.length - 1) {
      handleNext();
      return;
    }
    if (validate()) {
      setSubmitting(true);
      try {
        const payload = {
          ...formData,
          status: 'active',
          createdAt: new Date().toISOString(),
          email: String(formData.email || "").trim() || null,
          phone: String(formData.phone || "").trim() || null,
          address: String(formData.address || "").trim() || null,
          country: String(formData.country || "").trim() || null,
          dob: formData.dob || null,
          department: formData.department || null,
          cellGroup: String(formData.cellGroup || "").trim() || null,
          position: formData.position || null,
          baptismDate: formData.baptismDate || null,
          confirmationDate: formData.confirmationDate || null,
          occupation: String(formData.occupation || "").trim() || null,
          spouseName: String(formData.spouseName || "").trim() || null,
          childrenNames: String(formData.childrenNames || "").trim() || null
        };
        await addDoc(collection(db, "members"), payload);
        setSubmitted(true);
        showNotification("Welcome! Your registration is complete.", "success");
      } catch (err) {
        console.error("Submission error:", err);
        showNotification("Failed to register. Please check your connection.", "error");
      } finally {
        setSubmitting(false);
      }
    } else {
      const failed = Object.keys(collectErrors()).map((f) => FIELD_STEP[f]).filter((s) => s !== undefined);
      if (failed.length) goTo(Math.min(...failed));
    }
  };

  if (submitted) {
    const firstName = String(formData.name).trim().split(/\s+/)[0];
    return (
      <PublicShell>
        <SuccessState
          tone="gold"
          icon={PartyPopper}
          title={firstName ? `Welcome to the family, ${firstName}` : 'Welcome to the family'}
          actions={<Button component={RouterLink} to="/checkin" variant="outlined" className="pub-big">Check in to today's service</Button>}
        >
          <p>
            Your details have reached the church office. We are thrilled to have you as part of
            Rhema Inner Court Gospel Church.
          </p>
        </SuccessState>
      </PublicShell>
    );
  }

  const isLast = step === JOIN_STEPS.length - 1;
  const current = JOIN_STEPS[step];

  return (
    <PublicShell>
      <div className="pub-intro">
        <span className="pub-eyebrow">New member registration</span>
        <h1 className="pub-title">Join the congregation</h1>
        <p className="pub-lede">Three short steps so we can connect with you and serve you better.</p>
        <p className="pub-hint" style={{ margin: 0 }}>
          Just visiting? <RouterLink className="pub-link" to="/welcome">Leave a connect card instead</RouterLink>. No membership record is created.
        </p>
      </div>

      <form className="pub-card pub-form" onSubmit={handleSubmit} noValidate ref={cardRef} aria-labelledby="join-step-title">
        <StepProgress step={step} />
        <div>
          <h2 id="join-step-title" className="visually-hidden">{current.title}</h2>
          <p className="pub-card-text" style={{ marginBottom: 0 }}>{current.text}</p>
        </div>

        {step === 0 && <AboutYouStep formData={formData} errors={errors} onChange={handleChange} />}
        {step === 1 && <ChurchLifeStep formData={formData} errors={errors} onChange={handleChange} />}
        {step === 2 && <MilestonesStep formData={formData} onChange={handleChange} />}

        <div className="pub-nav">
          {step > 0 && (
            <Button variant="outlined" className="pub-big" onClick={() => goTo(step - 1)} startIcon={<ArrowLeft size={18} strokeWidth={1.75} />}>
              Back
            </Button>
          )}
          <Button
            type="submit"
            variant="contained"
            className="pub-big"
            disabled={submitting}
            endIcon={!isLast && <ArrowRight size={18} strokeWidth={1.75} />}
          >
            {submitting ? <CircularProgress size={22} color="inherit" /> : isLast ? 'Complete registration' : 'Continue'}
          </Button>
        </div>
      </form>
    </PublicShell>
  );
};

export default Join;
