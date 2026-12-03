const botanicalArt = name => `/creative-assets/botanical-heritage-${name}.webp`;

export const BOTANICAL_TITLE_KM = "សិរីសួស្តីអាពាហ៍ពីពាហ៍";

export const BOTANICAL_CHAPTER_ART = {
  guest: botanicalArt("guest-cartouche"),
  open: botanicalArt("opening-button"),
  bloomLeft: botanicalArt("bougainvillea-left"),
  bloomRight: botanicalArt("bougainvillea-right"),
};

export const BOTANICAL_GARDEN_SPRAYS = {
  "coral-left": "/creative-assets/frangipani-coral.webp",
  "jasmine-top": "/creative-assets/jasmine-vine.webp",
  "orchid-right": "/creative-assets/ivory-orchid-overlay.webp",
  "coral-right": "/creative-assets/frangipani-coral.webp",
  "ivory-left": "/creative-assets/frangipani-blossoms.webp",
  "fern-low": "/creative-assets/fern-cluster.webp",
  "lotus-low": botanicalArt("lotus-spray"),
  "ivory-low": botanicalArt("champagne-rose-spray"),
  "jasmine-low": "/creative-assets/jasmine-vine.webp",
  "tulip-left": botanicalArt("coral-tulip-spray"),
  "orchid-low": botanicalArt("lilac-orchid-spray"),
  "rose-right": botanicalArt("velvet-rose-spray"),
  "tulip-right": botanicalArt("gold-tulip-spray"),
};

export const BOTANICAL_GATE_SPRAYS = {
  "lotus-low": BOTANICAL_GARDEN_SPRAYS["lotus-low"],
  "ivory-low": BOTANICAL_GARDEN_SPRAYS["ivory-low"],
  "tulip-left": BOTANICAL_GARDEN_SPRAYS["tulip-left"],
  "orchid-low": BOTANICAL_GARDEN_SPRAYS["orchid-low"],
  "rose-right": BOTANICAL_GARDEN_SPRAYS["rose-right"],
  "tulip-right": BOTANICAL_GARDEN_SPRAYS["tulip-right"],
};

export const BOTANICAL_PAPER_ART = {
  birds: [botanicalArt("sunbird-emerald"), botanicalArt("sunbird-cobalt"), botanicalArt("sunbird-gold")],
  butterflies: [botanicalArt("butterfly-teal"), botanicalArt("butterfly-rose"), botanicalArt("butterfly-amber")],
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
