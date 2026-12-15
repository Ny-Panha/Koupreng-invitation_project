import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FOOD_ICON_CATALOG } from '@/features/templates/shared/menu/foodIconCatalog';
import { FoodDrinkIcon } from '@/features/templates/shared/menu/foodIcons';
import EventMenuEditor from './studio/EventMenuEditor';
import InvitationMenuSection from '@/features/templates/shared/menu/InvitationMenuSection';
import DefaultTemplateLayout from '@/features/templates/layouts/DefaultTemplate/DefaultTemplateLayout';
import SilkHeritageLayout from '@/features/templates/layouts/SilkHeritage/SilkHeritageLayout';
import EngagementEleganceLayout from '@/features/templates/layouts/EngagementElegance/EngagementEleganceLayout';
import { findPreviewTargetElement, getPreviewFollowMeta } from './studio/previewFollowRegistry';
import QrPage from '@/features/qr/QrPage';
import StudioSections from './studio/StudioSections';
import { studioTabForSection } from './studio/studioNavigation';
import EventWelcomeHubPage from '@/features/welcome/EventWelcomeHubPage';
import { welcomeApi } from '@/features/qr/api/welcomeApi';
import { memoryApi } from '@/features/memories/api/memoryApi';
import { qrApi } from '@/features/qr/api/qrApi';
import { guestService } from '@/features/guests/api/guestApi';
import { useLanguageStore } from '@/stores/useLanguageStore';
import { TICKET_LAYOUTS, TICKET_FONTS, resolveTicketPalette } from '@/features/tickets/ticketCatalog';

vi.mock('@/features/qr/api/welcomeApi', () => ({
  welcomeApi: {
    getWelcomeQr: vi.fn(),
    regenerateWelcomeQr: vi.fn(),
    updateWelcomeSettings: vi.fn(),
    getPublicWelcomeHub: vi.fn(),
    lookupPublicSeat: vi.fn(),
    listPublicWishes: vi.fn(),
    submitPublicWish: vi.fn(),
  },
}));

vi.mock('@/features/memories/api/memoryApi', () => ({
  memoryApi: {
    listOwner: vi.fn(),
    listPhotographerPasses: vi.fn(),
    listPublic: vi.fn(),
    publicContentUrl: (slug, id, w) => `/api/v1/public/welcome/${slug}/memories/${id}/content?w=${w}`,
    uploadPublicGuest: vi.fn(),
  },
}));

vi.mock('@/features/qr/api/qrApi', () => ({
  qrApi: {
    getInvitationQr: vi.fn(),
    getGuestQr: vi.fn(),
    downloadQrPng: vi.fn(),
  },
}));

vi.mock('@/features/guests/api/guestApi', () => ({
  guestService: {
    listByInvitation: vi.fn(),
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  welcomeApi.lookupPublicSeat.mockReset();
  welcomeApi.listPublicWishes.mockReset();
});

beforeEach(() => {
  useLanguageStore.setState({ lang: 'en' });
  qrApi.getInvitationQr.mockResolvedValue({
    title: 'Dara & Sokha Wedding',
    qrCodeDataUri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf4sAAAAASUVORK5CYII=',
    invitationUrl: 'https://koupreng.app/i/dara-sokha',
  });
  qrApi.getGuestQr.mockResolvedValue({
    title: 'Dara & Sokha Wedding',
    guestName: 'Sophea Chan',
    tokenType: 'GUEST',
    qrCodeDataUri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf4sAAAAASUVORK5CYII=',
    invitationUrl: 'https://koupreng.app/i/dara-sokha?token=guest-tok',
  });
  guestService.listByInvitation.mockResolvedValue([
    { id: 11, guestName: 'Sophea Chan', tableName: 'VIP 1' },
  ]);
  welcomeApi.getWelcomeQr.mockResolvedValue({
    invitationId: 77,
    slug: 'dara-sokha',
    welcomeUrl: 'https://koupreng.app/welcome/dara-sokha?w=welcome-secret',
    qrCodeDataUri: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf4sAAAAASUVORK5CYII=',
    tokenType: 'WELCOME',
    status: 'ACTIVE',
    seatLookupMode: 'VERIFIED',
    memoriesEnabled: true,
    guestUploadsEnabled: false,
    autoApprovePhotographer: true,
  });
  memoryApi.listOwner.mockResolvedValue({ items: [], counts: { approved: 0, pending: 0, rejected: 0 } });
  memoryApi.listPhotographerPasses.mockResolvedValue([]);
  welcomeApi.listPublicWishes.mockResolvedValue([]);
});

describe('KOUPRENG V6.1 Studio & Guest Experience', () => {
  it('provides at least 40 unique original SVG food & drink icons', () => {
    expect(FOOD_ICON_CATALOG.length).toBeGreaterThanOrEqual(40);
    const ids = new Set(FOOD_ICON_CATALOG.map((i) => i.id));
    expect(ids.size).toBe(FOOD_ICON_CATALOG.length);
    const geometries = new Set();
    for (const icon of FOOD_ICON_CATALOG) {
      expect(icon.km).toBeTruthy();
      expect(icon.en).toBeTruthy();
      const { container, unmount } = render(<FoodDrinkIcon iconKey={icon.id} />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
      geometries.add(svg.innerHTML);
      unmount();
    }
    expect(geometries.size).toBe(ids.size);
  });

  it('adds dishes and selects custom icons inside EventMenuEditor', () => {
    const onChange = vi.fn();
    render(<EventMenuEditor value={{ enabled: true, items: [] }} onChange={onChange} english />);
    fireEvent.click(screen.getByRole('button', { name: /Insert Khmer banquet starter/i }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: true,
        items: expect.arrayContaining([
          expect.objectContaining({ nameEn: 'Traditional Fish Amok', iconKey: 'fish-amok' }),
        ]),
      })
    );
  });

  it('hides menu when disabled or empty and renders immediately before RSVP when enabled', () => {
    const { container: emptyView } = render(
      <InvitationMenuSection content={{ eventMenuV1: { enabled: true, items: [] } }} english />
    );
    expect(emptyView.firstChild).toBeNull();

    const menuData = {
      enabled: true,
      titleKm: 'មុខម្ហូបមង្គល',
      titleEn: 'Wedding Banquet Menu',
      items: [
        { id: 'd1', category: 'cambodian', iconKey: 'fish-amok', nameKm: 'អាម៉ុកត្រី', nameEn: 'Fish Amok', enabled: true },
      ],
    };

    for (const Layout of [DefaultTemplateLayout, SilkHeritageLayout, EngagementEleganceLayout]) {
      const { container, unmount } = render(
        <MemoryRouter>
          <Layout
            preview
            tpl={{
              title: 'Sample Event',
              groom: 'Dara',
              bride: 'Sokha',
              languageMode: 'EN',
              hasOpened: true,
              enabledSections: { rsvp: true, schedule: false, gallery: false },
              eventMenuV1: menuData,
            }}
            content={{
              title: 'Sample Event',
              groom: 'Dara',
              bride: 'Sokha',
              languageMode: 'EN',
              enabledSections: { rsvp: true, schedule: false, gallery: false },
              eventMenuV1: menuData,
            }}
          />
        </MemoryRouter>
      );
      const html = container.innerHTML;
      const menuIndex = html.indexOf('kp-menu-section');
      const rsvpIndex = html.search(/<(?:div|section)[^>]*(?:rsvp-container-root|id="sh-rsvp"|id="ee-rsvp")/);
      expect(menuIndex).toBeGreaterThan(-1);
      expect(rsvpIndex).toBeGreaterThan(menuIndex);
      expect(container.textContent).toContain('Fish Amok');
      unmount();
    }
  });

  it('resolves contextual live preview targets including menu and schedule ceremony items', () => {
    expect(getPreviewFollowMeta('cover').requiresOpenGate).toBe(false);
    expect(getPreviewFollowMeta('menu').requiresOpenGate).toBe(true);
    expect(getPreviewFollowMeta('schedule').previewSection).toBe('schedule');

    const doc = document.implementation.createHTMLDocument('preview');
    const row = doc.createElement('li');
    row.setAttribute('data-program-item-id', 'ceremony-42');
    doc.body.appendChild(row);
    expect(findPreviewTargetElement(doc, 'schedule', 'ceremony-42')).toBe(row);

    const qrAnchor = doc.createElement('section');
    qrAnchor.setAttribute('data-preview-section', 'ticketsQr');
    const rsvpAnchor = doc.createElement('div');
    rsvpAnchor.setAttribute('data-tx-section', 'rsvp');
    doc.body.append(rsvpAnchor, qrAnchor);
    expect(findPreviewTargetElement(doc, 'ticketsQr')).toBe(qrAnchor);

    const groomEl = doc.createElement('div');
    groomEl.className = 'tx-couple__person--groom';
    const posterEl = doc.createElement('img');
    posterEl.className = 'rg-video-poster';
    doc.body.append(groomEl, posterEl);
    expect(findPreviewTargetElement(doc, 'eventInfo', null, null, 'groomName')).toBe(groomEl);
    expect(findPreviewTargetElement(doc, 'preWeddingVideo', null, null, 'poster')).toBe(posterEl);
    expect(getPreviewFollowMeta('preWeddingVideo', 'poster').requiresOpenGate).toBe(false);
  });

  it('supports luxury Khmer digital ticket styles & 5 font presets', () => {
    expect(TICKET_LAYOUTS.length).toBeGreaterThanOrEqual(7);
    expect(TICKET_FONTS.length).toBeGreaterThanOrEqual(5);
    expect(resolveTicketPalette({ layout: 'CELESTIAL' }).darkSurface).toBe(false);
    expect(resolveTicketPalette({ layout: 'PKA_HERITAGE' }).paper).toBe('#ffffff');
  });

  it('separates all 3 QR purposes cleanly inside QrPage', async () => {
    render(
      <MemoryRouter initialEntries={['/app/events/77/qr']}>
        <Routes>
          <Route path="/app/events/:eventId/qr" element={<QrPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('tab', { name: /1\. Public Invitation QR/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /2\. Guest Ticket & Check-in QR/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /3\. Event Welcome QR & Memories/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /3\. Event Welcome QR & Memories/i }));
    expect(await screen.findByRole('button', { name: /Download PNG/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download SVG/i })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Entrance QR active/i })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Smart Khmer Name Search/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Verified Lookup/i })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Disabled Public Lookup/i })).toBeInTheDocument();
  });

  it('supports smart Khmer partial-name search, selection, unassigned state, and wishes on EventWelcomeHubPage', async () => {
    useLanguageStore.setState({ lang: 'km' });
    welcomeApi.getPublicWelcomeHub.mockResolvedValue({
      slug: 'dara-sokha',
      title: 'ពិធីមង្គលការ ដារ៉ា និង សុខា',
      groomName: 'ដារ៉ា',
      brideName: 'សុខា',
      eventDate: '2026-12-25',
      venueName: 'ភោជនីយដ្ឋាន ជ្រោយចង្វារ',
      languageMode: 'KH',
      seatLookupMode: 'NAME_ONLY',
      memoriesEnabled: false,
      guestUploadsEnabled: false,
      contentJson: JSON.stringify({
        eventMenuV1: { enabled: false, items: [] },
      }),
    });
    welcomeApi.listPublicWishes.mockResolvedValue([
      { guestName: 'មិត្តភក្តិ', message: 'ជូនពរគូស្វាមីភរិយាថ្មី!', respondedAt: '2026-12-20T10:00:00Z' },
    ]);
    welcomeApi.lookupPublicSeat
      .mockResolvedValueOnce({
        status: 'CANDIDATES',
        seatLookupMode: 'NAME_ONLY',
        candidates: [
          { candidateId: null, candidateRef: 'ref-rana', displayName: 'សុខ រ៉ាណា', verificationMethod: 'NONE', hint: null },
          { candidateId: null, candidateRef: 'ref-ravi', displayName: 'ហេង រ៉ាវី', verificationMethod: 'NONE', hint: null },
        ],
      })
      .mockResolvedValueOnce({
        status: 'MATCHED',
        seatLookupMode: 'NAME_ONLY',
        match: {
          guestDisplayName: 'សុខ រ៉ាណា',
          assigned: false,
          tableId: null,
          tableName: null,
          tableLabel: null,
          seatLabel: null,
        },
      });

    render(
      <MemoryRouter initialEntries={['/welcome/dara-sokha?w=welcome-tok']}>
        <Routes>
          <Route path="/welcome/:slug" element={<EventWelcomeHubPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('ពិធីមង្គលការ ដារ៉ា និង សុខា')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Event Menu/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /ពាក្យជូនពរ/ }));
    expect(await screen.findByText(/ជូនពរគូស្វាមីភរិយាថ្មី/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /កន្លែងអង្គុយ/ }));

    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'រ៉ា' } });

    expect(await screen.findByText('សុខ រ៉ាណា', {}, { timeout: 2500 })).toBeInTheDocument();
    expect(screen.getByText('ហេង រ៉ាវី')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /សុខ រ៉ាណា/ }));
    expect(welcomeApi.lookupPublicSeat).toHaveBeenLastCalledWith('dara-sokha', {
      welcomeToken: 'welcome-tok',
      candidateRef: 'ref-rana',
    });
    expect(await screen.findByText(/មិនទាន់មានការរៀបចំតុសម្រាប់.*នៅឡើយទេ/)).toBeInTheDocument();
  });

  it('renders EventWelcomeHubPage with verified seat lookup, highlighted floor plan, menu, and approved memories', async () => {
    welcomeApi.getPublicWelcomeHub.mockResolvedValue({
      slug: 'dara-sokha',
      title: 'Dara & Sokha Wedding',
      groomName: 'Dara',
      brideName: 'Sokha',
      eventDate: '2026-12-25',
      venueName: 'Chroy Changvar Hall',
      languageMode: 'EN',
      seatLookupMode: 'VERIFIED',
      memoriesEnabled: true,
      guestUploadsEnabled: false,
      contentJson: JSON.stringify({
        schedule: [{ id: 's1', time: '17:00', title: 'ទទួលភ្ញៀវ', titleEn: 'Evening Banquet', enabled: true }],
        eventMenuV1: {
          enabled: true,
          items: [{ id: 'm1', category: 'cambodian', iconKey: 'fish-amok', nameKm: 'អាម៉ុក', nameEn: 'Fish Amok', enabled: true }],
        },
      }),
    });
    memoryApi.listPublic.mockResolvedValue({
      items: [{ id: 9, uploaderName: 'Photographer', caption: 'Morning arrival', moderationStatus: 'APPROVED' }],
    });
    welcomeApi.lookupPublicSeat
      .mockResolvedValueOnce({
        status: 'VERIFICATION_FAILED',
        seatLookupMode: 'VERIFIED',
        candidates: [],
      })
      .mockResolvedValueOnce({
        status: 'MATCHED',
        seatLookupMode: 'VERIFIED',
        match: {
          guestDisplayName: 'Sophea Chan',
          assigned: true,
          tableId: 2,
          tableName: 'Lotus 02',
          tableLabel: 'VIP 2',
          seatLabel: 'A1',
          seatCount: 2,
          directionEn: 'Front hall, right side near the main stage.',
        },
        floorPlan: {
          tables: [
            { tableId: 1, tableName: 'Lotus 01', tableLabel: 'T1', x: 20, y: 30 },
            { tableId: 2, tableName: 'Lotus 02', tableLabel: 'VIP 2', x: 70, y: 30 },
          ],
        },
      });

    render(
      <MemoryRouter initialEntries={['/welcome/dara-sokha?w=welcome-tok']}>
        <Routes>
          <Route path="/welcome/:slug" element={<EventWelcomeHubPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Dara & Sokha Wedding')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Food & Drinks/i }));
    expect(await screen.findByText('Fish Amok')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Memories/i }));
    expect(await screen.findByRole('button', { name: 'Morning arrival' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Your Seat/i }));

    fireEvent.change(screen.getByLabelText(/Full guest name/i), { target: { value: 'Sophea Chan' } });
    const proof = screen.getByLabelText(/Phone last 4 digits or invitation code/i);
    fireEvent.change(proof, { target: { value: '0000' } });
    fireEvent.click(screen.getByRole('button', { name: /Find My Seat/i }));
    expect(await screen.findByText(/Please verify your exact invitation name/i)).toBeInTheDocument();
    expect(screen.queryByText(/VIP 2/)).not.toBeInTheDocument();
    fireEvent.change(proof, { target: { value: '7788' } });
    fireEvent.click(screen.getByRole('button', { name: /Find My Seat/i }));
    expect(welcomeApi.lookupPublicSeat).toHaveBeenLastCalledWith('dara-sokha', {
      welcomeToken: 'welcome-tok', query: 'Sophea Chan', verificationCode: '7788',
    });

    expect(await screen.findByText(/VIP 2/)).toBeInTheDocument();
    expect(screen.getAllByText(/A1/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('group', { name: /Floor plan view controls/i })).toBeInTheDocument();
  });

  it('keeps continuous-scroll Studio sections visible without tab-hiding and supports dark-mode semantic tokens', () => {
    const studioSource = readFileSync(resolve(process.cwd(), 'src/features/invitations/InvitationForm.jsx'), 'utf8');
    const studioCss = readFileSync(resolve(process.cwd(), 'src/features/invitations/studio/InvitationStudio.css'), 'utf8');
    const chromeCss = readFileSync(resolve(process.cwd(), 'src/features/invitations/studio/StudioChrome.css'), 'utf8');

    expect(studioSource).toContain('studio-flat-group');
    expect(studioSource).toContain('IntersectionObserver');
    expect(studioSource).not.toMatch(/className="studio-flat-group"[^>]*\bhidden\b/);

    expect(studioCss).toContain('[data-color-mode="dark"]');
    expect(studioCss).toContain('color-scheme: dark');
    expect(studioCss).toContain('--ui-theme-');
    expect(chromeCss).toContain('[data-color-mode="dark"]');

    expect(studioTabForSection('menu').id).toBe('guestExperience');
    const onChange = vi.fn();
    render(<StudioSections sections={['event', 'schedule', 'venue', 'menu', 'rsvp']} active="menu" onChange={onChange} english />);
    expect(screen.getByRole('button', { name: /Guest Experience/i })).toHaveAttribute('aria-current', 'page');
  });
});
