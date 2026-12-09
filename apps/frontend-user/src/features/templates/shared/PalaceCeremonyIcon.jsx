const marks = {
  arrival: "M4 21V10l8-6 8 6v11M8 21v-5a4 4 0 0 1 8 0v5M2.5 21h19",
  blessing: "M5 19h14m-12-2 2-4 3 2 3-2 2 4M12 13c-3-2-4-4 0-8 4 4 3 6 0 8ZM5 9l1 3m13-3-1 3M12 2.5v1",
  offering: "M3 12c1 4 4 7 9 7s8-3 9-7H3Zm2-.5h14M7 10c-2-4 1-7 4-4 1 1 1 3 1 4m0 0c0-4 3-6 5-4 1 1 1 3 0 4m-8 12h6",
  procession: "M12 4c-4.3 0-8 3.5-8 8h16c0-4.5-3.7-8-8-8Zm0 0V2m0 10v8c0 2-3 2-3 0",
  gathering: "M8 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm8 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 20v-2a4.5 4.5 0 0 1 8-2.7m2 0a4.5 4.5 0 0 1 8 2.7v2M7 20h10",
  rings: "M11.5 18.5a5 5 0 1 1-1-6.6m2-.4a5 5 0 1 1 0 7.5M12 9l2.5-3h3L20 9l-4 4-4-4Z",
  hair: "M6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm11 0a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5ZM9 16 19 4m-4 10L6 4m6 9h.01",
  wrist: "M3 15h5l3-4 2.5.5L16 8l5 3m-18 7h6l3-3 3.5.7L19 12l2 1.5M11 11c-1-3 .6-5 2-5 2 0 2.6 2.1 1 4m-3 1c-3-1-4-3-3-4.2 1.3-1.2 3 .1 3 4.2",
  meal: "M11 4a8 8 0 1 1 0 16m0-13a5 5 0 1 1 0 10M4 4v6m3-6v6m-4 0h5m-2.5 0v10",
  reception: "M6 3h5v5a2.5 2.5 0 1 1-5 0V3Zm7 0h5v5a2.5 2.5 0 1 1-5 0V3ZM8.5 11v8m7-8v8M6 19h5m2 0h5M12 15l.01.01",
  photography: "M3 8h5l1.5-3h5L16 8h5v12H3V8Zm9 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 10h.01",
  music: "M9 18c0 2-5 3-5 .5S9 15 9 18Zm10-3c0 2-5 3-5 .5s5-3.5 5-.5ZM9 18V6l10-3v12M9 10l10-3",
  calendar: "M4 6h16v15H4V6Zm0 4h16M8 3v5m8-5v5M8 14h2m3 0h2m-7 3h2",
};

export default function PalaceCeremonyIcon({ name }) {
  if (name === "none") return null;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={Object.hasOwn(marks, name) ? marks[name] : marks.calendar} /></svg>;
}
