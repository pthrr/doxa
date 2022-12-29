{
  description = "Development shell for the Doxa keyboard";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    rust-overlay = {
      url = "github:oxalica/rust-overlay";
      inputs.nixpkgs.follows = "nixpkgs";
    };
  };

  outputs = { nixpkgs, rust-overlay, ... }:
    let
      supportedSystems = [
        "x86_64-linux"
        "aarch64-linux"
      ];
      forAllSystems = nixpkgs.lib.genAttrs supportedSystems;
    in
    {
      devShells = forAllSystems (
        system:
        let
          pkgs = import nixpkgs {
            inherit system;
            overlays = [ rust-overlay.overlays.default ];
          };

          # Only OpenSCAD draws with Mesa's software renderer: it then needs neither a screen nor a graphics driver.
          openscad = pkgs.writeShellScriptBin "openscad" ''
            source ${pkgs.mesa.llvmpipeHook}/nix-support/setup-hook
            exec ${pkgs.openscad-unstable}/bin/openscad "$@"
          '';

          rustToolchain = pkgs.rust-bin.stable.latest.default.override {
            extensions = [
              "rust-src"
              "rust-analyzer"
            ];
            targets = [ "thumbv6m-none-eabi" ]; # the processor of the Pico
          };
        in
        {
          # With a C compiler, because Rust links build scripts and tests with it.
          default = pkgs.mkShell {
            packages = [
              openscad
              rustToolchain
            ]
            ++ (with pkgs; [
              biome
              cargo-edit
              freecad
              git
              go-task
              kicad
              nodejs-slim_26
              picotool
              pnpm
              pre-commit
              prettier
              probe-rs-tools
              tio
              watchexec
              zip
            ]);

            # The code in the ROM of the Pico's chip, which the firmware calls. The emulator needs it.
            PICO_BOOTROM = pkgs.fetchurl {
              url = "https://github.com/raspberrypi/pico-bootrom-rp2040/releases/download/b2/b2.elf";
              hash = "sha256-OjxMYX2DvJuRCm+nv9/6Ec4m/4k3AnHYYVB76CHMSao=";
            };

            shellHook = ''
              echo "Doxa dev shell: Node $(node --version), pnpm $(pnpm --version)"
              echo "List all tasks: task"

              if [ -f .pre-commit-config.yaml ] && [ ! -f .git/hooks/pre-commit ]; then
                echo "Installing pre-commit hooks..."
                pre-commit install
              fi
            '';
          };
        }
      );
    };
}
