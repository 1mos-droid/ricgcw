import React, { useState } from 'react';
import { Button, Checkbox } from '@mui/material';
import { Save } from 'lucide-react';
import Section from './page/Section';
import './users/users.css';

const humanise = (key) => String(key).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/**
 * Editable permission grid: one row per permission, one checkbox per role.
 * `onSave` receives the full permissions object.
 */
const RBACMatrix = ({ roles = [], initialPermissions = {}, onSave }) => {
  const [permissions, setPermissions] = useState(initialPermissions);

  const handleCheckboxChange = (permKey, role) => {
    setPermissions((prev) => ({ ...prev, [permKey]: { ...prev[permKey], [role]: !prev[permKey]?.[role] } }));
  };

  return (
    <Section
      title="Permissions matrix"
      description="Choose which roles can reach each page and member field."
      padding="none"
      className="um-rbac"
      actions={<Button variant="contained" startIcon={<Save size={16} strokeWidth={1.75} />} onClick={() => onSave?.(permissions)}>Save permissions</Button>}
    >
      <div className="um-matrix-wrap">
        <table className="um-matrix">
          <thead>
            <tr>
              <th scope="col">Permission</th>
              {roles.map((role) => <th key={role} scope="col">{role}</th>)}
            </tr>
          </thead>
          <tbody>
            {Object.keys(permissions).map((permKey) => (
              <tr key={permKey}>
                <th scope="row" title={permKey}><span className="um-matrix-key">{permKey}</span></th>
                {roles.map((role) => (
                  <td key={role}>
                    <Checkbox
                      className="um-matrix-check"
                      data-testid={`cb-${permKey}-${role}`}
                      checked={Boolean(permissions[permKey]?.[role])}
                      onChange={() => handleCheckboxChange(permKey, role)}
                      slotProps={{ input: { 'aria-label': `${humanise(permKey)} for ${role}` } }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
};

export default RBACMatrix;
