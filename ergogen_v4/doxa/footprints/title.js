// Name and version of the board, printed on its front
//
// KiCad fills in both from the title block, where Ergogen writes the name of the PCB and `meta.version`.

module.exports = {
    params: {},
    body: (p) => `
    (gr_text "doxa \${TITLE} \${REVISION}" ${p.at} (layer F.SilkS) (effects (font (size 1 1) (thickness 0.15))))
    `,
};
