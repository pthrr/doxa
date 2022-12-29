// Button, 5.1 x 5.1 mm, on the front of the board
//
// The pads and the frame are those of Ergogen's button. The pads cover what the datasheet of the TS-1187A asks for.
//
// Nets
//    from: corresponds to pin 1
//    to: corresponds to pin 2
// Params
//    value: the name and the JLCPCB number of the part, for the parts list

module.exports = {
    params: {
        designator: "B",
        value: "TS-1187A-B-A-B C318884",
        from: undefined,
        to: undefined,
    },
    body: (p) => `
    (module SW_TS-1187A (layer F.Cu) (tedit 0)
        ${p.at}
        (attr smd)
        (fp_text reference "${p.ref}" (at 0 0) (layer F.SilkS) ${p.ref_hide} (effects (font (size 1.27 1.27) (thickness 0.15))))
        (fp_text value "${p.value}" (at 0 0) (layer F.SilkS) hide (effects (font (size 1.27 1.27) (thickness 0.15))))

        (fp_line (start 2.75 1.25) (end 1.25 2.75) (layer F.SilkS) (width 0.15))
        (fp_line (start 2.75 -1.25) (end 1.25 -2.75) (layer F.SilkS) (width 0.15))
        (fp_line (start 2.75 -1.25) (end 2.75 1.25) (layer F.SilkS) (width 0.15))
        (fp_line (start -1.25 2.75) (end 1.25 2.75) (layer F.SilkS) (width 0.15))
        (fp_line (start -1.25 -2.75) (end 1.25 -2.75) (layer F.SilkS) (width 0.15))
        (fp_line (start -2.75 1.25) (end -1.25 2.75) (layer F.SilkS) (width 0.15))
        (fp_line (start -2.75 -1.25) (end -1.25 -2.75) (layer F.SilkS) (width 0.15))
        (fp_line (start -2.75 -1.25) (end -2.75 1.25) (layer F.SilkS) (width 0.15))

        (pad 1 smd rect (at -3.1 -1.85 ${p.r}) (size 1.8 1.1) (layers F.Cu F.Paste F.Mask) ${p.from})
        (pad 1 smd rect (at 3.1 -1.85 ${p.r}) (size 1.8 1.1) (layers F.Cu F.Paste F.Mask) ${p.from})
        (pad 2 smd rect (at -3.1 1.85 ${p.r}) (size 1.8 1.1) (layers F.Cu F.Paste F.Mask) ${p.to})
        (pad 2 smd rect (at 3.1 1.85 ${p.r}) (size 1.8 1.1) (layers F.Cu F.Paste F.Mask) ${p.to})
    )
    `,
};
