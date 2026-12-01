import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StudioSharing from './StudioSharing';
import { publishReadiness } from './publishReadiness';

afterEach(cleanup);
const form = { title: 'Our day', groomName: 'Dara', brideName: 'Sophea', eventDate: '2027-01-10', eventTime: '17:30', venueName: 'Garden', venueAddress: 'Phnom Penh' };
describe('guided publication', () => {
  it('keeps story, gallery and other optional sections out of the publish gate', () => {
    expect(publishReadiness(form).every(check => check.complete)).toBe(true);
    expect(publishReadiness({ ...form, brideName: '' }).find(check => check.key === 'brideName').complete).toBe(false);
    const birthday = publishReadiness({ ...form, brideName: '', groomName: '', hostName: 'Host' }, 'BIRTHDAY');
    expect(birthday.every(check => check.complete)).toBe(true);
    expect(birthday.some(check => check.key === 'brideName')).toBe(false);
  });
  it('keeps the published link and QR available in the sharing dialog', () => {
    render(<StudioSharing open onClose={vi.fn()} english publishedUrl="https://example.test/i/our-day" />);
    expect(screen.getByRole('dialog', { name: 'Share invitation' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'View invitation' })).toHaveAttribute('href', 'https://example.test/i/our-day');
    expect(screen.getByRole('button', { name: 'Download QR' })).toBeEnabled();
  });

  it('directs private invitations to personal guest links', () => {
    render(<StudioSharing open onClose={vi.fn()} english visibility="PRIVATE" publishedUrl="https://example.test/i/private" />);
    expect(screen.queryByRole('button', { name: 'Download QR' })).not.toBeInTheDocument();
    expect(screen.getByText('Share personalized links from the guest list.')).toBeVisible();
  });
});
