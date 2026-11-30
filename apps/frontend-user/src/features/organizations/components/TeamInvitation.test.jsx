import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useLanguageStore } from '@/stores/useLanguageStore';
import InviteMemberModal from './InviteMemberModal';
import ChangeRoleModal from './ChangeRoleModal';
import { feedback } from '@/shared/feedback/feedback';
import AcceptTeamInvitation from './AcceptTeamInvitation';
import { organizationService } from '../api/organizationApi';
vi.mock('../api/organizationApi', () => ({ organizationService: { acceptInvitation: vi.fn() } }));
vi.mock('@/shared/feedback/feedback', () => ({ feedback: { confirm:vi.fn() } }));
beforeEach(() => { useLanguageStore.setState({ lang: 'en' }); vi.clearAllMocks(); });
afterEach(cleanup);
it('shows the private one-time code without claiming an email was sent', async () => {
  const invite = vi.fn().mockResolvedValue({ invitationToken: 'a'.repeat(64) });
  const close = vi.fn();
  const { rerender } = render(<InviteMemberModal isOpen onClose={close} onInvite={invite} />);
  fireEvent.change(screen.getByLabelText('Member email'), { target: { value: 'intended@example.test' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create invitation code' }));
  expect(await screen.findByLabelText('One-time invitation code')).toHaveValue('a'.repeat(64));
  expect(screen.getByText(/No email has been sent/)).toBeInTheDocument();
  expect(close).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  expect(close).toHaveBeenCalledOnce();
  rerender(<InviteMemberModal isOpen onClose={close} onInvite={invite} />);
  expect(screen.queryByLabelText('One-time invitation code')).not.toBeInTheDocument();
});
it('accepts with the authenticated API and clears the code after confirmation', async () => {
  organizationService.acceptInvitation.mockResolvedValue({ id: 10, name: 'Accepted team' });
  const accepted = vi.fn();
  render(<MemoryRouter><AcceptTeamInvitation onAccepted={accepted} /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Invitation code'), { target: { value: 'b'.repeat(64) } });
  fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }));
  await waitFor(() => expect(accepted).toHaveBeenCalledOnce());
  expect(organizationService.acceptInvitation).toHaveBeenCalledWith('b'.repeat(64));
  expect(screen.getByLabelText('Invitation code')).toHaveValue('');
  expect(screen.getByRole('link', { name: 'Accepted team' })).toHaveAttribute('href','/app/organizations/10');
});

it('protects an invitation draft and prevents duplicate code requests', async () => {
  let resolve;
  const invite=vi.fn(() => new Promise(done => { resolve=done; })), close=vi.fn();
  render(<InviteMemberModal isOpen onClose={close} onInvite={invite} />);
  fireEvent.change(screen.getByLabelText('Member email'), { target:{value:'draft@example.test'} });
  feedback.confirm.mockResolvedValueOnce(false);
  fireEvent.click(screen.getByRole('button',{name:'Cancel'}));
  await waitFor(() => expect(feedback.confirm).toHaveBeenCalledOnce());
  expect(close).not.toHaveBeenCalled();
  const form=screen.getByLabelText('Member email').closest('form');
  fireEvent.submit(form); fireEvent.submit(form);
  expect(invite).toHaveBeenCalledOnce();
  expect(screen.getByRole('button',{name:'Creating…'})).toBeDisabled();
  await act(async () => resolve(false));
  expect(screen.getByLabelText('Member email')).toHaveValue('draft@example.test');
});

it('retains a failed member-role edit and retries with the same member identity', async () => {
  const update=vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true), close=vi.fn();
  render(<ChangeRoleModal member={{id:42,email:'member@example.test',role:'VIEWER'}} onClose={close} onUpdateRole={update} />);
  fireEvent.change(screen.getByLabelText('New role'),{target:{value:'DESIGNER'}});
  fireEvent.submit(screen.getByRole('form'));
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(screen.getByLabelText('New role')).toHaveValue('DESIGNER');
  expect(close).not.toHaveBeenCalled();
  fireEvent.submit(screen.getByRole('form'));
  await waitFor(() => expect(close).toHaveBeenCalledOnce());
  expect(update).toHaveBeenNthCalledWith(1,42,'DESIGNER');
  expect(update).toHaveBeenNthCalledWith(2,42,'DESIGNER');
});
