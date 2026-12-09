import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EngagementEleganceLayout from './EngagementEleganceLayout';
import TemplateExperience from '../../experience/TemplateExperience';
import { ENGAGEMENT_ELEGANCE_TEMPLATE as sample } from '../../data/engagementEleganceTemplate';
import { buildTemplateContent } from '../../experience/config/templateExperienceContent';
import { getDedicatedTemplateComponent, templateRegistry } from '../../registry/templateRegistry';
import { templateCapabilities } from '../../registry/templateCapabilities';
import { getTemplateById, registerDynamicTemplates, resolveNumericTemplateId } from '../../data/templatesData';
import { draftToTemplate } from '../../../wedding-builder/utils/draftToTemplate';

const base = () => buildTemplateContent(sample, sample.code);
const show = (props = {}) => render(<MemoryRouter><EngagementEleganceLayout content={base()} {...props} /></MemoryRouter>);
const motion = reduced => { window.matchMedia = vi.fn(() => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() })); };
beforeEach(() => { motion(true); registerDynamicTemplates([]); });
afterEach(() => { cleanup(); vi.useRealTimers(); registerDynamicTemplates([]); });

describe('Engagement Elegance', () => {
  it('opens immediately with reduced motion and focuses the couple names', () => {
    const { container } = show();
    expect(screen.queryByRole('heading', { name: 'Dara & Sophea' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open invitation' }));
    expect(screen.getByRole('heading', { name: 'Dara & Sophea' })).toHaveFocus();
    expect(container.querySelector('[data-gate="open"][data-motion="reduced"]')).toBeTruthy();
    expect(container.querySelector('audio')).toBeNull();
    expect(screen.getByRole('heading', { name: 'The ring ceremony' })).toBeInTheDocument();
  });

  it('provides an immediate skip during the joining-rings animation and clears the timer', () => {
    motion(false); vi.useFakeTimers();
    const { container } = show();
    fireEvent.click(screen.getByRole('button', { name: 'Open invitation' }));
    expect(container.querySelector('[data-gate="opening"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Go straight to the details' }));
    expect(screen.getByRole('heading', { name: 'Dara & Sophea' })).toHaveFocus();
    act(() => vi.advanceTimersByTime(1200));
    expect(container.querySelector('[data-gate="open"]')).toBeTruthy();
  });

  it('switches the demo copy and program to Khmer without changing the date or media', () => {
    const { container } = show();
    fireEvent.click(screen.getByRole('button', { name: 'ខ្មែរ' }));
    expect(screen.getByRole('heading', { name: 'សិរីមង្គលពិធីភ្ជាប់ពាក្យ' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'បើកសំបុត្រអញ្ជើញ' }));
    expect(screen.getByRole('heading', { name: 'សុខ ដារ៉ា & លី សុភា' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'ពិធីបំពាក់ចិញ្ចៀន' })).toBeInTheDocument();
    expect(container.querySelector('time[datetime="2027-02-14"]')).toBeTruthy();
    expect(container.querySelector('.ee-photo-arch img')).toHaveAttribute('src', sample.mainImage);
  });

  it('keeps authored blank media and text blank and mounts the real RSVP child', () => {
    const content = { hasHostContent: true, languageMode: 'EN', groom: 'Author', bride: 'Partner', title: 'Our promise', subtitle: '', messageText: '', gallery: [], coverImage: '', schedule: [], enabledSections: { countdown: false }, showBrandMark: false };
    const { container } = show({ content, preview: true, children: <button>Authorized RSVP</button> });
    expect(screen.getByRole('heading', { name: 'Author & Partner' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Authorized RSVP' })).toBeInTheDocument();
    expect(container.querySelector('.ee-photo-arch img')).toBeNull();
    expect(container.querySelector('.ee-invitation > p')).toBeNull();
    expect(container.textContent).not.toContain('Dara');
    expect(container.textContent).not.toContain('sample invitation');
    expect(container.querySelector('[data-branding]')).toBeNull();
  });

  it('applies live text, gallery removals, sections, and gate commands in an embedded preview', () => {
    const { container, rerender } = show({ preview: true, liveData: { groomName: 'Live name', brideName: 'Other name', photos: [], enabledSections: { rsvp: false, countdown: false, schedule: false } } });
    expect(screen.getByRole('heading', { name: 'Live name & Other name' })).toBeInTheDocument();
    expect(container.querySelector('.ee-photo-grid')).toBeNull();
    expect(container.querySelector('#ee-rsvp')).toBeNull();
    expect(container.querySelector('#ee-program')).toBeNull();
    rerender(<MemoryRouter><EngagementEleganceLayout preview content={base()} previewGateCommand={{ open: false }} /></MemoryRouter>);
    expect(screen.getByRole('button', { name: 'Open invitation' })).toBeInTheDocument();
  });

  it('opens the shared lightbox and closes it with Escape', async () => {
    show({ preview: true });
    const trigger = screen.getByRole('button', { name: 'View photo 1' });
    trigger.focus(); fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('uses the catalog allocation, keeps entitlements server-owned, and maps owner drafts', () => {
    registerDynamicTemplates([{ id: 903, code: sample.code, status: 'ACTIVE', name: sample.name, category: 'MINIMALIST', supportedEventTypes: ['ENGAGEMENT'], supportedLanguages: ['KH', 'EN', 'BOTH'], premium: true, price: 19, currency: 'USD', description: JSON.stringify({ premium: false, price: 0 }) }]);
    const catalog = getTemplateById(sample.code);
    expect(resolveNumericTemplateId(sample.code)).toBe(903);
    expect(catalog).toMatchObject({ isPremium: true, price: 19 });
    expect(getDedicatedTemplateComponent(catalog)).toBe(templateRegistry.ENGAGEMENT_ELEGANCE);
    const draft = draftToTemplate({ id: 'owner', eventType: 'ENGAGEMENT', templateId: '903', templateCode: sample.code, languageMode: 'EN', couple: { groom: 'Saved first', bride: 'Saved second' }, event: { date: '2027-03-20', venueName: 'Saved venue' }, messageText: 'Saved message' }, []);
    const vm = buildTemplateContent(draft.tpl, draft.variant);
    show({ content: vm, preview: true });
    expect(screen.getByRole('heading', { name: 'Saved first & Saved second' })).toBeInTheDocument();
    expect(screen.getByText('Saved message')).toBeInTheDocument();
    expect(screen.queryByText('The Garden House')).not.toBeInTheDocument();
    expect(templateCapabilities(catalog)).toMatchObject({ story: false, khqr: false, schedule: true, calendar: true });
  });

  it('renders through the actual shared experience and registry', async () => {
    render(<MemoryRouter><TemplateExperience tpl={sample} preview showActions={false} /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Dara & Sophea' }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The ring ceremony' })).toBeInTheDocument();
  });
});
