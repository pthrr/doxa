# Doxa case

![Front view of the case with the three boards on it](render/case.png)

The case is a 10 mm thick, 3D-printed base plate with the standoffs printed on it. The PCBs are screwed onto the
standoffs from above, and the standoffs tilt them for a more neutral hand posture. Triangular openings save plastic.
There are no walls and no switch plate.

It prints as two halves. A tongue along the seam locks them together, and three screws with nuts hold them:

![The parts pulled apart, without the boards](render/parts.png)

`model/case.scad` models it in OpenSCAD. The palm rests are in [`rest/`](../rest/README.md).

## Build

Run the tasks inside the development shell (`nix develop`). From the repository root, they have the prefix `case:`, for
example `task case:open`.

- `task open`: open the case in OpenSCAD. Press F5 for the preview, which shows the boards too.
- `task build`: write the 3D-printable parts `left` and `right` to `build/`, each as `.3mf` and `.stl`
- `task render`: redraw the two pictures above
- `task pre`: check the lints, build and check the formatting. Every commit runs it.
- `task test`: rerun `pre` whenever the case or the outlines change
- `task lint`: check only the lints
- `task format`: format the script and this page
- `task update`: update the Nix inputs

The case follows the keyboard design: it reads the outlines and the thickness of the PCBs from `../ergogen_v4/board/`.
OpenSCAD can draw an outline but cannot read points from it, so the tasks that draw the case first run
`scripts/hinge.mts`, which writes where the boards meet to `build/hinge.scad`. After a change to the keyboard design,
run `task build` in the repository root: it builds Ergogen first, then the case and the palm rests.

All sizes are variables at the top of `case.scad`, and only there. This page names them. Where it gives a number, the
number explains a choice, or you need it for buying and printing. To look at the joint in OpenSCAD, set `apart` to 30.

## Print and assemble

Try the [joint between the halves](../examples/README.md#bolted-seam) and a [standoff](../examples/README.md#standoff)
first, with two small test prints.

Besides the printed parts, the case needs:

- 14 M2 x 5 screws and 3 M2 x 16 screws, all with socket heads (3.8 mm wide)
- 14 M2 heat-set inserts, 4 mm long, for a 3.2 mm hole
- 3 M2 nuts, 4 mm wide, and 6 M2 washers, 5 mm wide and 0.3 mm thick
- a 1.5 mm hex screwdriver with a ball end, which also works at an angle

1. Print both halves with the flat side down, without supports and with at least 4 walls, because the washers press on
   the walls at the seam. Each half is about 142 x 127 x 47 mm. If its corners lift off the bed, add a brim.
2. Melt the 14 inserts into the standoffs.
3. Push the halves together, flat on the table, until the tongue of the left half sits in the groove of the right one
   and the seam is closed.
4. Put a washer on an M2 x 16 screw. Lay the screw into an opening of the right half and push it into its hole until the
   tip shows in the left half.
5. Hold a second washer with tweezers in the slot at the wall there, and push the screw through it. Push a nut into the
   narrow slot behind the washer with a fingertip, and turn the screw until the nut catches it. The slot keeps the nut
   from turning. Do the same with the other two screws.
6. Tighten the screws gently. Hold the screwdriver about 20° up, so that it clears the edge of the opening, and at the
   middle screw also about 10° sideways, past the standoff. A normal hex key fits too, for a sixth of a turn at a time.
7. Wait a day and tighten them again, because printed plastic slowly gives way under pressure.
8. Put the soldered boards onto the standoffs and screw them on. Leave the keycaps off until then: the screwdriver has
   to fit between the switches, so its shaft can be at most 4 mm wide.

To reach the screws and nuts later, turn the keyboard over. All openings go through the plate, so the boards can stay
on.

## Tilt

| Tilt                                                  | Angle | Variable   |
| ----------------------------------------------------- | ----- | ---------- |
| Outward: the little-finger side of each half is lower | 14°   | `outward`  |
| Down: the far edge is lower than the near edge        | 4°    | `downward` |

On a flat keyboard, the wrists bend towards the little finger, and the forearms twist until the palms face down. Doxa
corrects each with an angle of its own: turning the halves in the plane straightens the wrists, and tilting them outward
untwists the forearms. Turning alone hardly changes the twist [3].

Turned, 10° per half. This angle is part of the PCBs, `rotate` in `../ergogen_v4/doxa/config.yaml`:

- A review recommends 10° to 12.5°, or halves about as far apart as the shoulders [4]. With the index fingers on G and
  H, the middle fingers are only 13 cm apart, so 10° is at the low end.
- Turning from 12° to 18° straightened the wrists by only 3° more and pushed the elbows 3 cm further apart [2].

Outward, 14°:

- Microsoft compared six angles from 8° to 18°. 14° was liked best, and everybody accepted it. 16° came second, and
  fewer than half accepted 18° [5].
- Of six other keyboards, one with 14° gave the most neutral wrists and forearms, but none of them was steeper [1].
- The muscle that twists the forearm works much harder beyond a twist of about 60° [6]. At 14° outward, typists are at
  58° to 59° [2].
- A steeper tilt untwists more: typists who could choose set about 30°, which left a twist of about 40° [3]. But unless
  the fingers are strongly bent, the pressure in the carpal tunnel hardly differs between a twist of 45° and a full one
  [7]. Typists liked a keyboard with 42° least [8], and here, 30° would lift the middle by about 70 mm.
- The best result against pain comes from a keyboard with a mild tilt of 8° to 10° [9].

Down, 4°:

- On a 14° keyboard, 0° to 4° down worked best. At 8° down, the wrists got no straighter and the elbows sat higher. At
  8° up, the wrists tended to bend back more [2].
- Flat keyboards gain from a steeper slope, about 7.5° to 10° down [4, 10].

Lower keyboards are better [2], so the case stays as low as the tilt allows.

Except for [9], these studies measured posture, muscles or preference, not pain, so comfort decides. Try both angles
with a printout of [the key layout](../firmware/render/layout.svg), which has the real size at 100 %. Put each half on a
sheet of its own:

1. Before you draw the tracks, check the turning. Rest both hands on the halves, with the index fingers on G and H. If
   the hands bend towards the little fingers, turn the halves until the wrists are straight, and measure by how much.
2. Before you print the case, try 10°, 14° and 18° outward. Put a half on a board 20 cm wide and raise the thumb side by
   3.5, 4.8 or 6.2 cm.

The standoffs make both tilts, and the plate lies flat on the desk. That keeps the boards about 4 mm lower than feet
under the near edge would, but another angle needs a new print. The tilt does not change the PCBs.

## Geometry

The outer far corners of the boards are the lowest, and the thumb corners are the highest, 38 mm above them. With the
boards, the case is 55 mm high. With 8° outward, it would be 42 mm high, and with 18°, 64 mm.

The joints between the boards run at an angle, so `pcb_m` has to tilt too. `case.scad` calculates this from the two
angles:

1. It starts with the three boards flat, as Ergogen draws them.
2. It folds each half down around its joint with `pcb_m`. The hinge is at the bottom edges of the PCBs: around the top
   edges, the fold would use up the whole gap between the boards.
3. It rotates all three boards together, near end up, until the halves are level from front to back. They then tilt
   outward by exactly `outward`.
4. It rotates them further in the same direction, by `downward`.

The standoffs and the plate:

- Every screw hole in the outlines gets a standoff at right angles to its board. Straight up from the flat drawing, the
  outer standoffs would be about 4 mm off.
- `clearance` is the room between the plate and the lowest edge, for the switch pins and diodes.
- The standoffs by the thumbs are more than 30 mm high. A thin post of that height snaps easily, so the standoffs get
  wider towards the plate (`standoff_diameter`, `standoff_taper`).
- The holes in the standoffs are for M2 heat-set inserts (`insert_diameter`, `insert_depth`) and have 1.5 mm of plastic
  around them. An M2 x 5 screw reaches through the PCB and 3.4 mm into them.
- The plate reaches a little past the boards (`plate_margin`), so that it takes the hit if the keyboard bumps into
  something.
- The plate is thick (`plate_thickness`) because thickness counts more than anything else: twice as thick is eight times
  as stiff. By calculation, it bends about a sixth as far as a 3 mm plate with a rim did when you lift the keyboard by
  one side. The price is height: a 3 mm plate would put the boards 6 mm lower.
- The openings save plastic and let crumbs fall through. Three sets of straight struts, turned by 60° to each other,
  leave triangles open (`triangle_side`). Each strut runs from edge to edge, and the triangles keep the plate from
  twisting. One strut of each set runs through the middle standoff, so six struts hold it.
- The plate stays solid along its edge (`edge_width`), along the seam, and for `strut_width` around everything that
  stands on it. `opening_rounding` and `strut_rounding` round the corners, where plastic cracks first. They also remove
  openings and bits of plastic that would be too narrow.
- A half needs about 100 cm³ of plastic. Without the triangles, it would need 50 cm³ more and, by calculation, bend 40
  to 50 % less.

The joint between the halves:

- A tongue on the left half fits into a groove in the right one (`tongue_height`, `tongue_depth`, `tongue_gap`). It ends
  before both ends of the seam (`tongue_end`), so the halves can slide neither up and down nor along the seam. Its sides
  narrow by 45°, so it lines up the halves and prints without supports.
- Three M2 x 16 screws with nuts pull the halves together. They run halfway up the plate, through 6 mm of plastic on
  either side of the seam (`seam_wall`). The plastic is only pressed together, so nothing can pull out of it, as an
  insert could.
- The washers spread the force of the screws. Without them, the small screw heads would press into the plastic.
- `seam_screws` puts the screws where the openings beside them stay 2 mm away from the standoffs. A standoff stands on
  the seam, so the distances between the screws are not equal.
- `key_room` and `nut_room` are the openings for the screwdriver and for a finger behind the nut.
- The bottom edge of the seam is beveled (`seam_bevel`), because prints bulge there.

## Palm rest

The near edge is the high side, so without a palm rest the wrists bend back to reach over it. The two in
[`rest/`](../rest/README.md) continue the tilt of the case.

## References

1. D. Rempel, A. Barr, D. Brafman, E. Young (2007): The effect of six keyboard designs on wrist and forearm postures.
   Applied Ergonomics 38(3), 293-298. [Paper](https://www.sciencedirect.com/science/article/abs/pii/S0003687006000706),
   [summary](https://ergoweb.com/keyboard-design-effects-forearmwrist-posture-user-comfort-and-speed/). Only the summary
   was read.
2. D. Rempel, D. Nathan-Roberts, B. Y. Chen, D. Odell (2009): The effects of split keyboard geometry on upper body
   postures. Ergonomics 52(1), 104-111. [DOI](https://doi.org/10.1080/00140130802481040),
   [PDF](https://stacks.cdc.gov/view/cdc/216459/cdc_216459_DS1.pdf)
3. R. W. Marklin, G. G. Simoneau, J. F. Monroe (1999): Wrist and forearm posture from typing on split and vertically
   inclined computer keyboards. Human Factors 41(4), 559-569.
   [PDF](https://stacks.cdc.gov/view/cdc/191592/cdc_191592_DS1.pdf)
4. R. W. Marklin, G. G. Simoneau (2004): Design features of alternative computer keyboards: a review of experimental
   data. Journal of Orthopaedic & Sports Physical Therapy 34(10), 638-649.
   [DOI](https://doi.org/10.2519/jospt.2004.34.10.638), [abstract](https://epublications.marquette.edu/mechengin_fac/3).
   Only the abstract and excerpts were read.
5. G. G. Jones, H. E. McLoone (2008): Ergonomic keyboard apparatus. US patent 7,338,224, Microsoft.
   [Patent](https://patents.google.com/patent/US7338224B2/en), table II. Only a summary was read. The percentages
   suggest about 13 testers.
6. H.-M. Chen, C.-T. Leung (2007): The effect on forearm and shoulder muscle activity in using different slanted
   computer mice. Clinical Biomechanics 22(5), 518-523. [DOI](https://doi.org/10.1016/j.clinbiomech.2007.01.006). The
   60° come from an older study it cites, which was not read: P. Zipp and others (1983): Keyboard design through
   physiological strain measurements. Applied Ergonomics 14, 117-122.
7. D. Rempel, J. M. Bach, L. Gordon, Y. So (1998): Effects of forearm pronation/supination on carpal tunnel pressure.
   Journal of Hand Surgery 23A(1), 38-42. [PDF](https://stacks.cdc.gov/view/cdc/191137/cdc_191137_DS1.pdf)
8. A. Zecevic, D. I. Miller, K. Harburn (2000): An evaluation of the ergonomics of three computer keyboards. Ergonomics
   43(1), 55-72. [Abstract](https://www.tandfonline.com/doi/abs/10.1080/001401300184666). Only excerpts were read.
9. P. Tittiranonda and others (1999): Effect of four computer keyboards in computer users with upper extremity
   musculoskeletal disorders. American Journal of Industrial Medicine 35, 647-661.
   [Abstract](https://www.semanticscholar.org/paper/Effect-of-Four-Computer-Keyboards-in-Computer-Users-Tittiranonda-Rempel/e3aa948e6fcbf3e626147f2a27f7804c36318ee5).
   Only excerpts were read. The tilt of its best keyboard, the Microsoft Natural, is 8° in [5] and 10° in A. M. Anderson
   and others (2009): Analysis of alternative keyboards using learning curves. Human Factors 51(1), 35-45.
   [PDF](https://stacks.cdc.gov/view/cdc/216747/cdc_216747_DS1.pdf)
10. M. A. Woods (2002): Effects of negatively sloped keyboard wedges on user performance and perceptions. Master's
    thesis, Virginia Tech. [Thesis](https://vtechworks.lib.vt.edu/items/d4aa9ad7-b520-44ae-8437-f0e842f4f428). Only the
    abstract was read.
