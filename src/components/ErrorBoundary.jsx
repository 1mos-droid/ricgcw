import React from 'react';
import { Box, Typography, Button, Stack, ThemeProvider } from '@mui/material';
import { buildTheme } from '../theme';
import { RefreshCcw, Home, AlertCircle } from 'lucide-react';
import * as Sentry from '@sentry/react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    try {
      if (Sentry && typeof Sentry.captureException === 'function') {
        Sentry.captureException(error, { extra: errorInfo });
      }
    } catch (sentryErr) {
      console.warn("Failed to forward error to Sentry:", sentryErr);
    }
  }

  handleReset = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback 
          error={this.state.error}
          onReset={this.handleReset} 
          onHome={this.handleGoHome} 
        />
      );
    }

    return this.props.children;
  }
}

// The boundary sits above ThemeConfig in main.jsx, so it brings its own theme.
const ErrorFallback = ({ onReset, onHome }) => (
  <ThemeProvider theme={buildTheme(localStorage.getItem('theme'))}>
  <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: 2 }}>
    <Box
      role="alert"
      sx={{
        width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 }, borderRadius: '16px', bgcolor: 'background.paper',
        border: '1px solid', borderColor: 'divider', textAlign: 'left',
      }}
    >
      <Box sx={{ width: 44, height: 44, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: 'var(--color-error-soft)', color: 'var(--color-error)', mb: 2.5 }}>
        <AlertCircle size={22} strokeWidth={1.75} />
      </Box>
      <Typography variant="h2" sx={{ mb: 1 }}>Something went wrong</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        This page hit an unexpected problem. We have been notified. Reload to try again, or go back to the dashboard.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <Button variant="contained" aria-label="Reload Application" startIcon={<RefreshCcw size={16} />} onClick={onReset}>
          Reload Application
        </Button>
        <Button variant="outlined" aria-label="Return to Dashboard" startIcon={<Home size={16} />} onClick={onHome}>
          Return to Dashboard
        </Button>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>
        Still stuck? Email support@ricgcw.org
      </Typography>
    </Box>
  </Box>
  </ThemeProvider>
);

export default ErrorBoundary;
