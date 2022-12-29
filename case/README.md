# Doxa case

![Front view of the case with the three boards on it](render/case.png)

The case is a 10 mm thick base plate with standoffs, 3D-printed as one piece per half. The circuit boards are screwed
onto the standoffs from above, and the standoffs tilt them so that your hands rest in a more neutral posture. There are
no walls and no switch plate. Triangular cutouts save plastic.

A tongue along the seam aligns the two halves, and three screws with nuts hold them together:

![The parts pulled apart, without the boards](render/parts.png)

The model is `model/case.scad`, written in OpenSCAD. The matching palm rests are in [`rest/`](../rest/README.md).

## Tasks

Enter the development shell with `nix develop`. Then run these tasks here, or in the root with the prefix `case:`.

- `task open`: open the case in OpenSCAD. Press F5 for a preview that includes the boards.
- `task build`: write the printable parts `left` and `right` to `build/`, each as `.3mf` and `.stl`. The repository
  already contains them, so you only need this after a change.
- `task render`: redraw the two pictures above
- `task pre`: run the linters, build and check the formatting
- `task test`: keep running, and repeat `pre` whenever the case or the outlines change
- `task lint`: only run the linters
- `task format`: format the script and this page
- `task update`: update the Nix inputs

The case follows the keyboard design: it reads the outlines and the thickness of the boards from `../ergogen_v4/board/`.
After a design change, run `task build` in the root of the repository. It builds the design first, then the case and the
palm rests.

OpenSCAD can draw an outline but cannot read points from it. The tasks therefore run `scripts/hinge.mts` first, which
writes the line where the boards meet to `build/hinge.scad`.

All sizes are variables at the top of `case.scad`, and this page refers to them by name. It only repeats a number where
the number explains a choice, or where you need it for buying or printing. To look at the joint in OpenSCAD, set `apart`
to 30.

## Print and assemble

Besides the printed parts, you need:

- 14 M2 x 5 screws and 3 M2 x 16 screws, all with socket heads (3.8 mm wide)
- 14 M2 heat-set inserts, 4 mm long, for a 3.2 mm hole
- 3 M2 nuts, 4 mm wide, and 6 M2 washers, 5 mm wide and 0.3 mm thick
- a 1.5 mm hex screwdriver with a ball end, which also works at an angle. Its shaft may be at most 4 mm wide, to fit
  between the switches.
- rubber feet, if you use the palm rests: the [same ones as there](../rest/README.md#make-the-palm-rests), so that both
  stand at the same height

Then:

1. Print both halves with the flat side down and without supports. Set at least 4 walls (perimeters) in the slicer,
   because the washers press on the plastic at the seam. The left half, the larger one, is about 144 x 127 x 45 mm. If
   the corners lift off the bed, add a brim.
2. Melt the 14 inserts into the standoffs. Hold the soldering iron in line with each standoff, not upright, because the
   standoffs lean.
3. Lay the halves flat on the table and push them together until the tongue of the left half sits in the groove of the
   right one and the seam is closed.
4. Put a washer on an M2 x 16 screw. Lay the screw into a cutout of the right half and push it into its hole until the
   tip shows in the left half.
5. In the left half, hold a second washer with tweezers in the slot at the wall, and push the screw through it. With a
   fingertip, push a nut into the narrow slot behind the washer, and turn the screw until the nut catches. The slot
   keeps the nut from turning. Repeat steps 4 and 5 for the other two screws.
6. Tighten the screws gently. Raise the handle of the screwdriver by about 20°, so that the shaft clears the edge of the
   cutout. At the middle screw, also swing it about 10° sideways, past the standoff. A normal hex key works too, a sixth
   of a turn at a time.
7. Tighten the screws again after a day, because printed plastic slowly gives way under pressure.
8. Screw the soldered boards onto the standoffs. Fit the keycaps only after that, because the screwdriver has to reach
   between the switches.

To reach the seam screws and nuts later, turn the keyboard over. All cutouts go through the whole plate, so the boards
can stay on.

## Angles

A flat, straight keyboard strains the arms in two ways: the wrists bend towards the little fingers, and the forearms
twist until the palms face down. Doxa corrects each with an angle of its own. Rotating the halves straightens the
wrists, and tilting them outward, called tenting, untwists the forearms. Rotation alone hardly reduces the twist [3].
The sizes follow from the studies below. Most of them measured posture, muscle activity or preference, and one measured
pain [9].

| Angle    | What it does                               | Size | Set by                                       |
| -------- | ------------------------------------------ | ---- | -------------------------------------------- |
| Rotation | Turns each half on the desk                | 10°  | `rotate` in `../ergogen_v4/doxa/config.yaml` |
| Tenting  | Lowers the little-finger side of each half | 14°  | `outward` in `case.scad`                     |
| Slope    | Lowers the far edge of the keyboard        | 4°   | `downward` in `case.scad`                    |

Tenting and slope come from the length of the standoffs, while the plate lies flat on the desk. This keeps the boards
about 4 mm lower than feet under the near edge would.

To change an angle, change its variable and run `task build` in the root of the repository. What you have to make again
depends on the angle:

- **Tenting or slope:** the case and the palm rests. The circuit boards stay the same.
- **Rotation:** the circuit boards as well, because it is part of them. Continue with
  [what to do in `pcb/`](../pcb/README.md#when-the-design-changes).

### Why 10° of rotation

- A review recommends 10° to 12.5°, or halves about as far apart as the shoulders [4]. Doxa's halves are much closer
  together: with the index fingers on G and H, the middle fingers are only 13 cm apart.
- Much more would gain little: going from 12° to 18° straightened the wrists by only 3° more, and pushed the elbows 3 cm
  further apart [2].

### Why 14° of tenting

- Microsoft compared six angles from 8° to 18°. Testers liked 14° best, and all of them accepted it. 16° came second,
  and fewer than half accepted 18° [5].
- In a comparison of six keyboards, one with 14° gave the most neutral wrists and forearms. None of the others was
  steeper, though [1].
- The muscle that twists the forearm works much harder beyond a twist of about 60° [6]. With 14° of tenting, typists are
  at 58° to 59° [2].
- Steeper tenting untwists the forearms further: typists who could choose set about 30°, which left a twist of about 40°
  [3]. However, unless the fingers are strongly bent, the pressure in the carpal tunnel hardly differs between a twist
  of 45° and a full one [7], and typists liked a keyboard with 42° least [8]. On Doxa, 30° would also put the middle
  about 70 mm above the outer edges.
- The best result against pain comes from a keyboard with a mild 8° to 10° [9].

### Why 4° of slope

- On a keyboard with 14° of tenting, sloping it 0° to 4° down worked best. At 8° down, the wrists got no straighter and
  the elbows sat higher. At 8° up, the wrists tended to bend back more [2].
- Flat keyboards benefit from a steeper slope of about 7.5° to 10° down [4, 10].

Lower keyboards are better [2], so the standoffs are only as long as the angles require.

## Geometry

The outer far corners of the boards are the lowest points. The thumb corners are the highest, 38 mm above them. With the
boards, the case is 53 mm high. With 8° of tenting it would be 40 mm high, and with 18° it would be 62 mm.

### Tilting the boards

The joints between the boards run at an angle, so the middle board has to tilt too. `case.scad` calculates its position
from `outward` and `downward`:

1. Start with the three boards flat, as Ergogen draws them.
2. Fold each outer board down around its joint with the middle board. The hinge is at the bottom edges of the boards:
   around the top edges, the fold would use up the whole gap between them.
3. Raise the near end of all three boards together until the halves are level from front to back. They now tilt outward
   by exactly `outward`.
4. Keep rotating in the same direction by `downward`.

### Standoffs

- Every screw hole gets a standoff at a right angle to its board. If you placed the outer standoffs straight above the
  flat drawing instead, they would be about 4 mm off.
- `clearance` is the space between the plate and the lowest corner of the boards. The switch pins stick out 1.7 mm below
  the boards, but they sit further in, where the tilted boards are higher. They therefore end no lower than the corner,
  and 2 mm keep everything off the plate.
- The standoffs near the thumbs are more than 30 mm high, and a thin post of that height snaps easily. All standoffs
  therefore get wider towards the plate (`standoff_diameter`, `standoff_taper`).
- Each standoff holds an M2 heat-set insert (`insert_diameter`, `insert_depth`) with 1.5 mm of plastic around it. An M2
  x 5 screw goes through the board and 3.4 mm into the insert.

### Plate

- The plate extends slightly beyond the boards (`plate_margin`), so that it takes the hit if the keyboard bumps into
  something.
- Thickness matters most for stiffness (`plate_thickness`): twice as thick is eight times as stiff. By calculation, the
  plate bends about a sixth as far as a 3 mm plate with a rim when you lift the keyboard by one side. The price is
  height, because a 3 mm plate would put the boards 7 mm lower.
- The cutouts save plastic and let crumbs fall through. They are what remains between three sets of straight struts at
  60° to each other (`triangle_side`). Each strut runs from edge to edge, and the triangles keep the plate from
  twisting. One strut of each set passes through the middle standoff, which is therefore held from six sides.
- The plate stays solid along its edge (`edge_width`), along the seam, and for `strut_width` around everything that
  stands on it. `opening_rounding` and `strut_rounding` round the corners, where plastic cracks first. They also remove
  cutouts and bits of plastic that would be too narrow.
- Each half needs about 100 cm³ of plastic. Without the cutouts, it would need another 50 cm³ and, by calculation, bend
  40 to 50 % less.

### Joint between the halves

- A tongue on the left half fits into a groove in the right one (`tongue_height`, `tongue_depth`, `tongue_gap`). It
  stops before both ends of the seam (`tongue_end`), so the halves cannot shift up, down or along the seam. Its sides
  narrow at 45°, which centers the halves and prints without supports.
- Three M2 x 16 screws with nuts pull the halves together. They sit halfway up the plate and go through 6 mm of plastic
  on either side of the seam (`seam_wall`). The plastic is only compressed, so nothing can pull out of it, as an insert
  could.
- The washers spread the force of the screws. Without them, the small screw heads would dig into the plastic.
- `seam_screws` places the screws so that the cutouts beside them stay 2 mm away from the standoffs. One pair of
  standoffs stands at the seam, so the screws are not evenly spaced.
- `key_room` and `nut_room` are the cutouts for the screwdriver and for a finger behind the nut.
- The bottom edge of the seam is beveled (`seam_bevel`), because prints bulge there.

## Palm rests

The near edge is the high side, so without a palm rest your wrists bend back to reach over it. The two in
[`rest/`](../rest/README.md) continue the tilt of the case.

## References

1. D. Rempel, A. Barr, D. Brafman, E. Young (2007): The effect of six keyboard designs on wrist and forearm postures.
   Applied Ergonomics 38(3), 293-298. [Paper](https://www.sciencedirect.com/science/article/abs/pii/S0003687006000706),
   [summary](https://ergoweb.com/keyboard-design-effects-forearmwrist-posture-user-comfort-and-speed/)
2. D. Rempel, D. Nathan-Roberts, B. Y. Chen, D. Odell (2009): The effects of split keyboard geometry on upper body
   postures. Ergonomics 52(1), 104-111. [DOI](https://doi.org/10.1080/00140130802481040),
   [PDF](https://stacks.cdc.gov/view/cdc/216459/cdc_216459_DS1.pdf)
3. R. W. Marklin, G. G. Simoneau, J. F. Monroe (1999): Wrist and forearm posture from typing on split and vertically
   inclined computer keyboards. Human Factors 41(4), 559-569.
   [PDF](https://stacks.cdc.gov/view/cdc/191592/cdc_191592_DS1.pdf)
4. R. W. Marklin, G. G. Simoneau (2004): Design features of alternative computer keyboards: a review of experimental
   data. Journal of Orthopaedic & Sports Physical Therapy 34(10), 638-649.
   [DOI](https://doi.org/10.2519/jospt.2004.34.10.638), [abstract](https://epublications.marquette.edu/mechengin_fac/3)
5. G. G. Jones, H. E. McLoone (2008): Ergonomic keyboard apparatus. US patent 7,338,224, Microsoft.
   [Patent](https://patents.google.com/patent/US7338224B2/en), table II. The percentages suggest about 13 testers.
6. H.-M. Chen, C.-T. Leung (2007): The effect on forearm and shoulder muscle activity in using different slanted
   computer mice. Clinical Biomechanics 22(5), 518-523. [DOI](https://doi.org/10.1016/j.clinbiomech.2007.01.006). The
   60° are cited there from P. Zipp and others (1983): Keyboard design through physiological strain measurements.
   Applied Ergonomics 14, 117-122.
7. D. Rempel, J. M. Bach, L. Gordon, Y. So (1998): Effects of forearm pronation/supination on carpal tunnel pressure.
   Journal of Hand Surgery 23A(1), 38-42. [PDF](https://stacks.cdc.gov/view/cdc/191137/cdc_191137_DS1.pdf)
8. A. Zecevic, D. I. Miller, K. Harburn (2000): An evaluation of the ergonomics of three computer keyboards. Ergonomics
   43(1), 55-72. [Abstract](https://www.tandfonline.com/doi/abs/10.1080/001401300184666)
9. P. Tittiranonda and others (1999): Effect of four computer keyboards in computer users with upper extremity
   musculoskeletal disorders. American Journal of Industrial Medicine 35, 647-661.
   [Abstract](https://www.semanticscholar.org/paper/Effect-of-Four-Computer-Keyboards-in-Computer-Users-Tittiranonda-Rempel/e3aa948e6fcbf3e626147f2a27f7804c36318ee5).
   The tilt of its best keyboard, the Microsoft Natural, is 8° in [5] and 10° in A. M. Anderson and others (2009):
   Analysis of alternative keyboards using learning curves. Human Factors 51(1), 35-45.
   [PDF](https://stacks.cdc.gov/view/cdc/216747/cdc_216747_DS1.pdf)
10. M. A. Woods (2002): Effects of negatively sloped keyboard wedges on user performance and perceptions. Master's
    thesis, Virginia Tech. [Thesis](https://vtechworks.lib.vt.edu/items/d4aa9ad7-b520-44ae-8437-f0e842f4f428)
