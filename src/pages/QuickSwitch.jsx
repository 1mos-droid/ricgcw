import React, { useEffect } from 'react';
import { Baby, Check, Church, Sparkles } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import StatusChip from '../components/page/StatusChip';
import '../components/users/users.css';

const WORKSPACES = [
  { id: 'main', label: 'Main Sanctuary', desc: 'Every branch, department and record.', icon: Church },
  { id: 'youth', label: 'Youth Ministry', desc: 'Members and activity for the youth department.', icon: Sparkles },
  { id: 'kids', label: "Children's Court", desc: 'Safeguarding, pick-up tags and children records.', icon: Baby },
];

const QuickSwitch = () => {
  const { workspace: activeWorkspace, switchWorkspace, showNotification } = useWorkspace();

  useEffect(() => { document.title = 'Workspaces | RICGCW'; }, []);

  const handleSwitch = (id, label) => {
    if (activeWorkspace === id) return;
    switchWorkspace(id);
    showNotification(`Switched to ${label}`);
  };

  return (
    <div style={{ paddingBottom: 48 }}>
      <PageHeader title="Workspaces" description="Pick the part of the church you are working in. Lists across the app follow this choice." />
      <Section padding="sm">
        <div className="ws-grid" role="group" aria-label="Workspaces">
          {WORKSPACES.map(({ id, label, desc, icon }) => {
            const Icon = icon;
            const active = activeWorkspace === id;
            return (
              <button key={id} type="button" className="ws-card" aria-pressed={active} onClick={() => handleSwitch(id, label)}>
                <span className="ws-card-head">
                  <span className="ws-card-icon"><Icon size={18} strokeWidth={1.75} aria-hidden="true" /></span>
                  {active && <StatusChip tone="brand" icon={Check} label="Active" />}
                </span>
                <h3>{label}</h3>
                <p>{desc}</p>
              </button>
            );
          })}
        </div>
      </Section>
    </div>
  );
};

export default QuickSwitch;
