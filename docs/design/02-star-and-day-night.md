# 02. The star, and day and night

Where the star sits decides how the sky behaves. There are three workable schemes.
All three are in the game: each ring's scheme is generated as part of its spec, so
different rings in the universe have different skies.

## Option A: star at the centre, shadow squares (Niven style)

The star sits on the axis. The ring surface always faces it, so without help it would be
noon everywhere, for ever. An inner ring of huge opaque plates orbits between star and
ring, and each plate casts a moving patch of night.

- **Sky:** the star is fixed at the zenith and never moves. No sunrise, no sunset, no
  long shadows, no natural seasons (a slow pattern in the plates can give seasons; see 12). Light is always top-down.
- **Nightfall:** a shadow edge sweeps across the land. Dusk is the partial eclipse as a
  plate slides over the star's disc, a few minutes to an hour depending on tuning.
  From a height you can watch the terminator coming.
- **Night sky:** the star is gone, the corona may glow round the plate, and the arch is
  a chain of bright day segments and dark night segments stretching up and over.
  This is the signature image of the setting.
- **Free parameters:** day length and the day to night ratio are set by plate count,
  plate size and plate speed, not by the ring's spin. Any value is plausible.
- **Weakness:** flat noon lighting all day is hard to make beautiful. Mitigations are
  rich dusk and dawn, cloud shadows, tinted plate edges, and tall terrain.
- **Only works** for rings large enough to have a star inside: great rings.

## Option B: ring orbits a star, tilted (orbital style)

The ring is small compared to its orbit and circles a star like a planet does. Its axis
is tilted so the star's light falls on the inner surface. Spin carries you through
light and dark.

- **Sky:** the star rises over the up-curving land, crosses the sky and sets. Familiar
  golden hours and long shadows. One rotation is one day.
- **Night sky:** the opposite side of the ring is in daylight and glows overhead.
- **Seasons:** possible through axis tilt and orbit.
- **Free parameters:** day length is tied to radius and gravity (1.86 million km gives
  24 hours at 1 g). Smaller rings have short days unless gravity is lower.
- **Weakness:** less strange. It reads as "a planet, bent".
- **Works for** orbitals, small rings and tuned rings.

## Option C: artificial light

No natural orbital day cycle on the inner floor. Light comes from built hardware or
mirror optics (`ArtificialLight['kind']`). Five topologies share Scheme C:

- **`axis-line`:** a bright segmented luminaire spine along an inner ring orbit (`r ~ 0.72 R`)
  with per-seed relay health and repairable segments.
- **`track-sun`:** a compact travelling solar carriage orbiting along the track.
- **`axial-rod`** (*Gundam closed-type / Side 3*): a continuous central luminous column running
  along the cylinder spin axis (`r = 0`), casting soft radial illumination symmetrically onto
  all 360 degrees of solid cylinder land.
- **`mirrors`** (*O'Neill Island Three / Gundam open-type Side 7*): alternating land and glazed
  window strips (typically 3 + 3 at 60 degrees each), lit by three exterior hinged mirror wings
  tilted around `45 degrees`. The reflected axial sun strikes each opposite land strip with local
  direction `(-sin(2*beta)*sin(delta), s_sun*cos(2*beta), sin(2*beta)*cos(delta))`, sweeping
  dawn/noon/dusk along the cylinder axis as `beta(t)` modulates, while glazed window strips
  show the starfield slowly rotating past and external mirrors hanging beyond the hull.
- **`linear-strips`** (*Rama-class*): six recessed illuminated wall trenches (three North and
  three South of the central Cylindrical Sea, spaced at 120 degrees). Because the glowing floor
  of each trench sits recessed behind bevelled lips, self-illumination is shielded near `delta = 0`
  and illuminates opposing cylinder walls via the 2D inner-cylinder view factor `|sin(delta / 2)|`.
  Supports staggered `'raman-ramp'` awakening (`t = 0` dark, North then South trenches ignite
  sequentially), `'diurnal'`, or `'steady'` operation.

- **Sky:** fully art-directed, from open mirror reflections of a spinning starfield to subterranean
  recessed glow.
- **Strength:** covers small open rings, ruins, O'Neill mirror habitats, and enclosed cylindrical
  worldships under one uniform buffer contract.
- **Weakness:** least like a planetary sky on open rings. Best tuned to the habitat shell.

## Comparison

| | A: shadow squares | B: orbital | C: artificial |
| --- | --- | --- | --- |
| Star in sky | Fixed overhead | Rises and sets | Designed |
| Lighting variety through the day | Low | High | Any |
| Strangeness | High | Medium | High |
| Night arch | Day and night checker | Bright daylit ribbon | Any |
| Ring sizes | Great rings only | Up to orbital scale | Small rings |
| Rendering difficulty | Medium (plate shadows, penumbra) | Low | Low |

## Decision

Decided by Paul on 2026-12-07 (decision 0007): all three schemes are valid, and which
one a ring has is configured or generated per world. The day and night system is a
pluggable "light source" on the ring spec.

Generation rules that follow:

- **Great rings** get scheme A. Their star is inside them, so there is no other way to
  have night.
- **Orbitals and tuned rings** get scheme B, or sometimes C.
- **Small rings** get B or C, with C more likely the smaller and stranger the ring.
- Within a scheme, the details vary per ring: plate count and day length for A, tilt
  and seasons for B, the kind of light and its state of repair for C.
- A ring may mix schemes as damage or history, for example an orbital whose builders
  added artificial light to a region.

Build order (decision 0010): shadow squares first, as the flagship; orbital second,
with both in the step 3 prototype; artificial light with the first small ring.

## Failure as content

A ring's light system can be damaged. A stalled plate gives a land of permanent night
beside a land of permanent day. A missing plate gives a region with double-length days.
These are cheap to generate and give strong regional identity and, later, survival
pressure.
