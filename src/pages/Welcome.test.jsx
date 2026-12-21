import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Welcome from './Welcome';
import { submitConnectCard } from '../services/visitorService';

vi.mock('../services/visitorService', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, submitConnectCard: vi.fn() };
});
vi.mock('../firebase', () => ({ db: {} }));

const renderAt = (path = '/welcome') => render(
  <MemoryRouter initialEntries={[path]}>
    <Welcome />
  </MemoryRouter>,
);

// MUI renders slowly in jsdom when the machine is busy.
const SLOW = 20000;

describe('Welcome', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('explains what is stored and for how long', () => {
    renderAt();
    expect(screen.getByText(/only the church welcome team can read it/i)).toBeInTheDocument();
    expect(screen.getByText(/deleted automatically after 90 days/i)).toBeInTheDocument();
    expect(screen.getByText(/not added to the membership list/i)).toBeInTheDocument();
  }, SLOW);

  it('shows the validation message when consent is missing', async () => {
    submitConnectCard.mockResolvedValueOnce({ success: false, field: 'consent', error: 'Please tick the box to agree before sending.' });
    renderAt();
    fireEvent.click(screen.getByRole('button', { name: 'Send my card' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Please tick the box');
  }, SLOW);

  it('submits the card with the preselected visit type and shows thanks', async () => {
    submitConnectCard.mockResolvedValueOnce({ success: true, data: { id: 'c1' } });
    renderAt('/welcome?visit=returning');
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Ama' } });
    fireEvent.click(screen.getByRole('button', { name: 'Someone to pray with me' }));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Send my card' }));
    await waitFor(() => expect(screen.getByText('Thank you')).toBeInTheDocument(), { timeout: 5000 });
    expect(submitConnectCard).toHaveBeenCalledWith(expect.objectContaining({
      visitType: 'returning',
      firstName: 'Ama',
      interests: ['prayer'],
      consent: true,
    }));
  }, SLOW);
});
