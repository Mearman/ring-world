# 01. Physics and scale

## The basic idea

A ring spins around its axis. On the inner surface, spin feels like gravity pointing
outward, away from the axis, which is "down". The surface faces the axis, so the middle
of the ring is "up". Rim walls at both edges hold the air in.

Formulas (r = radius, w = width, g = surface gravity):

- Spin speed: `v = sqrt(g * r)`
- Rotation period: `T = 2 * pi * r / v`
- Area: `A = 2 * pi * r * w`
- How far the ground has risen at distance d ahead of you (small d): `rise = d^2 / (2 * r)`
- A point a fraction of the way round the ring, at angle phi from you, appears at
  elevation `phi / 2` above level, at distance `2 * r * sin(phi / 2)`.
- Apparent width of the arch there: `w / (2 * r * sin(phi / 2))` radians.
- Atmospheric scale height (Earth-like air): `H = H_0 * (g_0 / g)`, with `H_0 = 8.5 km`
  at `g_0 = 9.80665 m/s^2`. Rim walls must stand at least `12 * H` tall to hold the air
  (`102 km` at `1 g`, `204 km` at `0.5 g`).
- Self-buckling trunk height (Greenhill): `h_crit` scales as `(E * d^2 / (rho * g))^(1/3)`
  for wood stiffness `E`, density `rho` and trunk diameter `d`. Holding trunk diameter `d`
  fixed gives `h / h_0 = (g / g_0)^(-1/3)` (`~1.5x` at `0.3 g`, `~0.87x` at `1.5 g`);
  holding trunk proportions `d / h` fixed gives `h / h_0 = (g / g_0)^(-1)`.

## Four reference sizes

All at 1 g. Figures computed from the formulas above.

| | Great ring (Niven scale) | Orbital (Banks scale) | Small ring (Halo scale) | Bishop ring |
| --- | --- | --- | --- | --- |
| Radius | 153 million km | 1.86 million km | 5,000 km | 1,000 km |
| Width | 1.6 million km | about 6,000 km | 320 km | 500 km |
| Spin speed | 1,225 km/s | 135 km/s | 7 km/s | 3.13 km/s |
| Rotation period | 9.1 days | 24 hours | 75 minutes | 33.4 minutes |
| Area | 3 million Earths | 137 Earths | 2% of Earth | 0.6% of Earth |
| Star | At the centre | Ring orbits it | Ring orbits it, or artificial light | Ring orbits it, or artificial light |
| Ground rise 100 km ahead | 3 cm | 2.7 m | 1 km | 5 km |
| Ground rise 1,000 km ahead | 3 m | 270 m | 100 km | wraps round |
| Arch width overhead | 0.3 degrees | 0.1 degrees | 1.8 degrees | 14 degrees |

For comparison, the Sun and Moon are each about 0.5 degrees wide in Earth's sky.

## What you would actually see

This is the most important finding of the design phase, because it is not what most
ringworld art shows.

**On a great ring** the ground is flat to the eye. There is no horizon in the two spin
directions: the land simply continues until haze swallows it. Above the haze the arch
emerges, tens of degrees wide near its base, narrowing to a thread thinner than the Moon
as it passes overhead behind the star. An Earth-sized continent on the arch is far too
small to see. What you can see is banding: ocean and land at the scale of many Earths,
and the checker pattern of day and night. The grandeur is real but abstract, a clean
blue-white ribbon. To the two sides, the rim walls are 800,000 km away and invisible.

**On an orbital** the picture is similar but thinner: flat ground, a bright hairline
arch. Its strength is the sky: a real sunrise and sunset, and at night the far side of
the ring is in daylight and shines.

**On a small ring** the ground visibly curls upward within a few tens of kilometres.
You can see rivers, coasts and cloud systems on the rising land, then on the arch
directly overhead, a few thousand kilometres away. It is the most immediately dramatic
view, and the least vast. You could walk round it.

**A tuned ring** is an option the physics allows: choose radius and width for the
picture. For example radius 100,000 km and width 20,000 km gives ground that looks flat
underfoot (50 m of rise at 100 km), an arch 6 degrees wide overhead, 25 Earths of area,
and a 5.6 hour rotation. The star cannot sit inside it, so it would use the orbital day
and night scheme, which makes the rotation period its day length.

Paul decided (0009) that all of these are in the game as ring classes. Which one a new
player sees first is open decision D1.

## Walking physics and controllable spin

- Apparent gravity on the inner deck comes directly from the ring or cylinder's spin rate
  (`v = omega * r`), giving `g(r_eff) = (omega * r_eff + v_s)^2 / r_eff`:
  - Changing the live spin rate (`0` up to `4 g`, via `?spin=<m/s>` or the HUD `Spin`
    control) changes simulated gravity quadratically (`g` scales as `v^2 / r`). Stopping spin
    (`v = 0`) drops simulated gravity to `0 g`.
  - Moving outward/inward radially (`+h`) reduces effective radius (`r_eff = r - h`), so
    spinward and radial motion experience full rotating-frame **Coriolis deflection**
    (`a_s = 2 * omega * v_h + v_s * v_h / r_eff`) and **Eötvös apparent weight changes**
    (most noticeable on compact O'Neill and Rama cylinders when jumping or gliding).
- The ring itself needs impossible material strength at great ring scale, and a ring
  around a star is not gravitationally stable without station-keeping. Both are accepted
  as givens of the setting, and both are useful lore hooks.

## Atmosphere

Air is held by spin gravity and rim walls, so it forms a layer about as deep as Earth's
over a flat floor. Consequences for the look:

- Looking along the ground you look through far more air than on a planet, because the
  ground never curves away. Distant land fades into haze instead of dropping below a horizon.
- Looking up you see through one thin layer, then vacuum, then the arch. The arch has
  its own thin blue skin of air when seen from far away.
- Realistic haze would hide a lot. How clear to make the air is an art direction choice.

On an **enclosed cylinder** (`enclosure = 'enclosed'`), endcaps seal both ends, so the air
fills the entire interior volume all the way across the axis (`r = 0`). Centrifugal gravity
decreases linearly with radius toward the axis (`g(h) = g_rim * (1 - h / r)`), giving an
exact hydrostatic density profile:

- Axis air density ratio: `rho(r) / rho(r_wall) = exp(-(r_wall^2 - r^2) / (2 * r_wall * H))`
- At the axis (`r = 0`): `rho(0) / rho(r_wall) = exp(-r_wall / (2 * H))` (`0.7945` for an O'Neill
  Island Three at 1 g, `0.7728` for a Rama-class cylinder at 0.56 g).

## Enclosed cylinders & topopolis segments (O'Neill, Rama, and Heaven's River)

Small closed-end habitats and star-circling topopolis segments follow the same spin formulas with circumferences quantised to a whole power-of-two tile grid (`MIN_CIRC_QUANTUM_M = 4,096 m` level-6 tiles, up to `32,768 m` level-9 tiles for larger bores).

| | O'Neill open (Island Three / Side 7) | Colony closed (Side 3) | Rama-class | Topopolis (Heaven's River segment) |
| --- | --- | --- | --- | --- |
| Circumference (`C`) | 24,576 m | 20,480 m | 49,152 m | 557,056 m |
| Radius (`r = C / 2 pi`) | 3.91 km (`3,911.39 m`) | 3.26 km (`3,259.49 m`) | 7.82 km (`7,822.78 m`) | 88.66 km (`88,658.22 m`) |
| Diameter (`D = 2 r`) | 7.82 km | 6.52 km | 15.65 km | 177.32 km (~110 mi) |
| Length (`w`) | 32.77 km (`32,768 m`) | 32.77 km (`32,768 m`) | 50.00 km (`50,000 m`) | 901.12 km (`901,120 m`, ~560 mi) |
| Gravity (`g`) | 1.00 g | 1.00 g | 0.56 g | 0.86 g |
| Spin speed (`v`) | 195.85 m/s | 178.79 m/s | 207.27 m/s | 864.71 m/s (1,934 mph) |
| Rotation period (`T`) | 125.5 s (0.478 RPM) | 114.5 s (0.524 RPM) | 237.1 s (3.95 min, 0.253 RPM) | 644.2 s (10.74 min, 0.093 RPM) |
| Interior area (`A`) | 805.3 km^2 | 671.1 km^2 | 2,457.6 km^2 | 501,974 km^2 (per segment) |
| Ground rise 1 km ahead | 127.8 m | 153.4 m | 63.9 m | 5.64 m |
| Axis air density (`rho(0) / rho(r)`) | 0.7945 | 0.8255 | 0.7728 | 0.0113 |

## Leaving the ring

The ground is moving sideways at the spin speed. Anything released below or beyond the
ring departs on a straight line at that speed (1,225 km/s on a great ring). Getting off
means going over or through a rim wall, or through the floor, and matching speed with
the ring is the hard part of arriving. This shapes the later travel design: likely
places are rim wall ports and structures at the axis.
