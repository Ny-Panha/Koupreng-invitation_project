import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/shared/api/httpClient";
import { invitationService } from "@/features/invitations/api/invitationApi";
import { templateCatalogService } from "@/features/templates/api/templateCatalogApi";
import subscriptionService from "@/features/subscriptions/subscriptionService";
import { paymentService } from "@/features/payments/paymentService";
import { useLanguageStore } from "@/stores/useLanguageStore";
import EventCreatePage from "./EventCreatePage";

vi.mock("@/shared/api/httpClient", () => ({ api: { get: vi.fn() } }));
vi.mock("@/features/invitations/api/invitationApi", () => ({ invitationService: { create: vi.fn() } }));
vi.mock("@/features/templates/api/templateCatalogApi", () => ({ templateCatalogService: { list: vi.fn() } }));
vi.mock("@/features/subscriptions/subscriptionService", () => ({ default: { current: vi.fn() } }));
vi.mock("@/features/payments/paymentService", () => ({ paymentService: { templateAccess: vi.fn() } }));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: 7 } }) }));

const template = {
  id: 30,
  name: "Event Essential",
  code: "event-essential",
  category: "MINIMALIST",
  thumbnailUrl: "/templates/event-essential.svg",
  price: 0,
  currency: "USD",
  supportedEventTypes: ["WEDDING", "ENGAGEMENT", "BIRTHDAY", "ANNIVERSARY", "CORPORATE", "OTHER"],
  supportedLanguages: ["KH", "EN", "BOTH"]
};

const recommendations = [{ template, styleMatch: true }];

const fill = (name, value) => {
  const input = document.querySelector(`[name="${name}"]`);
  if (input) fireEvent.change(input, { target: { value } });
};

function renderWizard(path = "/app/events/new") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/app/events/new" element={<EventCreatePage />} />
        <Route path="/app/events/:eventId" element={<p>Exact saved workspace</p>} />
        <Route path="/app/events/:eventId/invitation" element={<><p>Exact saved workspace</p><p>Guided invitation studio</p></>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  useLanguageStore.setState({ lang: "en" });
  api.get.mockResolvedValue({ data: recommendations });
  templateCatalogService.list.mockResolvedValue([template]);
  subscriptionService.current.mockResolvedValue(null);
  paymentService.templateAccess.mockResolvedValue({ hasAccess: false });
  invitationService.create.mockResolvedValue({ id: 104 });
});

afterEach(cleanup);

describe('five-step event wizard', () => {
  const next = () => fireEvent.click(screen.getByRole('button', { name:'Next',exact:true }));
  async function start() {
    URL.createObjectURL = vi.fn(() => 'blob:fixture'); URL.revokeObjectURL = vi.fn();
    renderWizard();
    expect(screen.getByRole('button', { name: 'Event Type' })).toHaveAttribute('aria-current', 'step');
  }
  function information() {
    fill('title','Koupreng Royal Wedding'); fill('groomName','Visal'); fill('brideName','Sophea');
    fireEvent.change(document.getElementById('event-photo-input'), {target:{files:[new File(['fixture'],'photo.jpg',{type:'image/jpeg'})]}});
  }
  it('exposes five labeled steps and only one active form', async () => {
    await start();
    expect(screen.getByRole('navigation',{name:'Event creation steps'}).querySelectorAll('button')).toHaveLength(5);
    expect(screen.queryByRole('textbox',{name:/Event title/})).not.toBeInTheDocument();
    expect(screen.getByRole('button',{name:'Event Type'})).toHaveAttribute('aria-current','step');
  });
  it('gates information, then separates schedule and design before review', async () => {
    await start(); next(); next();
    expect(screen.getByLabelText(/Event title/)).toHaveFocus();
    information(); next();
    expect(screen.getByLabelText(/Event date/)).toBeVisible();
    expect(screen.queryByRole('textbox',{name:/Event title/})).not.toBeInTheDocument();
    fill('eventDate','2026-12-20'); fill('eventTime','17:00'); fill('venueName','Sokha Hotel'); next();
    fireEvent.click(await screen.findByRole('button',{name:/^(?:Select|Selected) Event Essential$/})); next();
    expect(screen.getByRole('heading',{name:'Review and create your event'})).toBeVisible();
    expect(screen.getByText('Visal & Sophea')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Review & Create' })).toHaveAttribute('aria-current', 'step');
  });
  it('keeps completed information when navigating backwards', async () => {
    await start(); next(); information();
    fireEvent.click(screen.getByRole('button',{name:'Back',exact:true})); next();
    expect(screen.getByLabelText(/Event title/)).toHaveValue('Koupreng Royal Wedding');
    expect(screen.getByLabelText(/Bride name/)).toHaveValue('Sophea');
  });
  it('restores the current step, warns about dropped file previews, and still advances when couple portrait is optional', async () => {
    await start(); next(); information();
    cleanup(); renderWizard();
    expect(screen.getByLabelText(/Event title/)).toHaveValue('Koupreng Royal Wedding');
    expect(screen.getByText(/Photos are not stored/)).toBeVisible();
    next(); expect(screen.getByRole('button', { name: /Schedule & Venue/ })).toHaveAttribute('aria-current', 'step');
  });
  it('guides a restored review back to its missing cover and preserves previously entered details', () => {
    sessionStorage.setItem('koupreng.onboarding.7', JSON.stringify({
      currentStep: 5,
      form: { title: 'Koupreng Royal Wedding', groomName: 'Visal', brideName: 'Sophea', eventDate: '2026-12-20', venueName: 'Garden House' },
    }));
    renderWizard();
    expect(screen.getByRole('button', { name: 'Review & Create' })).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText(/Photos are not stored/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Select cover photo' }));
    expect(screen.getByRole('button', { name: 'Event Essentials' })).toHaveAttribute('aria-current', 'step');
    expect(document.getElementById('event-photo-picker')).toHaveFocus();
    const title = screen.getByLabelText(/Event title/);
    expect(title).toHaveValue('Koupreng Royal Wedding');
    expect(screen.getByText(/Photos are not stored/)).toBeVisible();
    const primaryAction = screen.getByRole('button', { name: 'Next', exact: true });
    expect(primaryAction).toHaveAttribute('type', 'submit');
    expect(primaryAction).toHaveAttribute('form', title.closest('form').id);
    expect(invitationService.create).not.toHaveBeenCalled();
  });
});
