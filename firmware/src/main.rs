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
    // Left cols: GPIO8-14, Right cols: GPIO17-22 and 26, from the outer column to the thumb
    let cols = [
        Output::new(peripherals.PIN_12, Level::Low),
        Output::new(peripherals.PIN_11, Level::Low),
        Output::new(peripherals.PIN_10, Level::Low),
        Output::new(peripherals.PIN_9, Level::Low),
        Output::new(peripherals.PIN_8, Level::Low),
        Output::new(peripherals.PIN_13, Level::Low),
        Output::new(peripherals.PIN_14, Level::Low),
        Output::new(peripherals.PIN_19, Level::Low),
        Output::new(peripherals.PIN_20, Level::Low),
        Output::new(peripherals.PIN_21, Level::Low),
        Output::new(peripherals.PIN_22, Level::Low),
        Output::new(peripherals.PIN_26, Level::Low),
        Output::new(peripherals.PIN_18, Level::Low),
        Output::new(peripherals.PIN_17, Level::Low),
    ];

    // Row pins (inputs with pull-down) — shared both sides
    // GPIO2-7, from the mod row to the thumb
    let rows = [
        Input::new(peripherals.PIN_6, Pull::Down),
        Input::new(peripherals.PIN_5, Pull::Down),
        Input::new(peripherals.PIN_4, Pull::Down),
        Input::new(peripherals.PIN_3, Pull::Down),
        Input::new(peripherals.PIN_2, Pull::Down),
        Input::new(peripherals.PIN_7, Pull::Down),
    ];

    // The transistor that switches the light, off at first
    let light = Output::new(peripherals.PIN_1, Level::Low);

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
