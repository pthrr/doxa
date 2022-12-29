use crate::keymap::{COLS, KeyState, ROWS};

/// Number of consecutive identical scans required to accept a state change.
const DEBOUNCE_COUNT: u8 = 5;

#[derive(Default)]
struct Key {
    is_pressed: bool,
    counter: u8,
    bounces: u16,
}

#[derive(Default)]
pub struct Debouncer {
    keys: [[Key; ROWS]; COLS],
}

impl Debouncer {
    /// Feed in raw scan results. Returns the debounced (stable) key state.
    pub fn update(&mut self, raw: &KeyState) -> KeyState {
        let mut stable = KeyState::default();
        let keys = self.keys.as_flattened_mut().iter_mut();
        let scans = raw.as_flattened().iter().zip(stable.as_flattened_mut());

        for (key, (&is_pressed, stable)) in keys.zip(scans) {
            key.update(is_pressed);
            *stable = key.is_pressed;
        }

        stable
    }

    /// Column, row and count of the key that has bounced most, if any has.
    pub fn most_bounces(&self) -> Option<(usize, usize, u16)> {
        let keys = self.keys.as_flattened().iter().enumerate();
        let (index, key) = keys.max_by_key(|(_, key)| key.bounces)?;

        (key.bounces > 0).then_some((index / ROWS, index % ROWS, key.bounces))
    }
}

impl Key {
    fn update(&mut self, is_pressed: bool) {
        if is_pressed == self.is_pressed {
            // A change that did not last
            self.bounces = self.bounces.saturating_add(u16::from(self.counter > 0));
            self.counter = 0;
        } else {
            self.counter += 1;

            if self.counter >= DEBOUNCE_COUNT {
                self.is_pressed = is_pressed;
                self.counter = 0;
            }
        }
    }
}
