//! Tells Cargo about the linker script, which it would not know otherwise: where the linker finds it, and to build again
//! when it changes.

fn main() {
    println!("cargo::rustc-link-search=linker");
    println!("cargo::rerun-if-changed=linker/memory.x");
}
