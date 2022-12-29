// N-channel MOSFET in a SOT-23 package on the front of the board
//
// Geometry from KiCad's SOT-23, turned by 180 degrees, so that it lies as in JLCPCB's library. The pins are those of
// the AO3400A; other transistors can have a different order.
//
// Nets
//    gate: corresponds to pin 1
//    source: corresponds to pin 2
//    drain: corresponds to pin 3
// Params
//    value: the name and the JLCPCB number of the part, for the parts list

module.exports = {
    params: {
        designator: "Q",
        value: "AO3400A C20917",
        gate: undefined,
        source: undefined,
        drain: undefined,
    },
    body: (p) => `
    (module SOT-23 (layer F.Cu) (tedit 0)
        ${p.at}
        (attr smd)
        (fp_text reference "${p.ref}" (at 0 0) (layer F.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15))))
        (fp_text value "${p.value}" (at 0 0) (layer F.SilkS) hide (effects (font (size 1.27 1.27) (thickness 0.15))))

        (fp_line (start -0.65 -1.56) (end 0.65 -1.56) (layer F.SilkS) (width 0.15))
        (fp_line (start -0.65 1.56) (end 0.65 1.56) (layer F.SilkS) (width 0.15))

        (pad 1 smd rect (at 0.9375 0.95 ${p.r}) (size 1.475 0.6) (layers F.Cu F.Paste F.Mask) ${p.gate})
        (pad 2 smd rect (at 0.9375 -0.95 ${p.r}) (size 1.475 0.6) (layers F.Cu F.Paste F.Mask) ${p.source})
        (pad 3 smd rect (at -0.9375 0 ${p.r}) (size 1.475 0.6) (layers F.Cu F.Paste F.Mask) ${p.drain})
    )
    `,
};
