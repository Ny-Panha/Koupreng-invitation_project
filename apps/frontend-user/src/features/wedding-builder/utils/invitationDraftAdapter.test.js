import { describe, expect, it } from "vitest";

it('uses the canonical Settings RSVP deadline and honors clearing it over stale content', () => {
    const stored = { templateCode: 'khmer-celestial', contentJson: JSON.stringify({ rsvp: { deadline: '2027-12-04' } }) };
    expect(publicInvitationToDraft({ ...stored, rsvpDeadline: '2027-12-01' }).rsvp.deadline).toBe('2027-12-01');
    expect(publicInvitationToDraft({ ...stored, rsvpDeadline: null }).rsvp.deadline).toBe('');
    expect(publicInvitationToDraft(stored).rsvp.deadline).toBe('2027-12-04');
});

import { draftToTemplate } from "./draftToTemplate";
import { buildTemplateContent } from "@/features/templates";

import {
    draftToInvitationPayload,
    publicInvitationToDraft,
} from "./invitationDraftAdapter";

it('keeps the Matcha album selection separate from uploaded film posters and printed maps', () => {
    const photo = '/uploads/portrait.webp';
    const poster = '/uploads/film-poster.webp';
    const map = '/uploads/printed-map.webp';
    const invitation = {
        creativeDocument: { schemaVersion: 1, rendererMode: 'creative', theme: {},
            opening: { enabled: true, style: 'matcha-silk', duration: 4000 },
            components: [{ id: 'gallery', type: 'GALLERY', props: {} }] },
        contentJson: JSON.stringify({ gallery: [{ src: photo }], sketchMapImage: map }),
    };
    const media = { galleryImages: [photo, poster, map].map((fileUrl, index) => ({ id: index + 1, fileUrl })) };
    expect(publicInvitationToDraft(invitation, media).gallery.map(item => item.preview)).toEqual([photo]);
    invitation.contentJson = JSON.stringify({ gallery: [{ src: photo }, { src: poster }], sketchMapImage: map });
    expect(publicInvitationToDraft(invitation, media).gallery.map(item => item.preview)).toEqual([photo, poster]);
});

function draft() {
    return {
        id: "draft-1",
        templateId: "silk-heritage",
        couple: { groom: "សុវណ្ណ", bride: "មាលា" },
        event: { date: "2026-12-12", ceremonyTime: "07:00", venueName: "ភ្នំពេញ" },
        opening: {
            heading: "ពិធីមង្គលការ",
            invitationText: "សូមគោរពអញ្ជើញ",
            genericGuestText: "លោកអ្នក និងក្រុមគ្រួសារ",
            openButtonText: "បើកសំបុត្រ",
        },
        design: {
            monogramText: "ស & ម",
            openingStyle: "khmer-royal",
            openingOverlayOpacity: 0.56,
            frameStyle: "double-gold",
            ornamentStyle: "khmer-corner-01",
        },
        openingVideo: { id: "video", name: "opening", url: "https://cdn.example/opening.mp4" },
        openingVideoEnabled: true,
        enabledSections: {
            countdown: false,
            story: false,
            gallery: false,
            schedule: false,
            map: false,
            party: false,
            gift: false,
            faq: false,
            rsvp: false,
        },
        rsvp: { enabled: false },
    };
}

describe("invitation draft adapters", () => {
    it('N13-08 alternate reader and writer retain raw future objects, gallery metadata and localized edits', () => {
        const source = { id: 101, title: 'Original', templateCode: 'khmer-celestial', languageMode: 'EN',
            contentJson: JSON.stringify({ future: { array: [null, false, 'ខ្មែរ'] },
                localizedContentV1: { version: 1, enabledLocales: ['km','en'], defaultLocale: 'en', km: { future: { keep: true } }, en: { title: 'Original' } },
                gallery: [{ id: 'g1', preview: 'https://example.invalid/1.webp', future: { keep: null } }] }),
            designJson: JSON.stringify({ futureDesign: { data: ['unchanged'] } }) };
        const loaded = publicInvitationToDraft(source);
        loaded.localizedContentV1.en.title = 'Edited';
        const payload = draftToInvitationPayload(loaded, 4);
        const content = JSON.parse(payload.contentJson);
        expect(content.future).toEqual({ array: [null, false, 'ខ្មែរ'] });
        expect(content.gallery[0].future).toEqual({ keep: null });
        expect(content.localizedContentV1.en.title).toBe('Edited');
        expect(content.localizedContentV1.km.future).toEqual({ keep: true });
        expect(JSON.parse(payload.designJson).futureDesign).toEqual({ data: ['unchanged'] });
    });
    it.each([
        ["១៧:០០", "17:00"],
        ["០៧:០០ ព្រឹក", "07:00"],
        [" ១៧:០០ ", "17:00"],
        ["17:00", "17:00"],
        ["07:00:00", "07:00"],
        ["7:05", "07:05"],
        ["", null],
    ])("normalizes the saved event time %j for the backend", (receptionTime, expected) => {
        const localDraft = { ...draft(), event: { date: "2026-11-28", receptionTime } };

        const payload = draftToInvitationPayload(localDraft, 2);

        expect(payload.eventTime).toBe(expected);
        expect(JSON.parse(payload.contentJson).event.receptionTime).toBe(receptionTime);
        expect(localDraft.event.receptionTime).toBe(receptionTime);
    });

    it("normalizes Khmer ceremony times before falling back to reception time", () => {
        const localDraft = { ...draft(), event: { ceremonyTime: "០៧:០០", receptionTime: "១៧:០០" } };

        expect(draftToInvitationPayload(localDraft, 2).eventTime).toBe("07:00");
    });

    it("preserves every supported disabled section and opening configuration in backend JSON", () => {
        const payload = draftToInvitationPayload(draft(), 99);
        const content = JSON.parse(payload.contentJson);
        const design = JSON.parse(payload.designJson);
        const enabled = JSON.parse(payload.enabledSections);

        expect(content.opening.openButtonText).toBe("បើកសំបុត្រ");
        expect(content.openingVideo.url).toBe("https://cdn.example/opening.mp4");
        expect(design.openingOverlayOpacity).toBe(0.56);
        expect(enabled).toMatchObject({
            countdown: false,
            story: false,
            gallery: false,
            schedule: false,
            map: false,
            party: false,
            gift: false,
            faq: false,
            rsvp: false,
        });
    });

    it("never serializes temporary blob or data gallery previews into published JSON", () => {
        const payload = draftToInvitationPayload({
            ...draft(),
            gallery: [
                { preview: "blob:https://app.example/local-preview" },
                { preview: "data:image/png;base64,AAAA" },
                { preview: "https://cdn.example/gallery.webp" },
            ],
        }, 99);

        expect(JSON.parse(payload.contentJson).gallery).toEqual([
            expect.objectContaining({ preview: "https://cdn.example/gallery.webp" }),
        ]);
    });

    it("keeps opening video and copy through the local draft-to-template mapping", () => {
        const merged = draftToTemplate(draft(), []);
        expect(merged.tpl.openingVideo.url).toBe("https://cdn.example/opening.mp4");
        expect(merged.tpl.opening.openButtonText).toBe("បើកសំបុត្រ");
        expect(merged.tpl.hostContent.enabledSections.gallery).toBe(false);
    });

    it("reconstructs public media with video, cover, music, guest, and JSON settings in priority order", () => {
        const invitation = {
            id: 7,
            slug: "wedding",
            groomName: "សុវណ្ណ",
            brideName: "មាលា",
            eventDate: "2026-12-12",
            venueName: "ភ្នំពេញ",
            designJson: JSON.stringify({
                templateId: "silk-heritage",
                openingStyle: "paper",
                openingVideoUrl: "https://configured.example/opening.mp4",
                openingOverlayOpacity: 0.62,
            }),
            contentJson: JSON.stringify({
                opening: { openButtonText: "ចូលរួមពិធី" },
                openingVideo: { url: "https://content.example/opening.mp4" },
            }),
            enabledSections: JSON.stringify({ rsvp: true, gallery: false }),
            layoutSettings: JSON.stringify({ openingVideoEnabled: true }),
            guest: { guestName: "លោក វិសាល", guestGroup: "Family", seatCount: 2 },
        };
        const media = {
            coverImage: { id: 1, fileUrl: "https://cdn.example/cover.webp", originalFilename: "cover.webp" },
            video: { id: 2, fileUrl: "https://cdn.example/video.mp4", originalFilename: "video.mp4" },
            backgroundMusic: { id: 3, fileUrl: "https://cdn.example/music.mp3", originalFilename: "music.mp3" },
            galleryImages: [],
        };

        const reconstructed = publicInvitationToDraft(invitation, media);
        expect(reconstructed.coverImage).toBe("https://cdn.example/cover.webp");
        expect(reconstructed.openingVideo.url).toBe("https://cdn.example/video.mp4");
        expect(reconstructed.music.url).toBe("https://cdn.example/music.mp3");
        expect(reconstructed.opening.openButtonText).toBe("ចូលរួមពិធី");
        expect(reconstructed.design.openingStyle).toBe("paper");
        expect(reconstructed.guest.guestName).toBe("លោក វិសាល");
        expect(reconstructed.enabledSections.gallery).toBe(false);

        const merged = draftToTemplate(reconstructed, reconstructed.gallery);
        const normalized = buildTemplateContent(merged.tpl, merged.variant);
        expect(normalized.openingVideo.url).toBe("https://cdn.example/video.mp4");
    });

    it("retains a Studio song saved in design JSON and respects a later explicit empty selection", () => {
        const invitation = { designJson: JSON.stringify({ musicUrl: '/music/owner-song.mp3' }), contentJson: '{}' };
        expect(publicInvitationToDraft(invitation, {}).music).toBe('/music/owner-song.mp3');
        expect(publicInvitationToDraft({ ...invitation, contentJson: JSON.stringify({ musicUrl: '' }) }, {}).music).toBeNull();
        expect(publicInvitationToDraft(invitation, { backgroundMusic: { fileUrl: '/uploads/owner-song.mp3' } }).music.url).toBe('/uploads/owner-song.mp3');
    });

    it("uses generic guest data when the public response has no secure guest match", () => {
        const reconstructed = publicInvitationToDraft({
            slug: "wedding",
            designJson: "{}",
            contentJson: "{}",
            enabledSections: "{}",
        }, {});
        expect(reconstructed.guest).toBeNull();
    });

    it("keeps the Khmer Celestial demo guest out of personalized and generic public content", () => {
        const publicInvitation = {
            slug: "celestial-wedding",
            templateCode: "khmer-celestial",
            designJson: "{}",
            contentJson: JSON.stringify({
                opening: { genericGuestText: "ភ្ញៀវកិត្តិយស" },
            }),
            enabledSections: "{}",
            guest: { guestName: "លោក សុខ ដារ៉ា" },
        };
        const personalizedDraft = publicInvitationToDraft(publicInvitation, {});
        const personalizedTemplate = draftToTemplate(personalizedDraft, []);
        const personalizedContent = buildTemplateContent(personalizedTemplate.tpl, personalizedTemplate.variant);

        expect(personalizedContent.guestName).toBe("លោក សុខ ដារ៉ា");
        expect(personalizedContent.isPersonalizedGuest).toBe(true);
        expect(personalizedContent.guestName).not.toContain("រ៉ាន់ ណារ៉ាត់");

        const genericDraft = publicInvitationToDraft({ ...publicInvitation, guest: null }, {});
        const genericTemplate = draftToTemplate(genericDraft, []);
        const genericContent = buildTemplateContent(genericTemplate.tpl, genericTemplate.variant);

        expect(genericContent.guestName).toBe("ភ្ញៀវកិត្តិយស");
        expect(genericContent.isPersonalizedGuest).toBe(false);
        expect(genericContent.guestName).not.toContain("រ៉ាន់ ណារ៉ាត់");
    });

    it("maps saved gallery fields when the media endpoint has no images", () => {
        const reconstructed = publicInvitationToDraft({
            galleryImages: [{ id: 1, fileUrl: "https://cdn.example/gallery-one.webp" }],
            gallery_urls: ["https://cdn.example/gallery-two.webp"],
            designJson: JSON.stringify({
                photos: [{ id: "p3", url: "https://cdn.example/gallery-three.webp" }],
            }),
            contentJson: "{}",
        }, { galleryImages: [] });

        expect(reconstructed.gallery).toEqual([
            expect.objectContaining({ preview: "https://cdn.example/gallery-one.webp" }),
        ]);
    });
});
