# Doxa palm rest

![Front view of the two palm rests in front of the case with the boards](render/rest.png)

Two palm rests, one for each hand, stand in front of the [case](../case/README.md). They are simple blocks of solid wood
with straight faces. Their tops continue the tilt of the keyboard halves, so that the wrists stay straight.
`model/rest.scad` models them in OpenSCAD.

![The left palm rest from close up, with its flat top and straight sides](render/left.png)

## Build

Run the tasks inside the development shell (`nix develop`). From the repository root, they have the prefix `rest:`, for
example `task rest:open`.

- `task open`: open the palm rests in OpenSCAD. Press F5 for the preview, which shows the case and the boards too.
- `task build`: write the parts `left` and `right` to `build/`, each as `.stl` for milling and `.3mf` for a test print
- `task render`: redraw the two pictures above
- `task pre`: build and check the formatting. Every commit runs it.
- `task test`: rerun `pre` whenever the palm rests, the case or the outlines change
- `task format`: format this page
- `task update`: update the Nix inputs

The outline and the tilt come from `../case/model/case.scad`, so the palm rests follow the case. After a change to the
case or the keyboard design, run `task build` in the repository root: it builds everything in the right order.

The sizes of the palm rests themselves are the variables at the top of `rest.scad`.

## Make

Each rest is about 141 x 89 x 64 mm and has a volume of 0.43 litres. In maple, it weighs about 290 g.

1. Print one rest first, `build/left.3mf` or `build/right.3mf`, with the flat side down, without supports and with
   little infill. Use it for a few days, with the feet from step 5. The top shows the edges of the layers as small
   steps; the wood will not have them.
2. Change what does not fit in `rest.scad`, for example the height with `rise` or the front edge with `front_rounding`,
   and build again. Milling is worth it only when the print feels right.
3. Give a workshop with a CNC mill both `.stl` files, in millimetres, and these notes:
    - Wood: maple or walnut, which are hard and have fine pores. It has to be dried, because damp wood cracks and warps
      later. The grain runs along the long side.
    - Block: at least 150 x 95 x 70 mm for each rest. It may be glued from boards.
    - One set-up: everything is cut from above, and the underside stays flat.
    - The upright inner curve at the back has a radius of 6 mm (`cutter`).
4. Sand the wood, but keep the edges between the faces clear. Break only the edges along the underside a little. Then
   rub in a hard wax oil whose maker says that it resists sweat (DIN 53160).
5. Stick four rubber feet, 10 mm wide, under each rest, close to the corners, and the same ones under the case, where
   its plate is solid. Then both stand equally high.
6. Put the palm rests against the near edge of the base plate. Nothing fastens them to the case or to each other.

Do not leave out the feet: on a slope of 14°, a quarter of the weight of the palm pushes a rest outward, and bare wood
on a smooth desk may slide.

## Shape

The case tilts down towards the far edge, so its near edge is the high side. With 18 mm for a switch and its keycap, the
key tops there are at about 71 mm by the thumbs and 36 mm at the outer corner. Without a palm rest, the wrists bend back
to reach over that edge.

- A palm rest should match the front edge of the keyboard in width, height, slope and contour, and be at least 38 mm
  deep [1] [2]. So the back follows the near edge of the base plate, and the top is parallel to the boards.
- `rise` puts the top at about the lower rim of the keycaps, 10 mm below the key tops. This is an estimate, which the
  test print checks.
- Sharp, hard edges press on the wrist [1]. So the upper edge of the front, where the wrist is, is rounded with 4 mm
  (`front_rounding`). All other edges are only rounded enough not to splinter (`rounding`).
- All faces are straight, and all sides are upright. Only the back bends, around the case by the thumb keys.
- Towards the middle, the front turns back to the case (`taper`). No wrist rests there, and it is where the rests would
  be tallest and heaviest. What is left supports the base of the thumb.
- With the feet close to the corners, a palm does not tip a rest: the flat top ends behind the front of the front feet.
- Both sources also recommend a soft surface, which wood is not. If you miss it, glue on a thin pad, and lower `rise` by
  its thickness before the milling.
- Rest the palms, not the wrists, and mainly during pauses. While typing, the hands should move freely above the palm
  rest [1].

## References

1. OSHA, Computer Workstations eTool:
   [Wrist/Palm Supports](https://www.osha.gov/etools/computer-workstations/components/wrist-palm-support)
2. OSHA, Computer Workstations eTool:
   [Purchasing Guide](https://www.osha.gov/etools/computer-workstations/checklists/purchasing-guide)
