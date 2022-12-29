#![no_std]
#![no_main]

mod keys;
mod light;
mod matrix;
mod serial;
mod telemetry;
mod usb;

use embassy_executor::Spawner;
use embassy_rp::gpio::{Input, Level, Output, Pull};
use embassy_rp::watchdog::Watchdog;
use panic_persist as _;

use crate::matrix::Matrix;

#[embassy_executor::main]
async fn main(spawner: Spawner) {
    let peripherals = embassy_rp::init(Default::default());

    // Column pins (outputs) — directly driven by Pico
    // Left cols: GPIO0-6, Right cols: GPIO7-13
    let cols = [
        Output::new(peripherals.PIN_0, Level::Low),
        Output::new(peripherals.PIN_1, Level::Low),
        Output::new(peripherals.PIN_2, Level::Low),
        Output::new(peripherals.PIN_3, Level::Low),
        Output::new(peripherals.PIN_4, Level::Low),
        Output::new(peripherals.PIN_5, Level::Low),
        Output::new(peripherals.PIN_6, Level::Low),
        Output::new(peripherals.PIN_7, Level::Low),
        Output::new(peripherals.PIN_8, Level::Low),
        Output::new(peripherals.PIN_9, Level::Low),
        Output::new(peripherals.PIN_10, Level::Low),
        Output::new(peripherals.PIN_11, Level::Low),
        Output::new(peripherals.PIN_12, Level::Low),
        Output::new(peripherals.PIN_13, Level::Low),
    ];

    // Row pins (inputs with pull-down) — shared both sides
    // GPIO14-19
    let rows = [
        Input::new(peripherals.PIN_14, Pull::Down),
        Input::new(peripherals.PIN_15, Pull::Down),
        Input::new(peripherals.PIN_16, Pull::Down),
        Input::new(peripherals.PIN_17, Pull::Down),
        Input::new(peripherals.PIN_18, Pull::Down),
        Input::new(peripherals.PIN_19, Pull::Down),
    ];

    // The transistor that switches the light, off at first
    let light = Output::new(peripherals.PIN_28, Level::Low);

    let matrix = Matrix::new(cols, rows);
    let watchdog = Watchdog::new(peripherals.WATCHDOG);
    let restart_reason = watchdog.reset_reason();
    let (port, serial_port) = usb::init(peripherals.USB);

    spawner.spawn(serial::run(serial_port, restart_reason).unwrap());
    spawner.spawn(usb::run(port).unwrap());
    spawner.spawn(light::run(light).unwrap());
    spawner.spawn(keys::run(matrix, watchdog).unwrap());
    spawner.spawn(telemetry::run(peripherals.ADC, peripherals.ADC_TEMP_SENSOR).unwrap());
}
