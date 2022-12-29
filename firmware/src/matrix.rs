use doxa_firmware::keymap::{COLS, KeyState, ROWS};
use embassy_rp::gpio::{Input, Output};

pub struct Matrix {
    cols: [Output<'static>; COLS],
    rows: [Input<'static>; ROWS],
}

impl Matrix {
    pub fn new(cols: [Output<'static>; COLS], rows: [Input<'static>; ROWS]) -> Self {
        Self { cols, rows }
    }

    /// Scan the full key matrix.
    /// Drives each column high one at a time and reads all rows.
    /// Returns a COLS×ROWS bitmap of pressed keys.
    pub fn scan(&mut self) -> KeyState {
        let mut state = KeyState::default();

        for (col, keys) in self.cols.iter_mut().zip(&mut state) {
            col.set_high();
            // Allow signal to settle through diodes
            cortex_m::asm::delay(50);

            for (row, pressed) in self.rows.iter().zip(keys) {
                *pressed = row.is_high();
            }

            col.set_low();
        }

        state
    }
}
