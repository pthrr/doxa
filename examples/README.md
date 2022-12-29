# Doxa examples

Small prints that show whether something works before it goes into the keyboard design and you print all of it. So far,
there are four, all for the [case](../case/README.md): the bolted seam that holds its two halves together, one of the
standoffs that the boards are screwed onto, and two earlier joints, a wedge and a screwed seam.

## Versions

Every example stands alone: it reads nothing from the design, and changing it changes nothing there. Each version is a
file of its own, such as `model/wedge_v1.scad`.

| Version       | What is new                               | Printed | In the design |
| ------------- | ----------------------------------------- | ------- | ------------- |
| `wedge_v1`    | The first joint                           | Not yet | No            |
| `standoff_v1` | The first standoff                        | Not yet | Yes           |
| `seam_v1`     | A joint without a wedge                   | Not yet | No            |
| `seam_v2`     | A tongue, and a nut instead of the insert | Not yet | Yes           |

- **Improve it:** copy the newest file to the next number, for example to `wedge_v2.scad`, raise `version` in it, and
  add a line to the table. A version that has been printed stays as it is, so that it can be compared and printed again.
- **Tell the prints apart:** every part has as many small dents as its version. They are on top while it prints.
- **Use it in the design:** copy its sizes and shapes to `../case/model/case.scad`, where the sizes have the same names.
  What the file lists as set by the shape of the case or only for the test print stays out. Then compare the parts and
  update the table.

The other way round, a change to the case does not reach the examples.

## Tasks

Run them inside the development shell (`nix develop`). From the repository root, they have the prefix `examples:`, for
example `task examples:build`.

- `task open`: open every version in OpenSCAD
- `task build`: write every version to `build/`, 3D-printable, as `.3mf` and `.stl`
- `task render`: draw a picture of every version to `render/`
- `task pre`: build and check the formatting. Every commit runs it.
- `task test`: rerun `pre` whenever an example changes
- `task format`: format this page
- `task update`: update the Nix inputs

`build` and `render` leave versions that have not changed as they are.

## Wedge joint

![The two blocks with their slots and, in front of them, the key](render/wedge_v1.png)

This joint is no longer in the case. Print it only if you want to compare it with the [bolted seam](#bolted-seam).

The left (yellow) and the right block (orange) around one key, and the key (red). The plate of the case is missing. So
this shows whether the parts fit, but not how stiff the whole base is.

You need an M2 x 12 screw with a socket head, an M2 washer, 5 mm wide, and an M2 heat-set insert, 4 mm long, for a 3.2
mm hole.

1. Print `build/wedge_v1.3mf` as it lies there, without supports and with at least 4 walls. Use the plastic, the nozzle
   and the layer height that you want to use for the case.
2. Melt the insert into the upper end of the key, where the bars are thinner.
3. Push the two blocks together, flat on the table, and press the key in from above until it is tight, with the insert
   first.
4. Turn the joint over and screw in the screw with its washer, gently.

Then check the joint. If something does not fit, change the size in a new version:

| Check                                                       | If not                                                        |
| ----------------------------------------------------------- | ------------------------------------------------------------- |
| The key stops at most 3 mm above or below the blocks        | Raise `key_fit` by 0.07 for every mm that it should sit lower |
| The seam is closed, and the blocks do not move              | Scrape off what bulges at the seam, or raise `seam_bevel`     |
| The insert sits straight, and the key around it is whole    | Change `insert_diameter`                                      |
| The washer lies flat, and the screw head does not stick out | Scrape the recess flat, or raise `screw_recess_depth`         |

## Screwed seam

![The two blocks on their pieces of plate, with the cone on the left one](render/seam_v1.png)

This joint is no longer in the case either.

One screw goes straight across the seam and pulls the left (yellow) and the right part (orange) together. A cone on the
left block fits into a dimple in the right one and lines them up.

You need an M2 x 12 screw with a socket head, an M2 washer, 5 mm wide, and an M2 heat-set insert, 4 mm long, for a 3.2
mm hole.

1. Print `build/seam_v1.3mf` as it lies there, without supports and with at least 4 walls. Use the plastic, the nozzle
   and the layer height that you want to use for the case.
2. Melt the insert into the outer face of the left block. The screw then pulls it deeper into the plastic, not out.
3. Push the two parts together, flat on the table.
4. Put the screw with its washer through the right block and tighten it, gently.
5. Hold one part and push the other one firmly up and down.

Then check the joint. If something does not fit, change the size in a new version:

| Check                                                        | If not                                                       |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| The seam is closed                                           | Raise `cone_gap`, or `seam_bevel` if it bulges at the bottom |
| The parts do not slide against each other                    | Lower `cone_gap`                                             |
| The insert sits straight, and the plastic around it is whole | Change `insert_diameter`                                     |
| The seam stays closed when you push                          | Raise `block_height`, which moves the screw up               |

## Bolted seam

![The two pieces of plate, with the tongue on the left one and the openings for the nut and the screw](render/seam_v2.png)

A short piece of the seam in the 10 mm thick plate of the case. A tongue on the left part (yellow) fits into a groove in
the right one (orange), so the parts cannot slide against each other. A screw goes straight through both and ends in a
nut. The plastic is only pressed together, so nothing can pull out of it. The case has three such screws and a tongue
along almost the whole seam.

You need an M2 x 16 screw with a socket head, an M2 nut, two M2 washers and a 1.5 mm hex screwdriver with a ball end,
all as in the [list for the case](../case/README.md#print-and-assemble).

1. Print `build/seam_v2.3mf` as it lies there, without supports and with at least 4 walls. Use the plastic, the nozzle
   and the layer height that you want to use for the case.
2. Push the two parts together, flat on the table.
3. Put a washer on the screw, lay the screw into the long opening and push it into its hole until the tip shows on the
   other side.
4. Hold the second washer with tweezers in the slot at the wall there, and push the screw through it. Push the nut into
   the narrow slot behind the washer, and turn the screw until the nut catches it.
5. Tighten the screw gently. Hold one part and push the other one firmly up and down.

Then check the joint. If something does not fit, change the size in a new version:

| Check                                                      | If not                                                         |
| ---------------------------------------------------------- | -------------------------------------------------------------- |
| The seam closes without force                              | Raise `tongue_gap`, or `seam_bevel` if it bulges at the bottom |
| The parts do not slide against each other                  | Lower `tongue_gap`                                             |
| The nut slides into its slot, but does not turn in it      | Raise `slot_gap` if it is too tight, lower it if the nut turns |
| The washer fits into its slot                              | Raise `washer_slot`                                            |
| You reach the nut with a finger, and the screw with a tool | Raise `nut_room` or `key_room`                                 |
| The washers do not press into the plastic, the walls hold  | Print more walls, or raise `seam_wall` and use a longer screw  |

## Standoff

![The leaning standoff on its piece of plate and, in front of it, the tile](render/standoff_v1.png)

One of the four long standoffs by the thumbs (yellow) and a tile that stands in for the board (green). The two at the
seam are half a millimetre longer, but they lean less. It stands free, as in the case. There, the plate is 10 mm thick
and the standoff 1 mm shorter, so this test is a little stricter.

You need an M2 x 5 screw with a socket head and an M2 heat-set insert, both as in the
[list for the case](../case/README.md#print-and-assemble).

1. Print `build/standoff_v1.3mf` as it lies there, without supports, with the same settings as the case.
2. Melt the insert into the top of the standoff. Hold the soldering iron in line with the standoff, not upright: it
   leans by 14.5°, like all standoffs under the left and the right board.
3. Screw the tile onto the standoff.
4. Hold the plate down and push the top of the standoff firmly sideways, in all directions.

Then check the standoff. If something does not fit, change the size in a new version:

| Check                                                                | If not                                                                                                         |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| The underside of the leaning standoff is clean                       | Print the outer walls slower, or cool more                                                                     |
| The insert is straight and flush, and the plastic around it is whole | Change `insert_diameter`, or raise `standoff_diameter` to 7 at most: parts on the back of the boards are close |
| The tile sits tight, and the screw does not hit the bottom           | Raise `insert_depth`                                                                                           |
| The standoff does not crack when you push it                         | Print more walls, or raise `standoff_taper`                                                                    |
