import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminTemplatesPage from "./AdminTemplatesFeature";
import { AdminLanguageProvider } from "../../app/providers/AdminLanguageProvider";

const { mockAdminService, mockStudioApi } = vi.hoisted(() => ({
  mockAdminService: {
    templates: vi.fn(),
    musicTracks: vi.fn(),
    importMusicByUrl: vi.fn(),
    uploadMusicTrack: vi.fn(),
    deleteMusicTrack: vi.fn(),
  },
  mockStudioApi: {
    duplicate: vi.fn(),
    updateMetadata: vi.fn(),
  },
}));

vi.mock("../../shared/api/adminService", () => ({
  default: mockAdminService,
  adminManagementService: mockAdminService,
}));

vi.mock("./creative/creativeApi", () => ({
  studioApi: mockStudioApi,
}));

describe("Admin Music Library (paste link to download & permanent delete)", () => {
  beforeEach(() => {
    localStorage.setItem("koupreng.admin.lang", "en");
    mockAdminService.templates.mockResolvedValue([]);
    mockAdminService.musicTracks.mockResolvedValue([
      {
        id: 1,
        trackCode: "soriya-eta-civil",
        title: "សូរិយា (អេតាស៊ីវិល)",
        artist: "All3rgy & Jenna Norodom",
        duration: "6:41",
        fileUrl: "/music/soriya-all3rgy-jenna-norodom.mp3",
        storageProvider: "static",
        fileSize: 6515972,
      },
    ]);
    mockAdminService.importMusicByUrl.mockResolvedValue({
      id: 2,
      trackCode: "new-wedding-song",
      title: "New Wedding Song",
      artist: "Khmer Singer",
      duration: "4:12",
      fileUrl: "/uploads/invitations/0/background_music/new-wedding-song.mp3",
      sourceUrl: "https://youtu.be/demo12345",
      storageProvider: "local",
      fileSize: 4100000,
    });
    mockAdminService.deleteMusicTrack.mockResolvedValue({ id: 1, deleted: true });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("lets Admin paste a link to auto-download a song and permanently delete songs", async () => {
    render(
      <AdminLanguageProvider>
        <MemoryRouter initialEntries={["/templates?tab=music"]}>
          <AdminTemplatesPage />
        </MemoryRouter>
      </AdminLanguageProvider>
    );

    expect(await screen.findByText("សូរិយា (អេតាស៊ីវិល)")).toBeInTheDocument();

    // Paste link and download
    const urlInput = screen.getByLabelText("Song link URL");
    fireEvent.change(urlInput, { target: { value: "https://youtu.be/demo12345" } });
    fireEvent.click(screen.getByRole("button", { name: /Download & Add/i }));

    await waitFor(() => {
      expect(mockAdminService.importMusicByUrl).toHaveBeenCalledWith({
        url: "https://youtu.be/demo12345",
        title: undefined,
        artist: undefined,
      });
      expect(screen.getByText("New Wedding Song")).toBeInTheDocument();
    });

    const audioPlayers = document.querySelectorAll("audio");
    expect(audioPlayers.length).toBe(2);
    expect(audioPlayers[0].getAttribute("src")).toBe("/uploads/invitations/0/background_music/new-wedding-song.mp3");

    // Delete existing song permanently
    fireEvent.click(screen.getByRole("button", { name: /Delete សូរិយា/i }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Song" }));

    await waitFor(() => {
      expect(mockAdminService.deleteMusicTrack).toHaveBeenCalledWith(1);
      expect(screen.queryByText("សូរិយា (អេតាស៊ីវិល)")).not.toBeInTheDocument();
    });
  });
});
