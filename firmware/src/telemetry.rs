//! Task: answers the command `status` with how the keyboard is doing.

use embassy_rp::Peri;
use embassy_rp::adc::{Adc, Channel, Config};
use embassy_rp::peripherals::{ADC, ADC_TEMP_SENSOR};
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::signal::Signal;
use embassy_time::Duration;
use log::{info, warn};

/// Asks the scan loop for measurements.
pub static REQUEST: Signal<CriticalSectionRawMutex, ()> = Signal::new();

pub static MEASUREMENTS: Signal<CriticalSectionRawMutex, Measurements> = Signal::new();

pub struct Measurements {
    /// Longest time between two scans since the last request.
    pub longest_gap: Duration,
    /// Column, row and count of the key that has bounced most since the start.
    pub most_bounces: Option<(usize, usize, u16)>,
}

#[embassy_executor::task]
pub async fn run(adc: Peri<'static, ADC>, sensor: Peri<'static, ADC_TEMP_SENSOR>) {
    let mut adc = Adc::new_blocking(adc, Config::default());
    let mut sensor = Channel::new_temp_sensor(sensor);

    loop {
        let measurements = MEASUREMENTS.wait().await;
        let gap = measurements.longest_gap.as_micros();
        info!("longest time between two scans: {gap} us");

        if let Some((col, row, count)) = measurements.most_bounces {
            info!("most bounces: {count}, by the key in column {col}, row {row}");
        }

        match adc.blocking_read(&mut sensor) {
            Ok(raw) => info!("temperature: {} °C", to_celsius(raw)),
            Err(error) => warn!("temperature: {error:?}"),
        }
    }
}

/// The formula of the RP2040 datasheet, for the Pico's reference of 3.3 V.
fn to_celsius(raw: u16) -> i32 {
    let volts = f32::from(raw) * 3.3 / 4096.0;

    (27.0 - (volts - 0.706) / 0.001721) as i32
}
