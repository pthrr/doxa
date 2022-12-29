// Resistor, size 0805, on the back of the board
//
// Geometry from KiCad's R_0805_2012Metric_Pad1.20x1.40mm_HandSolder, whose pads are longer for soldering by hand.
//
// Nets
//    from: corresponds to pin 1
//    to: corresponds to pin 2
// Params
//    value: the resistance and the JLCPCB number of the part, for the parts list

module.exports = {
    params: {
        designator: "R",
        value: "470R C17710",
        from: undefined,
        to: undefined,
    },
    body: (p) => `
    (module R_0805 (layer B.Cu) (tedit 0)
        ${p.at}
        (attr smd)
        (fp_text reference "${p.ref}" (at 0 0) (layer B.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15)) (justify mirror)))
        (fp_text value "${p.value}" (at 0 0) (layer B.SilkS) hide (effects (font (size 1.27 1.27) (thickness 0.15)) (justify mirror)))

        (pad 1 smd rect (at -1 0 ${p.r}) (size 1.2 1.4) (layers B.Cu B.Paste B.Mask) ${p.from})
        (pad 2 smd rect (at 1 0 ${p.r}) (size 1.2 1.4) (layers B.Cu B.Paste B.Mask) ${p.to})
    )
    `,
};
