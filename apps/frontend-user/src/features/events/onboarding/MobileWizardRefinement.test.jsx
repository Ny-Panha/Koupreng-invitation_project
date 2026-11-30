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
  supportedLanguages: ["KH", "EN", "BOTH"],
};

function renderWizard() {
  return render(
    <MemoryRouter initialEntries={["/app/events/new"]}>
      <Routes>
        <Route path="/app/events/new" element={<EventCreatePage />} />
        <Route path="/app/events/:eventId" element={<p>Saved workspace</p>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  useLanguageStore.setState({ lang: "en" });
  api.get.mockResolvedValue({ data: [{ template, styleMatch: true }] });
  templateCatalogService.list.mockResolvedValue([template]);
  subscriptionService.current.mockResolvedValue(null);
  paymentService.templateAccess.mockResolvedValue({ hasAccess: false });
  invitationService.create.mockResolvedValue({ id: 104 });
});

afterEach(cleanup);

describe('shared desktop and mobile wizard navigation', () => {
  it('provides one navigation controller with a partial draft action on the first step', () => {
    renderWizard();
    expect(screen.getByRole('button',{name:'Back',exact:true})).toBeDisabled();
    expect(screen.getByRole('button',{name:'Save draft',exact:true})).toBeEnabled();
    expect(screen.getAllByRole('button',{name:'Next',exact:true})).toHaveLength(1);
  });
  it('moves focus into the new step and restores the previous values on Back', () => {
    renderWizard();
    fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));
    expect(document.getElementById('step-2-details')).toHaveFocus();
    fireEvent.change(screen.getByLabelText(/Event title/), {target:{value:'Keep this event'}});
    fireEvent.click(screen.getByRole('button',{name:'Back',exact:true}));
    expect(document.getElementById('step-1-type')).toHaveFocus();
    fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));
    expect(screen.getByLabelText(/Event title/)).toHaveValue('Keep this event');
  });
  it('never exposes wedding participant fields for birthday information', () => {
    renderWizard(); fireEvent.click(screen.getByRole('button',{name:'Birthday',exact:true}));
    fireEvent.click(screen.getByRole('button',{name:'Next',exact:true}));
    expect(screen.getByLabelText(/Celebrant name/)).toBeVisible();
    expect(screen.queryByLabelText(/Groom name/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Bride name/)).not.toBeInTheDocument();
  });
});
