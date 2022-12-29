use doxa_firmware::keymap::{COLS, KeyState, ROWS};
use embassy_rp::gpio::{Input, Output};
use embassy_time::{Duration, block_for};

/// A resistor on the middle board pulls a row down after its column goes low, in about 0.8 µs by estimate. The scan takes
/// longer than that before it reads the row again, and this wait adds to it, in case the real rows are slower.
const ROW_FALL: Duration = Duration::from_micros(3);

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
            block_for(ROW_FALL);
        }

        state
    }
}
