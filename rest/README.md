# Doxa palm rests

![Front view of the two palm rests in front of the case with the boards](render/rest.png)

Two palm rests, one for each hand, stand in front of the [case](../case/README.md). They are plain blocks of solid wood
with straight faces. Their tops continue the tilt of the keyboard, which keeps your wrists straight, and are level at
the thumbs.

![The left palm rest from close up, with its sloping top, the level part at the thumbs and straight sides](render/left.png)

The model is `model/rest.scad`, written in OpenSCAD.

## Tasks

Enter the development shell with `nix develop`. Then run these tasks here, or in the root with the prefix `rest:`.

- `task open`: open the palm rests in OpenSCAD. Press F5 for a preview that includes the case and the boards.
- `task build`: write the parts `left` and `right` to `build/`, each as `.stl` for milling and `.3mf` for 3D printing.
  The repository already contains them, so you only need this after a change.
- `task render`: redraw the two pictures above
- `task pre`: build and check the formatting
- `task test`: keep running, and repeat `pre` whenever the palm rests, the case or the outlines change
- `task format`: format this page
- `task update`: update the Nix inputs

The palm rests follow the case: `rest.scad` reads the outline and the tilt from `../case/model/case.scad`. After a
change to the case or the keyboard design, run `task build` in the root of the repository, which builds everything in
the right order. The sizes of the palm rests themselves are variables at the top of `rest.scad`.

## Make the palm rests

Each rest is about 141 x 89 x 54 mm and has a volume of 0.41 liters. In maple, it weighs about 270 g.

1. Give both `.stl` files, whose unit is millimeters, to a workshop with a CNC mill, along with these notes:
    - Wood: maple or walnut, which are hard and fine-pored. It must be dried, because damp wood cracks and warps later.
      The grain runs along the long side.
    - Block: at least 150 x 95 x 60 mm per rest. It may be glued up from boards.
    - Setup: a single one is enough. Everything is cut from above, and the underside stays flat. There are no inner
      corners, so the cutter can have any radius.
2. Sand the wood without rounding the edges between the faces any further. Only the edges along the underside are milled
   sharp, so break them a little. Then rub in a hard wax oil that is rated as resistant to sweat (DIN 53160).
3. Stick four rubber feet, 10 mm wide, under each rest, close to the corners. Put the same feet under the case, where
   its plate is solid, so that both stand at the same height.
4. Push the palm rests against the near edge of the case. Nothing fastens them to the case or to each other.

Do not leave out the feet. On the 14° slope, a quarter of the weight of your palm pushes the rest outward, and bare wood
can slide on a smooth desk.

To 3D-print the rests instead, use `build/left.3mf` and `build/right.3mf`: flat side down, without supports, with little
infill. The layers then show as small steps on the top, which the wood does not have.

## Shape

The case slopes down towards the far edge, so its near edge is the high side. With 18 mm for a switch and its keycap,
the key tops there are about 69 mm high at the thumbs and 34 mm at the outer corner. Without a palm rest, your wrists
bend back to reach over that edge.

- **Outline:** a palm rest should match the near edge of the keyboard in width, height, slope and contour, and be at
  least 38 mm deep [1, 2]. The back therefore follows the near edge of the case, and the top is parallel to the boards
  up to the thumb area.
- **Height:** `rise` puts the top at about the lower rim of the keycaps, 10 mm below the key tops.
- **Level part:** towards the middle, the slope would rise to 62 mm. Instead, the top is level from 54 mm on
  (`highest`). The slope reaches this height at the bend in the back where the thumb area begins. It therefore lies
  beside the finger keys, and the level part in front of the thumb keys, whose tops are 10 to 18 mm above it.
- **Edges:** hard, sharp edges press on the wrist [1]. The upper front edge, which is closest to the wrist, is therefore
  rounded with a radius of 4 mm (`front_rounding`). The other edges, except along the underside, are rounded just enough
  to prevent splinters (`rounding`).
- **Faces:** all faces are straight and all sides are upright. At the thumb keys, where the case bulges, the back runs
  along the side of the bulge and straight on to the middle (`thumb_cut`). The block therefore has no inner corners.
  Only the last 14 mm before the middle leave the case, by up to 10 mm.
- **Taper:** towards the middle of the keyboard, the front recedes to the case (`taper`). You rest nothing there, and at
  full depth it would be the heaviest part. What remains supports the base of the thumb.
- **Stability:** the top, without its round front edge, ends behind the front edge of the front feet, so the weight of a
  palm does not tip the rest.
- **Surface:** both sources also recommend a soft surface, which wood is not. To add one, glue on a thin pad, and lower
  `rise` and `highest` by its thickness before the milling.

Rest your palms, not your wrists, and mainly during pauses. While you type, your hands should move freely above the palm
rest [1].

## References

1. OSHA, Computer Workstations eTool:
   [Wrist/Palm Supports](https://www.osha.gov/etools/computer-workstations/components/wrist-palm-support)
2. OSHA, Computer Workstations eTool:
   [Purchasing Guide](https://www.osha.gov/etools/computer-workstations/checklists/purchasing-guide)
