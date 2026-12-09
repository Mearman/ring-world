import type { Seed } from './ids.ts';

/** The ring classes that ship today. */
export type KnownRingClass = 'great' | 'orbital' | 'small' | 'bishop' | 'tuned';
/** Enclosed O'Neill, Rama, and Topopolis cylinder habitats that ship alongside open rings. */
export type KnownCylinderClass = 'oneill' | 'colony-closed' | 'rama' | 'topopolis';
/** The star classes that ship today. */
export type KnownStarClass = 'yellow' | 'orange' | 'red' | 'white' | 'binary';
/**
 * A ring class id: the name of a file in @arcward/content `ring-classes/`. The set is
 * open (decision 2026-12-08-open-ring-classes): adding a class is adding a file, so code
 * must not switch on these names. Behaviour comes from the class's data.
 */
export type RingClass = KnownRingClass | (string & {});
/** A star class id: the name of a file in @arcward/content `star-classes/`. Open, like RingClass. */
export type StarClass = KnownStarClass | (string & {});
export type LightKind = 'squares' | 'orbital' | 'artificial';
export type ArtificialLightKind =
  | 'axis-line'
  | 'track-sun'
  | 'axial-rod'
  | 'linear-strips'
  | 'mirrors';
export type LinearStripCycleMode = 'raman-ramp' | 'diurnal' | 'steady';
export type EnclosureKind = 'open-rim' | 'enclosed';
export type EndcapShape = 'flat' | 'hemisphere' | 'bowl';
export type EndcapFeatures = 'none' | 'docking-hub' | 'rama-poles' | 'mountain-barrier';
export type WindowDeckMode = 'walkable' | 'walled';
export type MacroLayoutKind = 'standard' | 'annular-sea' | 'topopolis-rivers';
export type Condition = 'pristine' | 'weathered' | 'failing' | 'wrecked';
export type Rgb = readonly [number, number, number];

/** Scheme A (02): plates on an inner ring between the star and the ring. */
export interface ShadowPlates {
  count: number;
  /** Radius of the plate ring, metres. */
  plateRadiusM: number;
  /** Fraction of the plate ring's circle each plate covers, radians of arc. */
  angularLength: number;
  /** Time for the plate ring to turn once relative to the ring surface, seconds. */
  periodS: number;
  /** Starting angle of plate 0, radians. */
  phase: number;
}

/** Scheme B (02): the ring orbits a star with a tilted axis; one rotation is one day. */
export interface OrbitalLight {
  tiltRad: number;
  dayLengthS: number;
  phase: number;
}

/** Scheme C (02): built light. `condition` 1 = working, 0 = dead. */
export interface ArtificialLight {
  kind: ArtificialLightKind;
  dayLengthS: number;
  phase: number;
  condition: number;
  /** `mirrors` (O'Neill / Gundam open-type): number of alternating land + window strip pairs. */
  stripCount?: number;
  /** `mirrors`: fraction of each strip pair that is glazed window, in [0, 0.7]. */
  windowFraction?: number;
  /** `mirrors`: angular phase of land strip 0 centre, radians. */
  stripPhaseRad?: number;
  /** `mirrors`: +1 if the axial Sun lies at +u, -1 if at -u. */
  sunwardSign?: 1 | -1;
  /** `mirrors`: [dawnDuskTiltRad, noonTiltRad] hinge tilt range around 45 deg. */
  tiltRangeRad?: readonly [number, number];
  /** `mirrors`: mirror petal length divided by habitat length W. */
  mirrorLengthOverW?: number;
  /** `linear-strips` (Rama): total recessed trenches (typically 6 = 3 North + 3 South). */
  trenchCount?: number;
  /** `linear-strips`: trench circumferential half-width, radians. */
  stripHalfWidthRad?: number;
  /** `linear-strips`: normalised gap across u = 0 (e.g. Cylindrical Sea clearance). */
  midbandGapNorm?: number;
  /** `linear-strips`: diurnal intensity / ignition profile. */
  cycleMode?: LinearStripCycleMode;
}

export type LightScheme =
  | { kind: 'squares'; plates: ShadowPlates }
  | { kind: 'orbital'; orbit: OrbitalLight }
  | { kind: 'artificial'; artificial: ArtificialLight };

export interface StarSpec {
  starClass: StarClass;
  /** Luminosity in units of the Sun's. */
  luminositySun: number;
  /** Linear RGB, not gamma encoded. */
  colorRGB: Rgb;
  /** Angular radius as seen from the ring surface, radians. */
  angularRadiusRad: number;
}

export interface AtmosphereSpec {
  /** Relative to Earth sea level, 1 = Earth. */
  density: number;
  tintRGB: Rgb;
  /** Art-directed haze strength, 0 = clear. */
  haze: number;
}

/** Parametric hull & aperture structure of a ring or enclosed cylinder habitat. */
export interface RingShell {
  enclosure: EnclosureKind;
  endcapShape: EndcapShape;
  endcapFeatures: EndcapFeatures;
  /** Number of alternating land + window strip pairs (0 = solid 360-degree wall). */
  stripCount: number;
  /** Fraction of each strip pair that is glazed window, in [0, 0.7] (0 when stripCount = 0). */
  windowFraction: number;
  /** Angular phase of land strip 0 centre, radians. */
  stripPhaseRad: number;
  /** Whether glazed window strips are walkable transparent decks or bounded by retaining walls. */
  windowDeck: WindowDeckMode;
  /** Macro axial terrain layout (`standard`, `annular-sea`, or `topopolis-rivers`). */
  macroLayout: MacroLayoutKind;
  /** Terrain vertical relief multiplier in (0, 1] scaled for small cylinders (1 on open rings). */
  reliefScale: number;
}

/** Everything that defines a ring (03). Generated by @arcward/ringspec from a name or seed. */
export interface RingSpec {
  gen: string;
  name: string;
  seed: Seed;
  ringClass: RingClass;
  radiusM: number;
  widthM: number;
  /** Always a whole multiple of CIRC_QUANTUM_M (open rings) or MIN_CIRC_QUANTUM_M (enclosed cylinders); radiusM = circumferenceM / 2π. */
  circumferenceM: number;
  gravityG: number;
  spinMps: number;
  rotationS: number;
  star: StarSpec;
  light: LightScheme;
  oceanFraction: number;
  atmosphere: AtmosphereSpec;
  condition: Condition;
  rimWallHeightM: number;
  /** Present on enclosed cylinders or when shell overrides are active; omitted on default open rings. */
  shell?: RingShell;
}

/** Hand-set properties from the URL (07). Anything absent comes from the name. */
export interface RingOverrides {
  ringClass?: RingClass;
  radiusM?: number;
  widthM?: number;
  light?: LightKind;
  artificialKind?: ArtificialLightKind;
  dayLengthS?: number;
  gravityG?: number;
  oceanFraction?: number;
  starClass?: StarClass;
  enclosure?: EnclosureKind;
  endcapShape?: EndcapShape;
  endcapFeatures?: EndcapFeatures;
  stripCount?: number;
  windowFraction?: number;
  windowDeck?: WindowDeckMode;
  macroLayout?: MacroLayoutKind;
  cycleMode?: LinearStripCycleMode;
  spinMps?: number;
}

/** `${gen}:${seed as 16 hex digits}:${hash of canonical overrides}`. Built by ringspec.ringKey. */
export type RingKey = string;
