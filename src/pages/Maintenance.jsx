import React, { useEffect } from 'react';
import { Button } from '@mui/material';
import { Construction, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import StatePage from '../components/content/StatePage';

const Maintenance = () => {
  const { logout } = useAuth();
  const { maintenance } = useWorkspace();

  useEffect(() => {
    document.title = 'Back soon | RICGCW';
  }, []);

  return (
    <StatePage
      icon={Construction}
      tone="warning"
      title="We’ll be back shortly"
      actions={<Button variant="outlined" startIcon={<LogOut size={18} strokeWidth={1.75} />} onClick={logout}>Sign out</Button>}
    >
      <p className="ct-state-text">
        {maintenance?.message || 'We’re doing some scheduled maintenance to make things better. Please check back in a little while.'}
      </p>
    </StatePage>
  );
};

export default Maintenance;
