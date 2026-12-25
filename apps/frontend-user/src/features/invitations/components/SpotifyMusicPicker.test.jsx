import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { cwd } from "node:process";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MUSIC_TRACKS } from "../../../shared/data/musicTracks";
import { musicCatalogService } from "../../../shared/api/musicCatalogApi";
import SpotifyMusicPicker from "./SpotifyMusicPicker";

const NINE_NEW_TRACKS = [
  { id: "rien-chob", url: "/music/rien-chob-all3rgy-chan-sreykhouch.mp3", query: "All3rgy" },
  { id: "soriya-eta-civil", url: "/music/soriya-all3rgy-jenna-norodom.mp3", query: "សូរិយា" },
  { id: "all3rgy-2000s", url: "/music/2000s-all3rgy-songha-khat-sokhim.mp3", query: "2000s" },
  { id: "phchoab-nisai", url: "/music/phchoab-nisai-olica-kz.mp3", query: "OLICA" },
  { id: "stay-with-me", url: "/music/stay-with-me-thol-sophiti.mp3", query: "Stay With Me" },
  { id: "koun-kromom-bong", url: "/music/koun-kromom-bong-ny-ratana.mp3", query: "នី រតនា" },
  { id: "kou-krong-chen", url: "/music/kou-krong-chen.mp3", query: "CHEN" },
  { id: "thngai-dael-pouk-yeung-rong-cham", url: "/music/thngai-dael-pouk-yeung-rong-cham-thol-sophiti.mp3", query: "រង់ចាំ" },
  { id: "apsara-ler-dei", url: "/music/apsara-ler-dei-thol-sophiti.mp3", query: "អប្សរលើដី" },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("SpotifyMusicPicker built-in 9-song catalog & live sync", () => {
  it("registers all 9 new MP3 files in MUSIC_TRACKS and on disk under public/music", () => {
    for (const expected of NINE_NEW_TRACKS) {
      const track = MUSIC_TRACKS.find((item) => item.id === expected.id);
      expect(track).toBeDefined();
      expect(track.url).toBe(expected.url);
      expect(track.artist).toBeTruthy();
      expect(track.duration).toMatch(/^\d+:\d{2}$/);
      const filePath = resolve(cwd(), "public", expected.url.replace(/^\//, ""));
      expect(existsSync(filePath), `Missing audio file ${filePath}`).toBe(true);
    }
  });

  it("lets any user search, preview metadata, and select one of the 9 new songs", () => {
    vi.spyOn(musicCatalogService, "list").mockRejectedValue(new Error("offline"));
    const onChange = vi.fn();
    render(<SpotifyMusicPicker value="waiting-day" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /ប្តូរបទ|Change track/i }));

    const search = screen.getByRole("textbox");
    fireEvent.change(search, { target: { value: "Jenna Norodom" } });

    const trackBtn = screen.getByRole("button", { name: /សូរិយា \(អេតាស៊ីវិល\)/i });
    expect(trackBtn).toHaveTextContent("All3rgy & Jenna Norodom");
    expect(trackBtn).toHaveTextContent("6:41");

    fireEvent.click(trackBtn);
    expect(onChange).toHaveBeenCalledWith("soriya-eta-civil", "/music/soriya-all3rgy-jenna-norodom.mp3");
  });

  it("syncs live tracks from backend so newly downloaded songs appear and admin-deleted songs vanish for all users", async () => {
    vi.spyOn(musicCatalogService, "list").mockResolvedValue([
      {
        id: "admin-downloaded-hit",
        name: "បទថ្មីពី Admin",
        nameEn: "Admin Downloaded Hit",
        artist: "Link Artist",
        duration: "3:40",
        description: "បទចម្រៀងអាពាហ៍ពិពាហ៍ខ្មែរ",
        coverClass: "cover-2",
        url: "/uploads/invitations/0/background_music/new-hit.mp3",
      },
      {
        id: "none",
        name: "មិនប្រើតន្ត្រី",
        artist: "បិទសំឡេង",
        description: "គ្មានតន្ត្រី Background",
        coverClass: "cover-none",
        url: null,
      },
    ]);

    const onChange = vi.fn();
    render(<SpotifyMusicPicker value="" onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /ប្តូរបទ|Change track/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /បទថ្មីពី Admin/i })).toBeInTheDocument();
    });
    // Deleted songs are no longer present in the user's list
    expect(screen.queryByRole("button", { name: /សូរិយា/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /បទថ្មីពី Admin/i }));
    expect(onChange).toHaveBeenCalledWith(
      "admin-downloaded-hit",
      "/uploads/invitations/0/background_music/new-hit.mp3"
    );
  });
});
