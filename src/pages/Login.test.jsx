import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material';
import Login from './Login';

const mockLogin = vi.fn();
const mockSignup = vi.fn();
const mockResetPassword = vi.fn();
const mockRefreshUserContext = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    login: mockLogin,
    signup: mockSignup,
    resetPassword: mockResetPassword,
    isAuthenticated: false,
  }),
}));

vi.mock('../context/WorkspaceContext', () => ({
  useWorkspace: () => ({
    refreshUserContext: mockRefreshUserContext,
    showNotification: vi.fn(),
  }),
}));

vi.mock('../theme', () => ({
  useColorMode: () => ({
    mode: 'dark',
    toggleColorMode: vi.fn(),
  }),
}));

const theme = createTheme();
const getEmailInput = () => screen.getByRole('textbox', { name: /^Email address/ });
const getPasswordInput = () => screen.getByLabelText(/^Password/);

const renderLogin = () => {
  return render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </ThemeProvider>
  );
};

describe('Login Page', () => {
  it('keeps the password native and toggles visibility with the Rare UI control', () => {
    renderLogin();
    const input = getPasswordInput();
    expect(input).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });
  it('submits a new member account with the selected branch', async () => {
    mockSignup.mockResolvedValueOnce({ email: 'new@example.com' });
    renderLogin();
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'New Member' } });
    fireEvent.change(getEmailInput(), { target: { value: 'new@example.com' } });
    fireEvent.change(getPasswordInput(), { target: { value: 'Secret123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(mockSignup).toHaveBeenCalledWith('new@example.com', 'Secret123!', 'New Member', 'Mallam'));
  });

  it('disables password visibility and view changes while sign in is pending', async () => {
    let finishLogin;
    mockLogin.mockReturnValueOnce(new Promise((resolve) => { finishLogin = resolve; }));
    renderLogin();
    fireEvent.change(getEmailInput(), { target: { value: 'member@example.com' } });
    fireEvent.change(getPasswordInput(), { target: { value: 'Secret123!' } });
    const submit = screen.getByRole('button', { name: 'Sign in' });
    fireEvent.click(submit);

    expect(submit).toBeDisabled();
    expect(submit).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Show password' })).toBeDisabled();
    expect(screen.getByRole('tab', { name: 'Create account' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(getPasswordInput()).toHaveAttribute('type', 'password');

    finishLogin({ email: 'member@example.com' });
    await waitFor(() => expect(submit).toBeEnabled());
    expect(submit).toHaveAttribute('aria-busy', 'false');
  });

  it('conceals the password again when switching account forms', () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(getPasswordInput()).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    expect(getPasswordInput()).toHaveAttribute('type', 'password');
    expect(getPasswordInput()).toHaveAttribute('autocomplete', 'new-password');
  });

  it('shows a failed reset response as an error', async () => {
    mockResetPassword.mockResolvedValueOnce({ success: false, error: 'Please try again later.' });
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
    fireEvent.change(getEmailInput(), { target: { value: 'member@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please try again later.');
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders login portal and sign in form by default', () => {
    renderLogin();
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Rhema Inner Court Gospel Church')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Sign in' })).toHaveAttribute('aria-selected', 'true');
    expect(getEmailInput()).toBeInTheDocument();
    expect(getPasswordInput()).toBeInTheDocument();
    expect(screen.getByText(/Forgot password\?/i)).toBeInTheDocument();
  });

  it('switches to password recovery mode when clicking "Forgot password?"', async () => {
    renderLogin();
    const forgotBtn = screen.getByText(/Forgot password\?/i);
    fireEvent.click(forgotBtn);

    expect(screen.getByRole('heading', { level: 1, name: 'Reset your password' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send reset link/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Back to sign in/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Password/)).not.toBeInTheDocument();
  });

  it('submits password reset request and shows success message', async () => {
    mockResetPassword.mockResolvedValueOnce({
      success: true,
      message: 'Password reset link sent! Check your inbox.',
    });

    renderLogin();
    fireEvent.click(screen.getByText(/Forgot password\?/i));

    const emailInput = getEmailInput();
    fireEvent.change(emailInput, { target: { value: 'member@ricgcw.com' } });

    const submitBtn = screen.getByRole('button', { name: /Send reset link/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith('member@ricgcw.com');
      expect(screen.getByText(/Password reset link sent! Check your inbox./i)).toBeInTheDocument();
    });
  });

  it('can navigate back to Sign In from password recovery mode', () => {
    renderLogin();
    fireEvent.click(screen.getByText(/Forgot password\?/i));
    fireEvent.click(screen.getByRole('button', { name: /Back to sign in/i }));
    expect(screen.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
    expect(getPasswordInput()).toBeInTheDocument();
  });

  it('calls login on submitting credentials', async () => {
    mockLogin.mockResolvedValueOnce({ email: 'test@ricgcw.com' });

    renderLogin();
    const emailInput = getEmailInput();
    const passwordInput = getPasswordInput();

    fireEvent.change(emailInput, { target: { value: 'test@ricgcw.com' } });
    fireEvent.change(passwordInput, { target: { value: 'Secret123!' } });

    const submitBtn = screen.getByRole('button', { name: /Sign In/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@ricgcw.com', 'Secret123!');
      expect(mockRefreshUserContext).toHaveBeenCalled();
    });
  });
});
