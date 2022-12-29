// Plated hole for soldering a wire from either side
//
// Nets
//    net: the net this wire should be connected to
// Params
//    label: default is false
//      if true, prints the GPIO number of the net on both sides of the board, on the side away from the other board

const label = (p, layer, justify) => `
        (fp_text user "${p.net.name.replace("GPIO", "")}" (at ${p.isxy(-2.3, 0)} ${p.r}) (layer ${layer}) (effects (font (size 1 1) (thickness 0.15))${justify}))`;

module.exports = {
    params: {
        designator: "W",
        net: undefined,
        label: false,
    },
    body: (p) => `
    (module Wire (layer F.Cu) (tedit 0)
        ${p.at}
        (fp_text reference "${p.ref}" (at 0 0) (layer F.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15))))
        (fp_text value "" (at 0 0) (layer F.SilkS) hide (effects (font (size 1.27 1.27) (thickness 0.15))))

        (pad 1 thru_hole circle (at 0 0) (size 1.7 1.7) (drill 1) (layers *.Cu *.Mask) ${p.net})
        ${p.label ? label(p, "F.SilkS", "") + label(p, "B.SilkS", " (justify mirror)") : ""}
    )
    `,
};
