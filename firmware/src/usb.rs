//! Task: runs the USB port, which the keyboard and the serial port share.

use embassy_futures::join::join3;
use embassy_rp::Peri;
use embassy_rp::bind_interrupts;
use embassy_rp::peripherals::USB;
use embassy_rp::usb::{Driver, InterruptHandler};
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::signal::Signal;
use embassy_usb::class::cdc_acm::{self, CdcAcmClass};
use embassy_usb::class::hid::{
    self, HidBootProtocol, HidReaderWriter, HidSubclass, ReportId, RequestHandler,
};
use embassy_usb::control::OutResponse;
use embassy_usb::{Builder, Handler, UsbDevice};
use log::warn;
use static_cell::StaticCell;
use usbd_hid::descriptor::{KeyboardReport, SerializedDescriptor};

use crate::light;

bind_interrupts!(struct Irqs {
    USBCTRL_IRQ => InterruptHandler<USB>;
});

pub static KEYBOARD_REPORT: Signal<CriticalSectionRawMutex, KeyboardReport> = Signal::new();

type UsbDriver = Driver<'static, USB>;
pub type SerialPort = CdcAcmClass<'static, UsbDriver>;

pub struct Port {
    device: UsbDevice<'static, UsbDriver>,
    keyboard: HidReaderWriter<'static, UsbDriver, 1, 8>,
}

pub fn init(usb: Peri<'static, USB>) -> (Port, SerialPort) {
    let driver = Driver::new(usb, Irqs);

    // The Taskfile finds the serial port by these three texts
    let mut config = embassy_usb::Config::new(0x1209, 0x0001);
    config.manufacturer = Some("doxa");
    config.product = Some("doxa keyboard");
    config.serial_number = Some("000001");
    // In mA. The light draws up to 340, the Pico less than 50.
    config.max_power = 400;
    config.max_packet_size_0 = 64;

    let mut builder = {
        static BUF_CONFIG: StaticCell<[u8; 256]> = StaticCell::new();
        static BUF_BOS: StaticCell<[u8; 256]> = StaticCell::new();
        static BUF_MSOS: StaticCell<[u8; 256]> = StaticCell::new();
        static BUF_CONTROL: StaticCell<[u8; 64]> = StaticCell::new();

        Builder::new(
            driver,
            config,
            BUF_CONFIG.init([0; 256]),
            BUF_BOS.init([0; 256]),
            BUF_MSOS.init([0; 256]),
            BUF_CONTROL.init([0; 64]),
        )
    };

    static REQUEST_HANDLER: StaticCell<MyRequestHandler> = StaticCell::new();

    let hid_config = hid::Config {
        report_descriptor: KeyboardReport::desc(),
        request_handler: Some(REQUEST_HANDLER.init(MyRequestHandler)),
        poll_ms: 1,
        max_packet_size: 8,
        // The report has the layout of the boot protocol, so the keyboard also works in a BIOS
        hid_subclass: HidSubclass::Boot,
        hid_boot_protocol: HidBootProtocol::Keyboard,
    };

    static KEYBOARD_STATE: StaticCell<hid::State> = StaticCell::new();
    let keyboard_state = KEYBOARD_STATE.init(hid::State::new());
    let keyboard = HidReaderWriter::new(&mut builder, keyboard_state, hid_config);

    static SERIAL_STATE: StaticCell<cdc_acm::State> = StaticCell::new();
    let serial_state = SERIAL_STATE.init(cdc_acm::State::new());
    let serial_port = CdcAcmClass::new(&mut builder, serial_state, 64);

    static POWER_HANDLER: StaticCell<PowerHandler> = StaticCell::new();
    builder.handler(POWER_HANDLER.init(PowerHandler::default()));

    let port = Port {
        device: builder.build(),
        keyboard,
    };

    (port, serial_port)
}

#[embassy_executor::task]
pub async fn run(mut port: Port) {
    let (reader, mut writer) = port.keyboard.split();

    let write_reports = async {
        loop {
            let report = KEYBOARD_REPORT.wait().await;

            if let Err(error) = writer.write_serialize(&report).await {
                warn!("hid write error: {error:?}");
            }
        }
    };

    join3(
        port.device.run(),
        write_reports,
        reader.run(false, &mut MyRequestHandler),
    )
    .await;
}

/// Tells the light when it may draw current. Before the computer has accepted the keyboard, USB allows 100 mA, and while
/// the computer sleeps, 2.5 mA.
#[derive(Default)]
struct PowerHandler {
    is_configured: bool,
    is_suspended: bool,
}

impl PowerHandler {
    fn report(&self) {
        light::HAS_POWER.signal(self.is_configured && !self.is_suspended);
    }
}

impl Handler for PowerHandler {
    /// The computer has to accept the keyboard anew.
    fn reset(&mut self) {
        *self = Self::default();
        self.report();
    }

    fn configured(&mut self, configured: bool) {
        self.is_configured = configured;
        self.report();
    }

    fn suspended(&mut self, suspended: bool) {
        self.is_suspended = suspended;
        self.report();
    }
}

struct MyRequestHandler;

impl RequestHandler for MyRequestHandler {
    fn get_report(&mut self, _id: ReportId, _buffer: &mut [u8]) -> Option<usize> {
        None
    }

    fn set_report(&mut self, _id: ReportId, _data: &[u8]) -> OutResponse {
        OutResponse::Accepted
    }

    fn set_idle_ms(&mut self, _id: Option<ReportId>, _duration: u32) {}

    fn get_idle_ms(&mut self, _id: Option<ReportId>) -> Option<u32> {
        None
    }
}
