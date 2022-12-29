# Doxa examples

These models show details of the [case](../case/README.md) as small parts of their own: the [bolted seam](#bolted-seam)
that joins its halves, one of the [standoffs](#standoff) that carry the boards, and two [other joints](#other-joints)
for the halves.

## Print an example

Print the `.3mf` file from `build/` in the orientation saved in it, without supports and with at least 4 walls
(perimeters), which carry the force of the screws. Then assemble it as described below. The sizes in the tables are
variables at the top of each model.

## Versions

| Version       | Part                                        | In the case |
| ------------- | ------------------------------------------- | ----------- |
| `seam_v2`     | Joint with a tongue, and a screw with a nut | Yes         |
| `standoff_v1` | Standoff with a heat-set insert             | Yes         |
| `seam_v1`     | Joint with a cone, and a screw in an insert | No          |
| `wedge_v1`    | Joint with a wedge-shaped key               | No          |

Each version is a file of its own, such as `model/seam_v2.scad`. It reads nothing from the case, and changing it does
not change the case. Changes to the case do not reach the examples either.

- **To change a part,** copy its newest file to the next number, for example to `seam_v3.scad`, raise `version` in it,
  and add a line to the table. Never change a version that has been printed, so that you can still compare it and print
  it again.
- **To tell prints apart,** count the small dents on top: every part has as many as its version number.
- **To use a version in the case,** copy its sizes and shapes to `../case/model/case.scad`, where the sizes have the
  same names. Leave out what the file marks as set by the shape of the case or as needed only for the small model. Then
  compare the parts and update the table.

## Tasks

Enter the development shell with `nix develop`. Then run these tasks here, or in the root with the prefix `examples:`.

- `task open`: open every version in OpenSCAD
- `task build`: write every version to `build/`, as `.3mf` and `.stl`
- `task render`: draw a picture of every version to `render/`
- `task pre`: build and check the formatting
- `task test`: keep running, and repeat `pre` whenever an example changes
- `task format`: format this page
- `task update`: update the Nix inputs

`build` and `render` skip versions that have not changed.

## Bolted seam

![The two pieces of plate, with the tongue on the left one and the cutouts for the nut and the screw](render/seam_v2.png)

This is a short piece of the seam in the 10 mm thick plate of the case. A tongue on the left part (yellow) fits into a
groove in the right one (orange), so the parts cannot slide against each other. A screw goes straight through both and
ends in a nut. The plastic is only compressed, so nothing can pull out of it. The case has three of these screws, and
its tongue runs along almost the whole seam.

You need an M2 x 16 screw with a socket head, an M2 nut, two M2 washers and a 1.5 mm hex screwdriver with a ball end,
all as in the [list for the case](../case/README.md#print-and-assemble).

1. Print `build/seam_v2.3mf`.
2. Lay the two parts flat on the table and push them together.
3. Put a washer on the screw. Lay the screw into the long cutout and push it into its hole until the tip shows on the
   other side.
4. On that side, hold the second washer with tweezers in the slot at the wall, and push the screw through it. Push the
   nut into the narrow slot behind the washer, and turn the screw until the nut catches.
5. Tighten the screw gently.

| Size          | Effect                                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `tongue_gap`  | Space around the tongue. More lets the seam close without force, less keeps the parts from sliding                 |
| `seam_bevel`  | Bevel along the bottom of the seam, which makes room for the bulge that prints have there                          |
| `slot_gap`    | By how much the slots are wider than the washer and the nut. The nut slides in, but the slot keeps it from turning |
| `washer_slot` | Length of the slot for the washer                                                                                  |
| `nut_room`    | Opening for a finger behind the nut                                                                                |
| `key_room`    | Opening for the screw and the tool                                                                                 |
| `seam_wall`   | Plastic that the washers press on, on either side of the seam. More of it needs a longer screw                     |

## Standoff

![The leaning standoff on its piece of plate and, in front of it, the tile](render/standoff_v1.png)

This is one of the long standoffs near the thumbs (yellow), with a tile that stands in for the circuit board (green). In
the case, only the two standoffs at the seam are longer, by half a millimeter, but they lean less. This model has a
plate 3 mm thick instead of 10 mm, and its standoff is 3 mm longer than in the case.

You need an M2 x 5 screw with a socket head and an M2 heat-set insert, both as in the
[list for the case](../case/README.md#print-and-assemble).

1. Print `build/standoff_v1.3mf`. Slow outer walls and good cooling keep the underside of the leaning standoff clean.
2. Melt the insert into the top of the standoff. Hold the soldering iron in line with the standoff, not upright: it
   leans by 14.5°, like all standoffs under the left and the right board. That is the tenting and the slope of the case
   combined.
3. Screw the tile onto the standoff.

| Size                | Effect                                                                                                                             |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `insert_diameter`   | Hole for the insert, which sits straight and flush in it                                                                           |
| `standoff_diameter` | Width at the circuit board. More leaves more plastic around the insert, but above 7 it reaches the parts on the back of the boards |
| `insert_depth`      | Depth of the hole, so that the screw does not hit the bottom and the tile sits tight                                               |
| `standoff_taper`    | How much wider the standoff gets towards the plate. More makes it stronger against a push from the side, as do more walls          |

## Other joints

The case does not use these two. They join the halves in other ways than the [bolted seam](#bolted-seam). Both need an
M2 x 12 screw with a socket head, an M2 washer, 5 mm wide, and an M2 heat-set insert, 4 mm long, for a 3.2 mm hole.

### Screwed seam

![The two blocks on their pieces of plate, with the cone on the left one](render/seam_v1.png)

One screw goes straight across the seam and pulls the left part (yellow) and the right part (orange) together. A cone on
the left block fits into a dimple in the right one and lines them up.

1. Print `build/seam_v1.3mf`.
2. Melt the insert into the outer face of the left block. The screw then pulls it deeper into the plastic, not out of
   it.
3. Lay the two parts flat on the table and push them together.
4. Put the screw with its washer through the right block and tighten it gently.

| Size              | Effect                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `cone_gap`        | Space around the cone. More lets the seam close, less keeps the parts from sliding                   |
| `seam_bevel`      | Bevel along the bottom of the seam, which makes room for the bulge that prints have there            |
| `insert_diameter` | Hole for the insert, which sits straight in it                                                       |
| `block_height`    | Height of the blocks, with the screw halfway up. A higher screw holds the seam closed against a push |

### Wedge joint

![The two blocks with their slots and, in front of them, the key](render/wedge_v1.png)

A wedge-shaped key (red) clamps the left block (yellow) and the right block (orange) together. The model leaves out the
plate of the case.

1. Print `build/wedge_v1.3mf`.
2. Melt the insert into the upper end of the key, where the bars are thinner.
3. Scrape off what bulges at the seam. Lay the two blocks flat on the table and push them together. Press the key in
   from above, insert first, until it is tight.
4. Turn the joint over, scrape the recess flat, and gently tighten the screw with its washer.

| Size                 | Effect                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `key_fit`            | How loosely the key sits. Each 0.07 more lets it sit 1 mm lower. It may stop up to 3 mm above or below the blocks |
| `seam_bevel`         | Bevel along the bottom of the seam, which makes room for the bulge that prints have there                         |
| `insert_diameter`    | Hole for the insert, which sits straight in it                                                                    |
| `screw_recess_depth` | Depth of the recess, in which the washer lies flat and the screw head does not stick out                          |
