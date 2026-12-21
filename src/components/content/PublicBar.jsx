import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@mui/material';
import { ArrowLeft } from 'lucide-react';
import './content.css';

/** Slim sticky top bar for public, signed-out pages (legal, account deletion). */
export default function PublicBar({ backTo = '/', backLabel = 'Back to app' }) {
  return (
    <header className="ct-legal-bar">
      <Link to="/" className="ct-legal-brand">
        <img src="/ricgcw.png" alt="" width="28" height="28" />
        <span>RICGCW</span>
      </Link>
      <Button component={Link} to={backTo} size="small" startIcon={<ArrowLeft size={16} strokeWidth={1.75} />}>
        {backLabel}
      </Button>
    </header>
  );
}
