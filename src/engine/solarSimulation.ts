export type SeasonId = 'summer' | 'equinox' | 'autumn' | 'winter';

export interface SeasonPreset {
  id: SeasonId;
  label: string;
  shortLabel: string;
  dateLabel: string;
  declinationDeg: number;
  eotMinutes: number;
  note: string;
}

export const BHAGALPUR_LAT_DEG = 25.2425;
export const BHAGALPUR_LON_DEG = 87.0079;
export const IST_MERIDIAN_DEG = 82.5;

export const SEASON_PRESETS: SeasonPreset[] = [
  {
    id: 'summer',
    label: 'Summer Solstice (Jun 21)',
    shortLabel: 'Summer · Jun 21',
    dateLabel: '21 Jun',
    declinationDeg: 23.44,
    eotMinutes: -1.6,
    note: 'Peak overhead noon (88°); morning/late-afternoon sun grazes North elevation & hits West lane.',
  },
  {
    id: 'equinox',
    label: 'Vernal Equinox (Mar 21)',
    shortLabel: 'Equinox · Mar 21',
    dateLabel: '21 Mar',
    declinationDeg: 0.0,
    eotMinutes: -7.5,
    note: 'Balanced East-to-West arc; 24″ West chajjas shield midday–3 PM rays on W1/W2 windows.',
  },
  {
    id: 'autumn',
    label: 'Post-Monsoon (Oct 15)',
    shortLabel: 'Oct 15 · Clear',
    dateLabel: '15 Oct',
    declinationDeg: -8.5,
    eotMinutes: 14.1,
    note: 'Crisp October daylight with warm afternoon glow across the West terrace & 1BHK balcony.',
  },
  {
    id: 'winter',
    label: 'Winter Solstice (Dec 21)',
    shortLabel: 'Winter · Dec 21',
    dateLabel: '21 Dec',
    declinationDeg: -23.44,
    eotMinutes: 1.8,
    note: 'Low southern arc (41° noon); long shadows across Open North Terrace; low West winter sun.',
  },
];

export interface SolarState {
  season: SeasonPreset;
  minutesFromMidnight: number;
  timeFormatted: string;
  solarTimeFormatted: string;
  altitudeDeg: number;
  azimuthDeg: number;
  isDaylight: boolean;
  sunriseMin: number;
  sunsetMin: number;
  /** Spec coordinates unit vector pointing FROM building center TOWARD the sun (+x E, +y S, +z Up) */
  sunDirSpec: [number, number, number];
  /** Three.js coordinates unit vector pointing toward the sun (X=x, Y=z, Z=y) */
  sunDirThree: [number, number, number];
  /** Direct cosine incidence factor [0..1] on North facade (-y normal) */
  northDirectFactor: number;
  /** Direct cosine incidence factor [0..1] on West facade (-x normal) */
  westDirectFactor: number;
  /** Estimated shadow drop (feet) below a 24" (2.0 ft) West chajja when West sun is shining */
  westChajjaShadowDropFt: number;
  /** Percentage [0..100] of a 4'-6" West window shaded by a 24" chajja */
  westChajjaShadePct: number;
  /** Estimated shadow drop (feet) below a 24" (2.0 ft) North chajja when North sun is shining */
  northChajjaShadowDropFt: number;
  /** Human-readable daylight phase */
  periodLabel: string;
  /** Dynamic calibrated atmosphere & light colors */
  skyColorHex: string;
  fogColorHex: string;
  keyColorHex: string;
  keyIntensity: number;
  fillColorHex: string;
  fillIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function formatTimeIST(minutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function lerpHex(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - clamped) + ((pb >> 16) & 255) * clamped);
  const g = Math.round(((pa >> 8) & 255) * (1 - clamped) + ((pb >> 8) & 255) * clamped);
  const bl = Math.round((pa & 255) * (1 - clamped) + (pb & 255) * clamped);
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

export function computeSolarState(minutesFromMidnight: number, seasonId: SeasonId): SolarState {
  const season = SEASON_PRESETS.find((s) => s.id === seasonId) ?? SEASON_PRESETS[0];
  const latRad = BHAGALPUR_LAT_DEG * DEG2RAD;
  const decRad = season.declinationDeg * DEG2RAD;

  // Longitude & EoT offset from IST standard meridian (82.5°E)
  const solarOffsetMin = 4 * (BHAGALPUR_LON_DEG - IST_MERIDIAN_DEG) + season.eotMinutes;
  const tstMin = minutesFromMidnight + solarOffsetMin;
  const hourAngleDeg = tstMin / 4 - 180;
  const hourAngleRad = hourAngleDeg * DEG2RAD;

  // Sunrise & sunset times in IST
  const cosH0 = Math.max(-0.999, Math.min(0.999, -Math.tan(latRad) * Math.tan(decRad)));
  const h0Deg = Math.acos(cosH0) * RAD2DEG;
  const solarNoonIst = 720 - solarOffsetMin;
  const sunriseMin = Math.round(solarNoonIst - h0Deg * 4);
  const sunsetMin = Math.round(solarNoonIst + h0Deg * 4);

  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourAngleRad);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altitudeDeg = altRad * RAD2DEG;

  const cosAlt = Math.max(1e-4, Math.cos(altRad));
  const cosAz = Math.max(
    -1,
    Math.min(1, (Math.sin(decRad) - Math.sin(latRad) * sinAlt) / (Math.cos(latRad) * cosAlt)),
  );
  let azimuthDeg = Math.acos(cosAz) * RAD2DEG;
  if (hourAngleDeg > 0) {
    azimuthDeg = 360 - azimuthDeg;
  }

  const azRad = azimuthDeg * DEG2RAD;
  // Spec coordinates: +x = East, +y = South, +z = Up
  const dx = Math.cos(altRad) * Math.sin(azRad);
  const dy = -Math.cos(altRad) * Math.cos(azRad);
  const dz = Math.sin(altRad);

  const isDaylight = altitudeDeg > 0.5;
  const northDirectFactor = isDaylight && dy < 0 ? -dy : 0;
  const westDirectFactor = isDaylight && dx < 0 ? -dx : 0;

  // Chajja (24" = 2.0 ft) profile shadow drop below soffit on 4'-6" high W1 window
  const westChajjaShadowDropFt =
    westDirectFactor > 0.02
      ? Math.min(18, (2.0 * Math.max(0.02, dz)) / westDirectFactor)
      : isDaylight
        ? 18
        : 0;
  const westChajjaShadePct = !isDaylight
    ? 100
    : westDirectFactor <= 0.02
      ? 100
      : Math.round(Math.min(100, (westChajjaShadowDropFt / 4.5) * 100));

  const northChajjaShadowDropFt =
    northDirectFactor > 0.02
      ? Math.min(18, (2.0 * Math.max(0.02, dz)) / northDirectFactor)
      : isDaylight
        ? 18
        : 0;

  // Calibrated sky & key/fill temperatures based on solar altitude
  let periodLabel = 'Night / Pre-Dawn';
  let skyColorHex = '#1E293B';
  let keyColorHex = '#64748B';
  let keyIntensity = 0.2;
  let fillColorHex = '#94A3B8';
  let fillIntensity = 0.25;
  let hemiSkyHex = '#475569';
  let hemiGroundHex = '#334155';
  let hemiIntensity = 0.35;

  if (altitudeDeg > 0) {
    if (altitudeDeg < 14) {
      const t = altitudeDeg / 14;
      periodLabel = hourAngleDeg < 0 ? 'Early Morning Golden Hour' : 'Late Afternoon / Sunset';
      skyColorHex = lerpHex('#FDBA74', '#E0F2FE', t);
      keyColorHex = lerpHex('#FB923C', '#FDE68A', t);
      keyIntensity = 1.15 + t * 0.85;
      fillColorHex = '#BAE6FD';
      fillIntensity = 0.45 + t * 0.35;
      hemiSkyHex = lerpHex('#FED7AA', '#BAE6FD', t);
      hemiGroundHex = '#A89F91';
      hemiIntensity = 0.45 + t * 0.15;
    } else if (altitudeDeg < 45) {
      const t = (altitudeDeg - 14) / 31;
      periodLabel = hourAngleDeg < 0 ? 'Mid-Morning Daylight' : 'Afternoon West Sun';
      skyColorHex = lerpHex('#E0F2FE', '#D8EAF8', t);
      keyColorHex = lerpHex('#FEF3C7', '#FFF6E8', t);
      keyIntensity = 2.0 + t * 0.45;
      fillColorHex = '#E0F2FE';
      fillIntensity = 0.85 + t * 0.15;
      hemiSkyHex = '#BAE6FD';
      hemiGroundHex = '#C7BBAE';
      hemiIntensity = 0.6 + t * 0.08;
    } else {
      periodLabel = 'High Midday Sun';
      skyColorHex = '#CFE5F7';
      keyColorHex = '#FFFBF2';
      keyIntensity = 2.55;
      fillColorHex = '#E0F2FE';
      fillIntensity = 1.0;
      hemiSkyHex = '#BAE6FD';
      hemiGroundHex = '#D2C8BC';
      hemiIntensity = 0.72;
    }
  } else if (altitudeDeg > -6) {
    periodLabel = hourAngleDeg < 0 ? 'Civil Dawn' : 'Civil Dusk';
    skyColorHex = '#94A3B8';
    keyColorHex = '#FDBA74';
    keyIntensity = 0.35;
    fillColorHex = '#64748B';
    fillIntensity = 0.35;
    hemiSkyHex = '#64748B';
    hemiGroundHex = '#475569';
    hemiIntensity = 0.42;
  }

  return {
    season,
    minutesFromMidnight,
    timeFormatted: formatTimeIST(minutesFromMidnight),
    solarTimeFormatted: formatTimeIST((tstMin + 1440) % 1440),
    altitudeDeg,
    azimuthDeg,
    isDaylight,
    sunriseMin,
    sunsetMin,
    sunDirSpec: [dx, dy, dz],
    // Spec (x, y, z) -> Three.js (X=x, Y=z, Z=y)
    sunDirThree: [dx, dz, dy],
    northDirectFactor,
    westDirectFactor,
    westChajjaShadowDropFt,
    westChajjaShadePct,
    northChajjaShadowDropFt,
    periodLabel,
    skyColorHex,
    fogColorHex: skyColorHex,
    keyColorHex,
    keyIntensity,
    fillColorHex,
    fillIntensity,
    hemiSkyHex,
    hemiGroundHex,
    hemiIntensity,
  };
}

export interface SunPathSample {
  minutes: number;
  label: string;
  pointThree: [number, number, number];
  isHourMarker: boolean;
}

export function computeDailySunPath(
  seasonId: SeasonId,
  centerThree: [number, number, number] = [12.5, 2.5, 20],
  radius = 56,
): SunPathSample[] {
  const probe = computeSolarState(720, seasonId);
  const start = probe.sunriseMin;
  const end = probe.sunsetMin;
  const samples: SunPathSample[] = [];
  const step = 15;

  for (let m = start; m <= end; m += step) {
    const st = computeSolarState(m, seasonId);
    if (st.altitudeDeg < 0) continue;
    samples.push({
      minutes: m,
      label: st.timeFormatted,
      pointThree: [
        centerThree[0] + st.sunDirThree[0] * radius,
        centerThree[1] + st.sunDirThree[1] * radius,
        centerThree[2] + st.sunDirThree[2] * radius,
      ],
      isHourMarker: m % 60 < step,
    });
  }
  const sunsetSt = computeSolarState(end, seasonId);
  samples.push({
    minutes: end,
    label: sunsetSt.timeFormatted,
    pointThree: [
      centerThree[0] + sunsetSt.sunDirThree[0] * radius,
      centerThree[1] + Math.max(0.2, sunsetSt.sunDirThree[1]) * radius,
      centerThree[2] + sunsetSt.sunDirThree[2] * radius,
    ],
    isHourMarker: true,
  });

  return samples;
}

export interface HourlyExposurePoint {
  hour: number;
  timeLabel: string;
  altitudeDeg: number;
  azimuthDeg: number;
  northExposurePct: number;
  westExposurePct: number;
  westChajjaShadePct: number;
}

export function computeHourlyExposureCurve(seasonId: SeasonId): HourlyExposurePoint[] {
  const points: HourlyExposurePoint[] = [];
  for (let h = 6; h <= 18; h++) {
    const st = computeSolarState(h * 60, seasonId);
    points.push({
      hour: h,
      timeLabel: `${h}:00`,
      altitudeDeg: st.altitudeDeg,
      azimuthDeg: st.azimuthDeg,
      northExposurePct: Math.round(st.northDirectFactor * 100),
      westExposurePct: Math.round(st.westDirectFactor * 100),
      westChajjaShadePct: st.westChajjaShadePct,
    });
  }
  return points;
}

export function getCompassDirectionLabel(azimuthDeg: number): string {
  const dirs = [
    'North',
    'North-East',
    'East',
    'South-East',
    'South',
    'South-West',
    'West',
    'North-West',
  ];
  const idx = Math.round((((azimuthDeg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

export function getFriendlySunHeightLabel(altitudeDeg: number): string {
  if (altitudeDeg <= 0.5) return 'Below Horizon';
  if (altitudeDeg < 18) return 'Low';
  if (altitudeDeg < 48) return 'Medium';
  if (altitudeDeg < 75) return 'High';
  return 'Almost Overhead';
}

