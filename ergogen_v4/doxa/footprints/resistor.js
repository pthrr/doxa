// Resistor, size 0805, on either side of the board
//
// Geometry from KiCad's R_0805_2012Metric_Pad1.20x1.40mm_HandSolder, whose pads are longer for soldering by hand.
//
// Nets
//    from: corresponds to pin 1
//    to: corresponds to pin 2
// Params
//    side: default is B for the back, F is the front
//    value: the resistance and the JLCPCB number of the part, for the parts list

const justify = (p) => (p.side === "B" ? " (justify mirror)" : "");

module.exports = {
    params: {
        designator: "R",
        side: "B",
        value: "470R C17710",
        from: undefined,
        to: undefined,
    },
    body: (p) => `
    (module R_0805 (layer ${p.side}.Cu) (tedit 0)
        ${p.at}
        (attr smd)
        (fp_text reference "${p.ref}" (at 0 0) (layer ${p.side}.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15))${justify(p)}))
        (fp_text value "${p.value}" (at 0 0) (layer ${p.side}.SilkS) hide (effects (font (size 1.27 1.27) (thickness 0.15))${justify(p)}))

        (pad 1 smd rect (at -1 0 ${p.r}) (size 1.2 1.4) (layers ${p.side}.Cu ${p.side}.Paste ${p.side}.Mask) ${p.from})
        (pad 2 smd rect (at 1 0 ${p.r}) (size 1.2 1.4) (layers ${p.side}.Cu ${p.side}.Paste ${p.side}.Mask) ${p.to})
    )
    `,
};
