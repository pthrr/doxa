// Diode in a SOD-123 package on the back of the board
//
// The pads are those of Ergogen's diode, which has them on both sides. The bar of the printed arrow is the cathode.
//
// Nets
//    to: corresponds to pin 1, the cathode
//    from: corresponds to pin 2, the anode
// Params
//    value: the name and the JLCPCB number of the part, for the parts list

module.exports = {
    params: {
        designator: "D",
        value: "1N4148W C81598",
        from: undefined,
        to: undefined,
    },
    body: (p) => `
    (module D_SOD-123 (layer B.Cu) (tedit 0)
        ${p.at}
        (attr smd)
        (fp_text reference "${p.ref}" (at 0 0) (layer B.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15)) (justify mirror)))
        (fp_text value "${p.value}" (at 0 0) (layer B.SilkS) hide (effects (font (size 1.27 1.27) (thickness 0.15)) (justify mirror)))

        (fp_line (start 0.75 0) (end 0.35 0) (layer B.SilkS) (width 0.15))
        (fp_line (start 0.35 -0.4) (end 0.35 0.4) (layer B.SilkS) (width 0.15))
        (fp_line (start 0.35 0.4) (end -0.35 0) (layer B.SilkS) (width 0.15))
        (fp_line (start -0.35 0) (end 0.35 -0.4) (layer B.SilkS) (width 0.15))
        (fp_line (start -0.35 -0.55) (end -0.35 0.55) (layer B.SilkS) (width 0.15))
        (fp_line (start -0.35 0) (end -0.75 0) (layer B.SilkS) (width 0.15))

        (pad 1 smd rect (at -1.65 0 ${p.r}) (size 0.9 1.2) (layers B.Cu B.Paste B.Mask) ${p.to})
        (pad 2 smd rect (at 1.65 0 ${p.r}) (size 0.9 1.2) (layers B.Cu B.Paste B.Mask) ${p.from})
    )
    `,
};
