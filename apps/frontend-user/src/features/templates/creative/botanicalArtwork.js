const botanicalArt = name => `/creative-assets/botanical-heritage-${name}.webp`;

export const BOTANICAL_CHAPTER_ART = {
  guest: botanicalArt("guest-cartouche"),
  open: botanicalArt("opening-button"),
  bloomLeft: botanicalArt("bougainvillea-left"),
  bloomRight: botanicalArt("bougainvillea-right"),
};

export const BOTANICAL_CEREMONY_ART = {
  calendar: botanicalArt("agenda-lotus"),
  "krong-peali": botanicalArt("agenda-lotus"),
  rings: botanicalArt("agenda-rings"),
  offering: botanicalArt("agenda-offerings"),
  blessing: botanicalArt("agenda-blessing"),
  hair: botanicalArt("agenda-scissors"),
  "sompeas-ptem": botanicalArt("agenda-union"),
  meal: botanicalArt("agenda-meal"),
  reception: botanicalArt("agenda-reception"),
  gathering: botanicalArt("agenda-gathering"),
};
