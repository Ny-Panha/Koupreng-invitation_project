import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CrudDialog from './CrudDialog';
import { feedback } from '../feedback/feedback';
import { useLanguageStore } from '@/stores/useLanguageStore';

vi.mock('../feedback/feedback', () => ({ feedback: { confirm: vi.fn() } }));
beforeEach(() => { vi.clearAllMocks(); useLanguageStore.setState({ lang: 'en' }); });
afterEach(cleanup);
function Form({ save, close = vi.fn() }) {
  const [value, setValue] = useState({ name: '', currency: 'KHR' });
  return <CrudDialog title="Record gift" value={value} onSubmit={() => save(value)} onClose={close}
    onAddAnother={() => { const next = { ...value, name: '' }; setValue(next); return next; }}>
    <label>Name<input required value={value.name} onChange={event => setValue(current => ({ ...current, name: event.target.value }))} /></label>
    <label>Currency<select value={value.currency} onChange={event => setValue(current => ({ ...current, currency: event.target.value }))}><option>KHR</option><option>USD</option></select></label>
  </CrudDialog>;
}
describe('CRUD mutation and dismissal contract', () => {
  it('keeps entered data after failure and prevents concurrent submits', async () => {
    let resolve;
    const save = vi.fn(() => new Promise(done => { resolve = done; })), close = vi.fn();
    render(<Form save={save} close={close} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Dara' } });
    fireEvent.submit(screen.getByRole('form'));
    fireEvent.submit(screen.getByRole('form'));
    expect(save).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    resolve(false);
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Name')).toHaveValue('Dara');
    expect(close).not.toHaveBeenCalled();
  });
  it('clears record fields only after save-and-add confirmation, preserves context and refocuses', async () => {
    const close = vi.fn(), save = vi.fn().mockResolvedValue(true);
    render(<Form save={save} close={close} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Sokha' } });
    const another = screen.getByRole('button', { name: 'Save & add another' });
    another.focus();
    fireEvent.submit(screen.getByRole('form'));
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveValue(''));
    expect(screen.getByLabelText('Currency')).toHaveValue('KHR');
    expect(save).toHaveBeenCalledWith({ name: 'Sokha', currency: 'KHR' });
    expect(close).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByLabelText('Name')).toHaveFocus());
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(feedback.confirm).not.toHaveBeenCalled();
  });
  it('keeps a dirty form when discard is cancelled, and closes only after confirmation', async () => {
    const close = vi.fn();
    render(<Form save={vi.fn()} close={close} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Unsaved' } });
    feedback.confirm.mockResolvedValueOnce(false);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(feedback.confirm).toHaveBeenCalledTimes(1));
    expect(close).not.toHaveBeenCalled();
    feedback.confirm.mockResolvedValueOnce(true);
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  });
});
