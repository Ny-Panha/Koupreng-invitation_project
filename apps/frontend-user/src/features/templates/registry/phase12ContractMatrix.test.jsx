import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import process from 'node:process';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TEMPLATES } from '../data/templatesData';
import { templateCapabilities } from './templateCapabilities';
import { templateRegistry } from './templateRegistry';
import { publicInvitationToDraft } from '../../wedding-builder/utils/invitationDraftAdapter';
import { draftToTemplate } from '../../wedding-builder/utils/draftToTemplate';
import TemplateExperience from '../experience/TemplateExperience';
import { createMapPreset } from '../shared/mapPresets';

const rows = [], presentations = [...TEMPLATES, { id: 'event-essential', code: 'event-essential' }];
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
afterAll(() => {
  if (process.env.PHASE12_WRITE_MATRIX !== 'true') return;
  const output = process.env.PHASE12_MATRIX_PATH || '../../docs/phase12/evidence/studio-template-locales-matrix.json';
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, JSON.stringify({
    source: 'Current TEMPLATES, templateRegistry and templateCapabilities, rendered by Vitest through the public adapter. These are not HTTP journeys.',
    registryKeys: Object.keys(templateRegistry), presentations: presentations.map(template => ({ code: template.code || template.id, capabilities: templateCapabilities(template) })),
    stages: ['studioInput', 'livePreview', 'saveApi', 'persistence', 'reload', 'publish', 'publicResponse', 'publicRenderer', 'guestLocaleSwitch', 'identity'], rows,
  }, null, 2) + '\n');
});
it.each(presentations.flatMap(template => ['KH', 'EN'].map(languageMode => ({ template, languageMode }))))('Phase 12 current catalogue contract $template.id / $languageMode', async ({ template, languageMode }) => {
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {}); vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const code = template.code || template.id, capabilities = templateCapabilities(template);
  const content = { title: 'Authored celebration', groomName: 'Fictional first partner', brideName: 'Fictional second partner', hostName: 'Fictional first partner',
    messageText: 'Our authored invitation wording', venueName: 'Fictional venue name', venueAddress: 'Fictional venue address',
    thankYouTitle: 'Authored closing', thankYouText: 'Our authored closing wording', apologyText: '', showStory: false,
    coupleMonogram: { version: 1, enabled: true, text: 'A & B', color: '#996633', motif: 'petals', layout: 'oval', size: 100 }, coupleLayout: 'bride-left',
    familyGroupsV1: [{ side: 'groom', label: { km: 'Family', en: 'Family' }, members: [{ id: 'host', name: { km: 'Fictional guardian', en: 'Fictional guardian' }, honorific: { km: '', en: '' }, relationship: { km: '', en: '' } }] }],
    illustratedMap: { version: 1, enabled: true, aspectRatio: 'landscape', theme: 'ivory', description: { km: 'Our route schematic', en: 'Our route schematic' }, nodes: createMapPreset('landmarks') },
    programDays: [{ id: 'one', date: '2027-01-10', title: 'Our program day', titleEn: 'Our program day' }],
    schedule: [{ id: 'stable', dayId: 'one', title: 'Our authored ceremony', titleEn: 'Our authored ceremony', iconKey: 'offering', time: '17:30' }], photos: [],
  };
  const draft = publicInvitationToDraft({ id: 101, templateCode: code, title: content.title, groomName: content.groomName, brideName: content.brideName, hostName: content.hostName, languageMode, eventType: code === 'event-essential' ? 'BIRTHDAY' : 'WEDDING', contentJson: JSON.stringify(content), enabledSections: JSON.stringify({ rsvp: false, countdown: false, gallery: false, story: false, map: true, schedule: true }) });
  const { tpl } = draftToTemplate(draft);
  const { container } = render(<MemoryRouter><TemplateExperience tpl={tpl} preview showActions={false} showBreadcrumb={false} /></MemoryRouter>);
  await waitFor(() => expect(container.textContent).toContain('Fictional first partner'), { timeout: 5000 });
  let invitationWording = container.textContent.includes(content.messageText);
  if (code === 'khmer-floral-gold') {
    // Floral presents the authored greeting in its standalone welcome scene.
    const welcome = render(<MemoryRouter><TemplateExperience tpl={tpl} preview previewStartClosed showActions={false} showBreadcrumb={false} /></MemoryRouter>);
    fireEvent.click(welcome.container.querySelector('.kfg-open'));
    await waitFor(() => expect(welcome.container.textContent).toContain(content.messageText), { timeout: 5000 });
    invitationWording = welcome.container.textContent.includes(content.messageText);
    welcome.unmount();
  }
  const probes = {
    coupleNames: [true, container.textContent.includes(content.groomName) && (code === 'event-essential' || container.textContent.includes(content.brideName))],
    familyGroups: [capabilities.familyLayout, !!container.querySelector('.kp-family-names')],
    monogram: [capabilities.monogram, !!container.querySelector('.kp-monogram')],
    illustratedMap: [capabilities.illustratedMap, !!container.querySelector('.kp-illustrated-map')],
    program: [capabilities.schedule, container.textContent.includes('Our authored ceremony')],
    invitationWording: [true, invitationWording],
    venue: [true, container.textContent.includes(content.venueName)],
  };
  for (const [field, [supported, rendered]] of Object.entries(probes)) {
    if (supported) await waitFor(() => expect(rendered, `${code}/${languageMode}/${field}`).toBe(true));
  }
  const fields = ['coupleNames', 'familyGroups', 'monogram', 'invitationWording', 'formalGreeting', 'apologyClosing', 'story', 'program', 'programDatesTimezone', 'saveTheDate', 'countdown', 'calendar', 'venue', 'directions', 'mapImage', 'illustratedMap', 'gallery', 'couplePhoto', 'music', 'preWeddingFilm', 'ticketQr', 'guestPersonalization', 'sectionVisibilityOrder', 'themeTypography'];
  rows.push({ code, languageMode, fields: Object.fromEntries(fields.map(field => [field, Object.fromEntries(['studioInput', 'livePreview', 'saveApi', 'persistence', 'reload', 'publish', 'publicResponse', 'publicRenderer', 'guestLocaleSwitch', 'identity'].map(stage => [stage,
    probes[field]?.[0] === false ? 'UNSUPPORTED_BY_DESIGN' : stage === 'publicRenderer' && probes[field] ? probes[field][1] ? 'SUPPORTED_VERIFIED' : 'SUPPORTED_DEFECT' : 'NOT_TESTED',
  ]))])) });
});

it.each(presentations.flatMap(template => ['KH', 'EN'].map(languageMode => ({ template, languageMode }))))(
  'published menu precedes the RSVP slot for $template.id / $languageMode',
  async ({ template, languageMode }) => {
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const code = template.code || template.id;
    const draft = publicInvitationToDraft({
      id: 101,
      templateCode: code,
      title: 'Sample event',
      groomName: 'Fictional first partner',
      brideName: 'Fictional second partner',
      hostName: 'Fictional host',
      eventType: code === 'event-essential' ? 'BIRTHDAY' : 'WEDDING',
      languageMode,
      contentJson: JSON.stringify({
        eventMenuV1: { enabled: true, items: [
          { id: 'shown', nameKm: 'Fish Amok KH', nameEn: 'Fish Amok EN', iconKey: 'fish-amok' },
          { id: 'hidden', nameEn: 'Hidden dish', enabled: false },
        ] },
      }),
      enabledSections: JSON.stringify({ rsvp: true }),
    });
    const { tpl } = draftToTemplate(draft);
    const { container } = render(<MemoryRouter>
      <TemplateExperience tpl={tpl} preview showActions={false} showBreadcrumb={false}>
        <div data-testid="matrix-rsvp">Sample RSVP</div>
      </TemplateExperience>
    </MemoryRouter>);
    await waitFor(() => expect(container.querySelectorAll('.kp-menu-section')).toHaveLength(1), { timeout: 5000 });
    const menu = container.querySelector('.kp-menu-section');
    expect(menu.textContent).toContain(languageMode === 'EN' ? 'Fish Amok EN' : 'Fish Amok KH');
    expect(menu.textContent).not.toContain('Hidden dish');
    if (code === 'bliss-editorial-wedding') {
      // This layout mounts its RSVP form in a dialog outside the template root.
      fireEvent.click(screen.getAllByRole('button', { name: /^RSVP$/i })[0]);
    }
    const rsvp = await screen.findByTestId('matrix-rsvp');
    expect(menu.compareDocumentPosition(rsvp) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
);
