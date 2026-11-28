// Low-precision ephemeris (SunCalc-style): good to a fraction of a degree, plenty for pixels.
// Azimuths are measured from south, positive toward west.

const rad = Math.PI / 180;
const e = rad * 23.4397;
const toDays = (date) => date.valueOf() / 86400000 - 0.5 + 2440588 - 2451545;
const sidereal = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;
const rightAscension = (l, b) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
const declination = (l, b) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));

export function horizontal(ra, dec, date, lat, lng) {
  const phi = rad * lat;
  const H = sidereal(toDays(date), rad * -lng) - ra;
  return {
    alt: Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)),
    az: Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)),
  };
}

function sunCoords(d) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + Math.PI;
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
}

// The main periodic terms of Meeus' lunar theory (Astronomical Algorithms, ch. 47): about 0.05°,
// close enough to draw real eclipses. Rows: [D, M, M', F multipliers, coefficient].
const MOON_L = [[0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548]];
const MOON_B = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822]];
const MOON_R = [[0, 0, 1, 0, -20905355], [2, 0, -1, 0, -3699111], [2, 0, 0, 0, -2955968], [0, 0, 2, 0, -569925], [0, 1, 0, 0, 48888], [2, 0, -2, 0, 246158], [2, -1, -1, 0, -152138], [2, 0, 1, 0, -170733], [2, -1, 0, 0, -204586], [0, 1, -1, 0, -129620], [1, 0, 0, 0, 108743], [0, 1, 1, 0, 104755]];
function moonCoords(d) {
  const T = d / 36525;
  const D = rad * (297.8501921 + 445267.1114034 * T), M = rad * (357.5291092 + 35999.0502909 * T);
  const Mp = rad * (134.9633964 + 477198.8675055 * T), F = rad * (93.272095 + 483202.0175233 * T);
  const E = 1 - 0.002516 * T;
  const sum = (rows, fn) => rows.reduce((s, [a, b, c, f, k]) => s + k * E ** Math.abs(b) * fn(a * D + b * M + c * Mp + f * F), 0);
  const l = rad * (218.3164477 + 481267.88123421 * T + sum(MOON_L, Math.sin) / 1e6);
  const b = rad * (sum(MOON_B, Math.sin) / 1e6);
  return { ra: rightAscension(l, b), dec: declination(l, b), dist: 385000.56 + sum(MOON_R, Math.cos) / 1000 };
}

export function sun(date, lat, lng) {
  const c = sunCoords(toDays(date));
  return horizontal(c.ra, c.dec, date, lat, lng);
}

// phase: 0 new → 0.25 first quarter → 0.5 full → 0.75 last quarter.
export function moon(date, lat, lng) {
  const d = toDays(date);
  const s = sunCoords(d);
  const m = moonCoords(d);
  const pos = horizontal(m.ra, m.dec, date, lat, lng);
  pos.alt -= Math.asin((6378.14 / m.dist) * Math.cos(pos.alt)); // parallax: seen from the surface, not Earth's center
  const h = Math.max(pos.alt, 0);
  pos.alt += 0.0002967 / Math.tan(h + 0.00312536 / (h + 0.08901179)); // refraction
  const sdist = 149598000;
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(sdist * Math.sin(phi), m.dist - sdist * Math.cos(phi));
  const angle = Math.atan2(
    Math.cos(s.dec) * Math.sin(s.ra - m.ra),
    Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra),
  );
  // elong: sun–moon angle from Earth's center (π at full moon; near π + a node crossing = lunar eclipse).
  return { ...pos, elong: phi, fraction: (1 + Math.cos(inc)) / 2, phase: 0.5 + (0.5 * inc * (angle < 0 ? -1 : 1)) / Math.PI };
}

// Bright stars: [name, RA hours, Dec degrees, magnitude].
export const STARS = [
  ["Sirius", 6.752, -16.72, -1.46], ["Arcturus", 14.261, 19.18, -0.05], ["Vega", 18.616, 38.78, 0.03],
  ["Capella", 5.278, 46.0, 0.08], ["Rigel", 5.242, -8.2, 0.13], ["Procyon", 7.655, 5.22, 0.34],
  ["Betelgeuse", 5.919, 7.41, 0.5], ["Altair", 19.846, 8.87, 0.77], ["Aldebaran", 4.599, 16.51, 0.85],
  ["Spica", 13.42, -11.16, 0.97], ["Antares", 16.49, -26.43, 1.06], ["Pollux", 7.755, 28.03, 1.14],
  ["Fomalhaut", 22.961, -29.62, 1.16], ["Deneb", 20.69, 45.28, 1.25], ["Regulus", 10.14, 11.97, 1.35],
  ["Adhara", 6.977, -28.97, 1.5], ["Castor", 7.577, 31.89, 1.58], ["Bellatrix", 5.419, 6.35, 1.64],
  ["Elnath", 5.438, 28.61, 1.65], ["Alnilam", 5.603, -1.2, 1.69], ["Alnitak", 5.679, -1.94, 1.74],
  ["Mintaka", 5.533, -0.3, 2.23], ["Saiph", 5.796, -9.67, 2.07], ["Alioth", 12.9, 55.96, 1.76],
  ["Dubhe", 11.062, 61.75, 1.79], ["Mirfak", 3.405, 49.86, 1.79], ["Wezen", 7.14, -26.39, 1.83],
  ["Alkaid", 13.792, 49.31, 1.86], ["Alhena", 6.629, 16.4, 1.92], ["Mirzam", 6.378, -17.96, 1.98],
  ["Alphard", 9.46, -8.66, 1.98], ["Hamal", 2.12, 23.46, 2.0], ["Diphda", 0.726, -17.99, 2.04],
  ["Nunki", 18.921, -26.3, 2.05], ["Alpheratz", 0.14, 29.09, 2.06], ["Mirach", 1.162, 35.62, 2.05],
  ["Rasalhague", 17.582, 12.56, 2.08], ["Algol", 3.136, 40.96, 2.1], ["Almach", 2.065, 42.33, 2.1],
  ["Denebola", 11.818, 14.57, 2.14], ["Schedar", 0.675, 56.54, 2.24], ["Caph", 0.153, 59.15, 2.28],
  ["Navi", 0.945, 60.72, 2.47], ["Ruchbah", 1.43, 60.24, 2.68], ["Segin", 1.907, 63.67, 3.37],
  ["Markab", 23.079, 15.21, 2.48], ["Scheat", 23.063, 28.08, 2.42], ["Algenib", 0.221, 15.18, 2.83],
  ["Enif", 21.736, 9.88, 2.39], ["Sadr", 20.37, 40.26, 2.23], ["Gienah", 20.77, 33.97, 2.48],
  ["Albireo", 19.512, 27.96, 3.08], ["Alcyone", 3.791, 24.11, 2.87], ["Atlas", 3.819, 24.05, 3.6],
  ["Electra", 3.748, 24.11, 3.7], ["Maia", 3.763, 24.37, 3.9], ["Menkar", 3.038, 4.09, 2.54],
  ["Merak", 11.031, 56.38, 2.37], ["Phecda", 11.897, 53.69, 2.44], ["Megrez", 12.257, 57.03, 3.31],
  ["Mizar", 13.399, 54.93, 2.23], ["Arneb", 5.546, -17.82, 2.58], ["Tarazed", 19.771, 10.61, 2.72],
  ["Sheratan", 1.911, 20.81, 2.64], ["Shaula", 17.56, -37.1, 1.62], ["Sargas", 17.622, -43.0, 1.86],
  ["Dschubba", 16.006, -22.62, 2.29], ["Kaus", 18.403, -34.38, 1.85], ["Zubeneschamali", 15.283, -9.38, 2.61],
];

// Faint constellation figures, drawn as dotted pixels once the sky is dark.
export const FIGURES = [
  ["Betelgeuse", "Bellatrix"], ["Bellatrix", "Mintaka"], ["Mintaka", "Alnilam"], ["Alnilam", "Alnitak"],
  ["Alnitak", "Saiph"], ["Mintaka", "Rigel"], ["Betelgeuse", "Alnitak"],
  ["Caph", "Schedar"], ["Schedar", "Navi"], ["Navi", "Ruchbah"], ["Ruchbah", "Segin"],
  ["Markab", "Scheat"], ["Scheat", "Alpheratz"], ["Alpheratz", "Algenib"], ["Algenib", "Markab"],
  ["Alpheratz", "Mirach"], ["Mirach", "Almach"],
  ["Dubhe", "Merak"], ["Merak", "Phecda"], ["Phecda", "Megrez"], ["Megrez", "Dubhe"],
  ["Megrez", "Alioth"], ["Alioth", "Mizar"], ["Mizar", "Alkaid"],
  ["Vega", "Deneb"], ["Deneb", "Altair"], ["Altair", "Vega"],
  ["Deneb", "Sadr"], ["Sadr", "Albireo"], ["Gienah", "Sadr"],
  ["Castor", "Pollux"], ["Aldebaran", "Elnath"], ["Sirius", "Mirzam"], ["Sirius", "Wezen"], ["Wezen", "Adhara"],
];
