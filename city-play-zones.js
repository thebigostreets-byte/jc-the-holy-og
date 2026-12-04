// Named Las Vegas play areas and compact travel anchors. Detailed buildings
// continue to stream around the player so the large combined area works on phones.
export const CITY_PLAY_ZONES = Object.freeze({
  releaseCorridor: Object.freeze({
    label: 'Strip · Downtown · airport · Palms · Rio',
    anchor: 'C15_R14',
    columns: Object.freeze([12, 19]),
    rows: Object.freeze([9, 20]),
  }),
  strip: Object.freeze({
    label: 'Lumen Pyramid → Skyneedle · full Strip',
    anchor: 'C15_R14',
    columns: Object.freeze([15, 17]),
    rows: Object.freeze([12, 18]),
  }),
  sphere: Object.freeze({
    label: 'The Orb district',
    anchor: 'C16_R15',
    columns: Object.freeze([15, 17]),
    rows: Object.freeze([14, 16]),
  }),
  airport: Object.freeze({
    label: 'Harry Reid Airport · active approach',
    anchor: 'C17_R11',
    columns: Object.freeze([14, 19]),
    rows: Object.freeze([9, 13]),
  }),
  palms: Object.freeze({
    label: 'Palms Place · Psalms Place',
    anchor: 'C13_R14',
    columns: Object.freeze([12, 14]),
    rows: Object.freeze([13, 15]),
  }),
});

// Clark County S Las Vegas Blvd centerline, segment 69111, midway along the Strip.
export const STRIP_START = Object.freeze({tile:'C15_R14', easting:664444.59, northing:3998077.73});

export const CITY_TRAVEL_POINTS = Object.freeze([
  // Named attractions use point coordinates so autopilot lands near them,
  // rather than at the center of a 1 km tile. Luxor follows its source-aligned
  // authored plan position; Sphere uses its operator-published map pin; STRAT
  // follows the mapped tower-footprint centroid documented in its audit.
  Object.freeze({ label: 'Lumen Pyramid · south Strip', tile: 'C15_R12', easting: 664224.782, northing: 3996076.814 }),
  Object.freeze({ label: 'Flamingo & Paradise', tile: 'C17_R14', easting: 666143.81, northing: 3998206.3 }),
  Object.freeze({ label: 'Flamingo & Koval', tile: 'C16_R14', easting: 665241.86, northing: 3998207.31 }),
  Object.freeze({ label: 'Palos Verdes · Flamingo to Twain', tile: 'C17_R15', easting: 666439.34, northing: 3998823.62 }),
  Object.freeze({ label: 'Silverado Ranch · neighborhood pass', tile: 'C18_R03', easting: 667913.002, northing: 3987025.314 }),
  Object.freeze({ label: 'Angelic Stadium', tile: 'C14_R11', easting: 663555.2045, northing: 3995558.3932 }),
  Object.freeze({ label: 'Mid-Strip', ...STRIP_START }),
  Object.freeze({ label: 'The Orb district', tile: 'C16_R15', easting: 665403.245, northing: 3998955.624 }),
  Object.freeze({ label: 'Skyneedle · north Strip', tile: 'C16_R18', easting: 665937.4340765, northing: 4001874.2913161 }),
  Object.freeze({ label: 'Skyneedle view · S Las Vegas Blvd', tile: 'C16_R17', easting: 665778.06, northing: 4001454.89, viewpointOf: 'Skyneedle · north Strip', sourceRoadId: 81720 }),
  // Fremont Street near the mapped Golden Nugget and Four Queens footprints.
  Object.freeze({ label: 'Downtown · Fremont Street', tile: 'C17_R20', easting: 666840, northing: 4004517.8 }),
  Object.freeze({ label: 'Harry Reid Airport', tile: 'C17_R11' }),
  Object.freeze({ label: 'Rio Hotel & Casino', tile: 'C14_R14', easting: 663301.73, northing: 3998138.92 }),
  Object.freeze({ label: 'Palms Place · Psalms Place', tile: 'C13_R14' }),
  Object.freeze({ label: 'Boulder Station · Boulder Highway', tile: 'C23_R16', easting: 672319.884, northing: 4000502.155 }),
  Object.freeze({ label: "Sam's Town · Boulder Highway", tile: 'C25_R14', easting: 674380.993, northing: 3998216.758 }),
  Object.freeze({ label: 'Longhorn · Boulder Highway', tile: 'C25_R14', easting: 674699.939, northing: 3997567.873 }),
  // Entry point follows the mapped Green Valley neighborhood node in
  // data/district-destinations.json; it is an area pin, not a building match.
  Object.freeze({ label: 'Green Valley · Henderson', tile: 'C23_R06', easting: 672761.642, northing: 3990304.244 }),
]);

export function cityPlayZoneTiles(zone, sections) {
  const [minColumn, maxColumn] = zone.columns;
  const [minRow, maxRow] = zone.rows;
  return sections.filter(section =>
    section.column >= minColumn && section.column <= maxColumn &&
    section.row >= minRow && section.row <= maxRow
  );
}

// Narrow mask corridor around the resort spine; nearby residential districts
// retain their residential atlas even when their tile is adjacent to the Strip.
export function isStripFacadeMaskTile(id){
  const match=/^C(\d+)_R(\d+)$/.exec(id||'');if(!match)return false;
  const column=Number(match[1]),row=Number(match[2]);
  return (column===15&&row>=12&&row<=18)||(column===16&&row>=14&&row<=17)||(column===17&&row>=17&&row<=18);
}
