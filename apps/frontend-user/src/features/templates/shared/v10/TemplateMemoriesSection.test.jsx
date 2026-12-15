import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { memoryApi } from '@/features/memories/api/memoryApi';
import TemplateMemoriesSection from './TemplateMemoriesSection';

vi.mock('@/features/memories/api/memoryApi', () => ({
  memoryApi: {
    listInvitation: vi.fn(),
    invitationContentUrl: (slug, id) => `/api/v1/public/invitations/${slug}/memories/${id}/content`,
  },
}));

beforeEach(() => vi.clearAllMocks());

it('leaves no gallery or request in a template demo', () => {
  const { container } = render(<TemplateMemoriesSection content={{ slug: 'demo', enabledSections: { memories: true } }} />);
  expect(container).toBeEmptyDOMElement();
  expect(memoryApi.listInvitation).not.toHaveBeenCalled();
});

it('paginates approved invitation photos and clears the gallery when invitation access changes', async () => {
  memoryApi.listInvitation
    .mockResolvedValueOnce({ items: [{ id: 1, caption: 'Ceremony', albumName: 'Day 1' }], totalPages: 2 })
    .mockResolvedValueOnce({ items: [{ id: 2, caption: 'Reception', albumName: 'Day 2' }], totalPages: 2 })
    .mockRejectedValueOnce(new Error('Access revoked'));
  const content = { slug: 'real-wedding', hasHostContent: true, accessToken: 'fixture', enabledSections: { memories: true } };
  const { rerender } = render(<TemplateMemoriesSection content={content} english />);
  expect(await screen.findByRole('button', { name: 'Ceremony' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'More photos' }));
  expect(await screen.findByRole('button', { name: 'Reception' })).toBeVisible();
  expect(memoryApi.listInvitation).toHaveBeenLastCalledWith('real-wedding', { token: undefined, accessToken: 'fixture' }, 1);
  rerender(<TemplateMemoriesSection content={{ ...content, accessToken: 'revoked-fixture' }} english />);
  expect(screen.queryByRole('button', { name: 'Ceremony' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Reception' })).toBeNull();
});
