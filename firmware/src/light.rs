//! Task: switches the light behind the keys. It is on by default, but only while USB gives enough power.

use embassy_futures::select::{Either, select};
use embassy_rp::gpio::Output;
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::signal::Signal;
use log::info;

/// Whether the computer has accepted the keyboard and is awake. Otherwise USB allows too little current for the light.
pub static HAS_POWER: Signal<CriticalSectionRawMutex, bool> = Signal::new();

/// Asks to turn the light off, or on again.
pub static TOGGLE: Signal<CriticalSectionRawMutex, ()> = Signal::new();

#[embassy_executor::task]
pub async fn run(mut pin: Output<'static>) {
    let mut has_power = false;
    let mut is_wanted = true;

    loop {
        match select(HAS_POWER.wait(), TOGGLE.wait()).await {
            Either::First(power) => has_power = power,
            Either::Second(()) => {
                is_wanted = !is_wanted;
                info!("light: {}", if is_wanted { "on" } else { "off" });
            }
        }

        pin.set_level((has_power && is_wanted).into());
    }
}
