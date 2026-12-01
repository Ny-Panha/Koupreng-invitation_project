import FeedbackHost from "@/shared/feedback/FeedbackHost";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BrowserRouter, MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InvitationForm from "./InvitationForm";
import LivePhoneSimulator from "./LivePhoneSimulator";
import {
  getAllTemplates,
  getTemplateById,
  getTemplatePreset,
  getCatalogVersion,
  registerDynamicTemplates,
} from "../templates/data/templatesData";

// The catalog is fetched over HTTP in the real app. Mocking the service module
// lets these tests drive the exact moment the backend response lands.
vi.mock("../templates/api/templateCatalogApi", () => ({
  templateCatalogService: { list: vi.fn() },
}));

vi.mock("@/features/invitations/api/invitationApi", () => ({
  invitationService: {
    create: vi.fn().mockResolvedValue({ id: 101, slug: "test-slug" }),
    update: vi.fn().mockResolvedValue({ id: 101, slug: "test-slug" }),
    get: vi.fn().mockResolvedValue({}),
    publish: vi.fn().mockResolvedValue({ id: 101, slug: "test-slug", status: "PUBLISHED" }),
    unpublish: vi.fn().mockResolvedValue({ id: 101, slug: "test-slug", status: "DRAFT" }),
  },
}));

vi.mock("@/features/invitations/api/mediaApi", () => ({
  mediaService: {
    uploadCover: vi.fn().mockResolvedValue({ fileUrl: "https://example.com/uploaded.jpg" }),
    uploadGallery: vi.fn().mockResolvedValue([]),
    list: vi.fn().mockResolvedValue([]),
  },
}));

import { templateCatalogService } from "../templates/api/templateCatalogApi";
import { invitationService } from "./api/invitationApi";

beforeEach(() => {
  localStorage.clear();
  registerDynamicTemplates([{ id: 4, code: "khmer-celestial", status: "ACTIVE" }, { id: 5, code: "silk-heritage", status: "ACTIVE" }]);
  templateCatalogService.list.mockReset();
  // Model the real public contract; an authoritative empty catalog cannot authorize saving.
  templateCatalogService.list.mockImplementation(async () => getAllTemplates().length ? getAllTemplates() : [
    { id: 4, code: "khmer-celestial", status: "ACTIVE", price: 0, currency: "USD", premium: false },
    { id: 5, code: "silk-heritage", status: "ACTIVE", price: 0, currency: "USD", premium: false },
  ]);
});

afterEach(() => {
  cleanup();
});

describe("Dynamic Templates & Presets", () => {
    it("correctly extracts presets for Emerald Luxe", () => {
        const tpl = getTemplateById("emerald-canva-luxe-wedding");
        expect(tpl).toBeDefined();
        const preset = getTemplatePreset(tpl);
        expect(preset.openingStyle).toBe("curtain");
        expect(preset.frontColor).toBe("#13382c");
        expect(preset.bottomColor).toBe("#D4AF37");
    });

    it("registers dynamic templates created by admin in backend", () => {
        const mockAdminTemplate = {
            id: 999,
            code: "admin-ruby-custom", status: "ACTIVE",
            name: "Royal Ruby Custom (រាជវាំងត្បូងទទឹម)",
            thumbnailUrl: "/uploads/ruby-card.jpg",
            description: JSON.stringify({
                openingStyle: "curtain",
                primaryColor: "#8B1E2D",
                secondaryColor: "#D4AF37",
                invitationTitle: "មង្គលការរាជវាំងត្បូងទទឹម",
            }),
        };

        registerDynamicTemplates([mockAdminTemplate]);

        const resolved = getTemplateById("999");
        expect(resolved).toBeDefined();
        expect(resolved.name).toBe("Royal Ruby Custom (រាជវាំងត្បូងទទឹម)");

        const preset = getTemplatePreset(resolved);
        expect(preset.openingStyle).toBe("curtain");
        expect(preset.frontColor).toBe("#8B1E2D");
        expect(preset.bottomColor).toBe("#D4AF37");
    });
});

describe("InvitationForm render test", () => {
    it("applies wording to a legacy English-only invitation without forcing an incomplete Khmer version", async () => {
        invitationService.update.mockClear();
        const originalConfirm = window.confirm;
        window.confirm = vi.fn(() => true);
        const { container } = render(<MemoryRouter><FeedbackHost /><InvitationForm invitation={{ id: 101, templateCode: 'khmer-celestial', languageMode: 'EN', title: 'Legacy English event', status: 'DRAFT', storyText: 'Legacy English invitation' }} /></MemoryRouter>);
        const section = container.querySelector('[data-studio-section="invitation"]');
        fireEvent.change(section.querySelector('.studio-message-presets select'), { target: { value: 'welcome' } });
        fireEvent.click(section.querySelector('.studio-message-presets button'));
        await act(async () => fireEvent.click(document.querySelector('.k-confirm-btn-primary')));
        expect(section.querySelector('textarea')).toHaveValue('Welcome to our celebration. Thank you for sharing this special day with us.');
        await act(async () => container.querySelector('.pe-save-main-btn').click());
        await waitFor(() => expect(invitationService.update).toHaveBeenCalled());
        expect(JSON.parse(invitationService.update.mock.calls.at(-1)[1].contentJson)).not.toHaveProperty('localizedContentV1');
        window.confirm = originalConfirm;
    });
    it("keeps the two authored wording versions through language switching and saving", async () => {
        invitationService.update.mockClear();
        const { container } = render(<MemoryRouter><FeedbackHost /><InvitationForm invitation={{ id: 101, templateCode: 'khmer-celestial', title: 'Event', status: 'DRAFT', storyText: 'Khmer original', updatedAt: '2026-10-26T00:00:00Z' }} /></MemoryRouter>);
        const message = () => container.querySelector('[data-studio-section="invitation"] textarea');
        expect(message()).toHaveValue('Khmer original');
        fireEvent.click(container.querySelectorAll('.pe-lang-pill-btn')[1]);
        expect(message()).toHaveValue('');
        fireEvent.change(message(), { target: { value: 'English authored' } });
        fireEvent.click(container.querySelectorAll('.pe-lang-pill-btn')[0]);
        expect(message()).toHaveValue('Khmer original');
        await act(async () => container.querySelector('.pe-save-main-btn').click());
        await waitFor(() => expect(invitationService.update).toHaveBeenCalled());
        const content = JSON.parse(invitationService.update.mock.calls.at(-1)[1].contentJson);
        expect(content.localizedContentV1.en.messageText).toBe('English authored');
        expect(content.localizedContentV1.km.messageText).toBe('Khmer original');
        expect(content.messageText).toBe('Khmer original');
    });

    it.each(['2027-12-01', null])("preserves the canonical Settings RSVP deadline when Studio saves: %s", async rsvpDeadline => {
        invitationService.update.mockClear();
        const { container } = render(<MemoryRouter><FeedbackHost /><InvitationForm invitation={{ id: 101, templateId: 10, templateCode: "khmer-celestial", title: "Saved event", status: "DRAFT", rsvpDeadline, contentJson: JSON.stringify({ rsvp: { deadline: '2027-11-01' } }) }} /></MemoryRouter>);
        await act(async () => { container.querySelector(".pe-save-main-btn").click(); });
        await waitFor(() => expect(invitationService.update).toHaveBeenCalled());
        expect(invitationService.update.mock.calls.at(-1)[1].rsvpDeadline).toBe(rsvpDeadline);
    });
    it.each([
        { venueAddress: "Saved flat address" },
        { event: { venueAddress: "Saved nested address" } },
        { venue: { address: "Saved venue object address" } },
    ])("keeps stored address content editable and sends it to the canonical API field: %j", async content => {
        invitationService.update.mockClear();
        const address = content.venueAddress || content.event?.venueAddress || content.venue?.address;
        const { container } = render(<MemoryRouter><FeedbackHost /><InvitationForm invitation={{ id: 101, templateId: 10, templateCode: "khmer-celestial", title: "Saved event", status: "DRAFT", venueAddress: null, contentJson: JSON.stringify(content) }} /></MemoryRouter>);
        const input = container.querySelector('[name="venueAddress"]');
        expect(input).not.toBeNull();
        expect(input).toHaveValue(address);
        await act(async () => { container.querySelector(".pe-save-main-btn").click(); });
        await waitFor(() => expect(invitationService.update).toHaveBeenCalled());
        expect(invitationService.update.mock.calls.at(-1)[1].venueAddress).toBe(address);
    });
    it("keeps intentionally emptied collections empty after reopening and saving", async () => {
        invitationService.update.mockClear();
        const { container } = render(<MemoryRouter><FeedbackHost /><InvitationForm invitation={{ id: 101, templateId: 10, title: "Saved event", status: "DRAFT", designJson: JSON.stringify({ photos: [], dressColors: [] }), contentJson: JSON.stringify({ schedule: [], storyChapters: [], party: [], faq: [] }) }} /></MemoryRouter>);
        await act(async () => { container.querySelector(".pe-save-main-btn").click(); });
        await waitFor(() => expect(invitationService.update).toHaveBeenCalled());
        const payload = invitationService.update.mock.calls.at(-1)[1];
        const content = JSON.parse(payload.contentJson);
        expect(content.schedule).toEqual([]); expect(content.storyChapters).toEqual([]);
        expect(content.party).toEqual([]); expect(content.faq).toEqual([]);
        expect(JSON.parse(payload.designJson).photos.every(photo => !photo.url)).toBe(true);
    });
    it("prefills real backend event details before any customization JSON exists", () => {
        render(<MemoryRouter><FeedbackHost /><InvitationForm invitation={{ id: 101, templateId: 10, status: "DRAFT", title: "Our saved event", hostName: "Actual host", partnerName: "Actual partner", eventDate: "2027-01-12", venueName: "The Premier Center Sen Sok" }} /></MemoryRouter>);
        expect(screen.getByDisplayValue("Our saved event")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Actual host")).toBeInTheDocument();
        expect(screen.getByDisplayValue("Actual partner")).toBeInTheDocument();
        expect(screen.getByDisplayValue("The Premier Center Sen Sok")).toBeInTheDocument();
    });
    it("renders InvitationForm with form inputs and simulator", () => {
        const mockInvitation = {
            id: "wed-mu589vhe",
            templateId: "emerald-royal-luxe",
            title: "សិរីមង្គលស្នេហ៍អមតៈ (Emerald Royal Luxe)",
            groomName: "វណ្ណដា",
            brideName: "ស្រីពេជ្រ",
            eventDate: "2026-11-28",
            eventTime: "17:00",
            venueName: "The Premier Center Sen Sok",
            designJson: JSON.stringify({
                templateId: "emerald-royal-luxe",
                coverImage: "/facebook/all/03-card/cover-card.jpg",
            }),
            contentJson: JSON.stringify({
                title: "សិរីមង្គលស្នេហ៍អមតៈ (Emerald Royal Luxe)",
                groomName: "វណ្ណដា",
                brideName: "ស្រីពេជ្រ",
            }),
        };

        const { container } = render(
            <BrowserRouter>
                <InvitationForm invitation={mockInvitation} />
            </BrowserRouter>
        );

        expect(container).toBeInTheDocument();
        expect(screen.getByDisplayValue("វណ្ណដា")).toBeInTheDocument();
        expect(screen.getByDisplayValue("ស្រីពេជ្រ")).toBeInTheDocument();
    });

    it("correctly resolves dynamic admin emerald template with dedicated layout and colors", () => {
        const mockAdminTemplate = {
            id: 888,
            code: "admin-emerald-custom", status: "ACTIVE",
            name: "Emerald Luxury Admin Template",
            thumbnailUrl: "/uploads/emerald-card.jpg",
            description: JSON.stringify({
                presetId: "EMERALD_GREEN",
                openingStyle: "curtain",
                primaryColor: "#0F4C3A",
                secondaryColor: "#2D8A6E",
                invitationTitle: "មង្គលការត្បូងមរកត",
                groomName: "ច័ន្ទ តារា",
                brideName: "ស៊ូ លីនដា",
            }),
        };

        registerDynamicTemplates([mockAdminTemplate]);

        const resolved = getTemplateById("888");
        expect(resolved).toBeDefined();
        expect(resolved.presetId).toBe("EMERALD_GREEN");
        expect(resolved.primaryColor).toBe("#0F4C3A");
        expect(resolved.secondaryColor).toBe("#2D8A6E");
        expect(resolved.openingStyle).toBe("curtain");

        const preset = getTemplatePreset(resolved);
        expect(preset.frontColor).toBe("#0F4C3A");
        expect(preset.bottomColor).toBe("#2D8A6E");
        expect(preset.openingStyle).toBe("curtain");
        expect(preset.groom).toBe("ច័ន្ទ តារា");
        expect(preset.bride).toBe("ស៊ូ លីនដា");
    });
});

/**
 * P0 regression guard — Admin Template → User Editor synchronization.
 *
 * The catalog arrives asynchronously from GET /v1/templates, so the first render
 * of the editor resolves the Admin template ID against an EMPTY registry and
 * silently falls back to KEPT_TEMPLATE (Garden Royal Khmer, #f9af59 / khmer-royal).
 * Without a reactivity signal the Live Phone Simulator keeps that stale fallback
 * forever, because its useMemo depends only on `data`.
 */
const ADMIN_EMERALD_CATALOG_ROW = {
    id: 26, code: "admin-emerald", status: "ACTIVE",
    name: "Emerald Royal Luxe VIP",
    description: JSON.stringify({
        presetId: "EMERALD_GREEN",
        openingStyle: "curtain",
        primaryColor: "#0F4C3A",
        secondaryColor: "#2D8A6E",
        dressColors: ["#0F4C3A", "#D4AF37"],
    }),
};

const KEPT_TEMPLATE_NAME = "សួនរាជហង្សខ្មែរ";

describe("P0 — reactive catalog sync (no page reload needed)", () => {
    it("getCatalogVersion() increments so subscribers can detect a new catalog", () => {
        const before = getCatalogVersion();
        registerDynamicTemplates([ADMIN_EMERALD_CATALOG_ROW]);
        expect(getCatalogVersion()).toBeGreaterThan(before);
    });

    it("LivePhoneSimulator re-resolves the template when catalogVersion bumps but `data` does not", () => {
        // Stable object identity — the memo must NOT rely on `data` changing.
        const data = { templateId: "26" };

        // An unresolved backend ID must not show an unrelated template.
        registerDynamicTemplates([]);
        const { container, rerender } = render(
            <MemoryRouter>
                <LivePhoneSimulator data={data} catalogVersion={getCatalogVersion()} />
            </MemoryRouter>
        );
        expect(container.textContent).toContain("មិនអាចបើកគំរូបានទេ");
        expect(container.textContent).not.toContain(KEPT_TEMPLATE_NAME);

        // Backend /v1/templates response lands.
        registerDynamicTemplates([ADMIN_EMERALD_CATALOG_ROW]);

        // Same `data` reference, new catalogVersion → memo recomputes.
        rerender(
            <MemoryRouter>
                <LivePhoneSimulator data={data} catalogVersion={getCatalogVersion()} />
            </MemoryRouter>
        );
        expect(container.textContent).toContain("Emerald Royal Luxe VIP");
        expect(container.textContent).not.toContain(KEPT_TEMPLATE_NAME);
    });

    it("InvitationForm live preview updates once the async catalog fetch resolves", async () => {
        // Start from an empty catalog so templateId "26" cannot resolve yet.
        registerDynamicTemplates([]);

        let resolveCatalog;
        const pendingCatalog = new Promise((resolve) => { resolveCatalog = resolve; });
        templateCatalogService.list.mockReturnValue(pendingCatalog);

        const invitation = {
            id: "wed-p0-catalog-sync",
            templateId: "26",
            title: "P0 Sync Check",
            groomName: "វណ្ណដា",
            brideName: "ស្រីពេជ្រ",
            eventDate: "2026-11-28",
            eventTime: "17:00",
            venueName: "The Premier Center Sen Sok",
            designJson: JSON.stringify({ templateId: "26" }),
            contentJson: JSON.stringify({ groomName: "វណ្ណដា", brideName: "ស្រីពេជ្រ" }),
        };

        const { container } = render(
            <BrowserRouter>
                <InvitationForm invitation={invitation} />
            </BrowserRouter>
        );

        // Before the catalog lands, show recovery instead of Garden Royal.
        expect(container.textContent).toContain("មិនអាចបើកគំរូបានទេ");
        expect(container.textContent).not.toContain(KEPT_TEMPLATE_NAME);

        // Simulate the backend response arriving after mount.
        await act(async () => {
            resolveCatalog([ADMIN_EMERALD_CATALOG_ROW]);
        });

        await waitFor(() => {
            expect(container.textContent).toContain("Emerald Royal Luxe VIP");
        });
        expect(container.textContent).not.toContain(KEPT_TEMPLATE_NAME);
    });
});

describe("Saving draft with defaults", () => {
    it("saves draft without blocking toast when creating new draft with empty couple names", async () => {
        const emptyInvitation = {
            status: "DRAFT",
            templateId: null,
            title: "",
            groomName: "",
            brideName: "",
            eventDate: "",
        };

        render(
            <BrowserRouter>
                <InvitationForm invitation={emptyInvitation} />
            </BrowserRouter>
        );

        const saveButtons = screen.getAllByRole("button", { name: /រក្សាទុក/i });
        expect(saveButtons.length).toBeGreaterThan(0);

        await act(async () => {
            saveButtons[0].click();
        });

        expect(saveButtons[0]).toBeInTheDocument();
    });
});

describe("Khmer Celestial Cover Image Fields", () => {
    it("renders exactly 2 relevant cover fields for Khmer Celestial (hiding dead Front Cover field)", () => {
        const celestialInvitation = {
            id: "wed-celestial-test",
            templateId: "khmer-celestial",
            title: "Celestial Wedding",
            groomName: "វណ្ណដា",
            brideName: "ស្រីពេជ្រ",
        };

        render(
            <BrowserRouter>
                <InvitationForm invitation={celestialInvitation} />
            </BrowserRouter>
        );

        // 1. Dead front cover image field is hidden for this template
        expect(screen.queryAllByText(/រូបភាពក្របខាងមុខ/i)).toHaveLength(0);

        // 2. Field 1: Cover background (closed state)
        expect(screen.getAllByText(/ផ្ទៃខាងក្រោយគ្របមុខ \(ពេលមិនទាន់បើក\)/i).length).toBeGreaterThanOrEqual(1);

        // 3. Field 2: Botanical frame (opened state)
        expect(screen.getAllByText(/ស៊ុមផ្កា ឬរូបភាពផ្ទៃខាងក្រោយ/i).length).toBeGreaterThanOrEqual(1);
    }, 15000);

    it("restores coverBackgroundImage from draft/invitation designJson upon load", () => {
        const invitationWithCoverBg = {
            id: "wed-cover-bg-test",
            templateId: "khmer-celestial",
            title: "Celestial Wedding",
            groomName: "វណ្ណដា",
            brideName: "ស្រីពេជ្រ",
            designJson: JSON.stringify({
                coverBackgroundImage: "/uploads/saved-closed-cover-bg.jpg",
            }),
        };

        const { container } = render(
            <BrowserRouter>
                <InvitationForm invitation={invitationWithCoverBg} />
            </BrowserRouter>
        );

        const imgElements = container.querySelectorAll("img");
        const found = Array.from(imgElements).some((img) => img.src && img.src.includes("saved-closed-cover-bg.jpg"));
        expect(found).toBe(true);
    }, 15000);

    it("persists coverBackgroundImage to draft storage when save is clicked", async () => {
        const invitationToSave = {
            id: "wed-save-test",
            templateId: "khmer-celestial",
            title: "Celestial Save Test",
            groomName: "វណ្ណដា",
            brideName: "ស្រីពេជ្រ",
            coverBackgroundImage: "https://example.com/permanent-cover-bg.jpg",
        };

        const { container } = render(
            <BrowserRouter>
                <InvitationForm invitation={invitationToSave} />
            </BrowserRouter>
        );

        const saveButton = container.querySelector(".pe-save-main-btn");
        expect(saveButton).toBeInTheDocument();

        await act(async () => {
            saveButton.click();
        });

        await waitFor(() => {
            const storedDraft = JSON.parse(localStorage.getItem("koupreng.wedding.drafts") || "{}")["wed-save-test"];
            expect(storedDraft).toBeDefined();
            expect(storedDraft.coverBackgroundImage).toBe("https://example.com/permanent-cover-bg.jpg");
        });
    }, 15000);
});

describe("Phase 15 PublishReview password recovery and post-publish access updates in InvitationForm", () => {
    const readyInvitation = {
        id: 101,
        templateId: 4,
        templateCode: "khmer-celestial",
        title: "Vannak & Kolab",
        groomName: "Vannak",
        brideName: "Kolab",
        eventDate: "2027-11-28",
        eventTime: "17:00",
        venueName: "Sokha Hotel",
        venueAddress: "Chroy Changvar, Phnom Penh",
        languageMode: "EN",
        status: "DRAFT",
        visibility: "PASSWORD_PROTECTED",
        slug: "vannak-kolab-101",
    };

    it("keeps PublishReview open and focuses #publish-review-password after server rejection, clears stale password across visibility switches, and handles backend Publish requirements missing: accessPassword", async () => {
        invitationService.update.mockResolvedValue({ ...readyInvitation, updatedAt: "2027-01-01T00:00:01Z" });
        invitationService.publish.mockRejectedValueOnce(new Error("Publish requirements missing: accessPassword"));

        const { container } = render(
            <MemoryRouter>
                <FeedbackHost />
                <InvitationForm invitation={readyInvitation} />
            </MemoryRouter>
        );

        const langSwitch = container.querySelector(".app-language-toggle");
        if (langSwitch && langSwitch.getAttribute("aria-checked") !== "true") {
            fireEvent.click(langSwitch);
        }

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Publish" }));
        });

        const dialog = screen.getByRole("dialog", { name: "Review publication" });
        expect(dialog).toBeInTheDocument();
        expect(screen.getByText(/password is already configured on the server/i)).toBeInTheDocument();

        // Trigger server rejection due to missing saved password on server
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Confirm publication" }));
        });

        await waitFor(() => {
            expect(screen.queryByText(/password is already configured on the server/i)).not.toBeInTheDocument();
        });
        expect(screen.getByRole("dialog", { name: "Review publication" })).toBeInTheDocument();
        expect(document.activeElement?.id).toBe("publish-review-password");

        // Switching away from PASSWORD_PROTECTED clears stale typed password
        fireEvent.change(document.getElementById("publish-review-password"), { target: { value: "secret-123" } });
        expect(document.getElementById("publish-review-password")).toHaveValue("secret-123");
        fireEvent.click(screen.getByLabelText(/Public link/i));
        fireEvent.click(screen.getByLabelText(/Password protected/i));
        expect(document.getElementById("publish-review-password")).toHaveValue("");
    }, 15000);

    it("lets published invitations reopen PublishReview from the sharing dialog and save updated visibility", async () => {
        invitationService.update.mockClear();
        invitationService.update.mockResolvedValue({
            ...readyInvitation,
            status: "PUBLISHED",
            visibility: "PRIVATE",
            updatedAt: "2027-01-01T00:00:02Z",
        });

        const { container } = render(
            <MemoryRouter>
                <FeedbackHost />
                <InvitationForm invitation={{ ...readyInvitation, status: "PUBLISHED", visibility: "PUBLIC" }} />
            </MemoryRouter>
        );

        const langSwitch = container.querySelector(".app-language-toggle");
        if (langSwitch && langSwitch.getAttribute("aria-checked") !== "true") {
            fireEvent.click(langSwitch);
        }

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Share", exact: true }));
        });

        const editAccessBtn = await screen.findByRole("button", { name: /Visibility & password/i });
        fireEvent.click(editAccessBtn);

        const dialog = screen.getByRole("dialog", { name: "Guest access" });
        expect(dialog).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText(/Private/i));

        const saveBtn = screen.getByRole("button", { name: "Save access settings" });
        expect(saveBtn).toBeEnabled();
        await act(async () => {
            fireEvent.click(saveBtn);
        });

        await waitFor(() => {
            expect(invitationService.update).toHaveBeenCalled();
            expect(invitationService.update.mock.calls.at(-1)[1].visibility).toBe("PRIVATE");
        });
    }, 15000);

    it("clears accessPassword after publish and access update without dirtying Studio or resending passwords on later edits", async () => {
        invitationService.update.mockClear();
        invitationService.publish.mockClear();
        invitationService.update.mockImplementation(async (_id, payload) => ({
            ...readyInvitation,
            visibility: payload.visibility,
            status: "PUBLISHED",
            updatedAt: "2027-01-01T00:00:03Z",
        }));
        invitationService.publish.mockResolvedValue({
            ...readyInvitation,
            status: "PUBLISHED",
            visibility: "PASSWORD_PROTECTED",
            slug: "vannak-kolab-101",
            updatedAt: "2027-01-01T00:00:04Z",
        });

        const { container } = render(
            <MemoryRouter>
                <FeedbackHost />
                <InvitationForm invitation={{ ...readyInvitation, status: "DRAFT", visibility: "PUBLIC", updatedAt: "2027-01-01T00:00:00Z" }} />
            </MemoryRouter>
        );

        const langSwitch = container.querySelector(".app-language-toggle");
        if (langSwitch && langSwitch.getAttribute("aria-checked") !== "true") {
            fireEvent.click(langSwitch);
        }

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Publish" }));
        });
        fireEvent.click(screen.getByLabelText(/Password protected/i));
        fireEvent.change(document.getElementById("publish-review-password"), { target: { value: "royal-2027" } });

        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Confirm publication" }));
        });

        await waitFor(() => expect(invitationService.publish).toHaveBeenCalledWith(101, expect.any(Object)));
        expect(invitationService.update).toHaveBeenCalledWith(
            101,
            expect.objectContaining({ visibility: "PASSWORD_PROTECTED", accessPassword: "royal-2027" }),
            expect.any(Object)
        );
        expect(container.querySelector(".studio-save-status")?.getAttribute("data-phase")).toBe("saved");

        // Reopening Visibility & password shows empty password box + saved-password hint
        if (!screen.queryByRole("dialog", { name: "Share invitation" })) fireEvent.click(screen.getByRole("button", { name: "Share", exact: true }));
        const editAccessBtn = await screen.findByRole("button", { name: /Visibility & password/i });
        fireEvent.click(editAccessBtn);
        expect(document.getElementById("publish-review-password")).toHaveValue("");
        expect(screen.getByText(/A password is already configured on the server/i)).toBeInTheDocument();

        // Saving a rotated password clears it cleanly without leaving Studio dirty
        const callsBeforeRotate = invitationService.update.mock.calls.length;
        fireEvent.change(document.getElementById("publish-review-password"), { target: { value: "rotated-2028" } });
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Save access settings" }));
        });
        await waitFor(() => expect(invitationService.update.mock.calls.length).toBe(callsBeforeRotate + 1));
        expect(invitationService.update.mock.calls.at(-1)[1]).toMatchObject({
            visibility: "PASSWORD_PROTECTED",
            accessPassword: "rotated-2028",
        });
        expect(container.querySelector(".studio-save-status")?.getAttribute("data-phase")).toBe("saved");

        // Reopening again confirms password cleared, and clicking Save omits accessPassword
        fireEvent.click(screen.getByRole("button", { name: "Share", exact: true }));
        fireEvent.click(await screen.findByRole("button", { name: /Visibility & password/i }));
        expect(document.getElementById("publish-review-password")).toHaveValue("");
        await act(async () => {
            fireEvent.click(screen.getByRole("button", { name: "Save access settings" }));
        });
        await waitFor(() => expect(invitationService.update.mock.calls.length).toBe(callsBeforeRotate + 2));
        expect(invitationService.update.mock.calls.at(-1)[1]).not.toHaveProperty("accessPassword");
        expect(container.querySelector(".studio-save-status")?.getAttribute("data-phase")).toBe("saved");
    }, 15000);

    it("renders flat continuous sections inside Studio V3.1 categories without nested accordions or context modals", () => {
        const { container } = render(
            <MemoryRouter>
                <FeedbackHost />
                <InvitationForm invitation={{ id: 101, templateCode: "khmer-celestial", languageMode: "KH", title: "Flat Studio Check", status: "DRAFT" }} />
            </MemoryRouter>
        );
        const scrollBody = container.querySelector(".pe-editor-scroll-body");
        expect(scrollBody).toBeInTheDocument();
        expect(scrollBody.querySelectorAll(".studio-subsection")).toHaveLength(0);
        expect(screen.queryByRole("button", { name: /Focus section/i })).not.toBeInTheDocument();
        const visibleGroups = [...scrollBody.querySelectorAll("section.studio-flat-group")].filter((node) => !node.hidden);
        expect(visibleGroups.length).toBeGreaterThan(1);
    });
});
