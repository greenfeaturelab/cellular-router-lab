# Module 02: Askey `RTL0082VW` (`OpenWrt main` / Linux `6.18`)

Open-source hardware enablement, bootloader analysis, dual-SoC bring-up, and sanitized automation for the **Askey `RTL0082VW`** (`REV5`, sold as o2 HomeSpot 2).

> **Strict Open-Source Policy:** This repository contains **only** original GPL/MIT open-source kernel patches, devicetree definitions, shell/LuCI automation, and documentation. No proprietary vendor firmware images, binary blobs, Wi-Fi RPC binaries, MAC addresses, serial numbers, or credentials are included.

---

## 1. Triple-SoC Hardware Architecture

| Subsystem | Chip / Platform | Role | Interconnect |
|---|---|---|---|
| **Main SoC** | EcoNet `EN7526F` (`EN751221` family, MIPS `34Kc`, 256 MiB DDR3, 128 MiB SPI-NAND) | Runs OpenWrt `main` (`Linux 6.18`), `MCM MT7530` Gigabit switch (`TRGMII`), USB 3.0 xHCI host | SPI-NAND (`en75_bmt`), UART (`115200 8N1`), GPIO |
| **Cellular Modem** | Qualcomm `MDM9635` (`05c6:9025`, USB 3.0 SuperSpeed) | LTE baseband (`cdc_ether` `usb0` @ `192.168.225.1` + `ttyUSB0..3` via `option1`) | Internal USB 3.0 port (`xhci-mtk` + `en751221-usb-phy`) |
| **Wi-Fi 6 Subsystem** | Quantenna `QT5GA-AX` (`QSR5GA_AX`, Dual-Band 2.4 + 5 GHz) | Standalone Wi-Fi 6 SoC TFTP-booted by host at startup (`1.1.1.1:69`), bridged untagged to `br-lan` | RGMII/GMAC + GPIO21 reset + QCSAPI RPC (`50.150.90.47.3`) |

---

## 2. Bootloader (`bldr>`) & `free bootbase` (`0x80002000`)

The stock bootloader (`EN751221 ... version 1.1 free bootbase`) enforces several non-obvious constraints:

1. **Line Ending Discipline:** `bldr>` expects bare `\r` (`0x0d`) without `\n`. A trailing `\n` leaks into the next command buffer.
2. **1-Byte RX FIFO Quirk (Linux UART):** The `EN751221` `ns16550` UART operates with a 1-byte RX buffer under Linux. Host automation must throttle writes (e.g., 1 byte per step) and keep interactive lines `< 80` characters.
3. **RAM Booting (`xmdm`):** `xmdm <hex_addr> <hex_len>` (without `0x` prefix) followed by `jump <hex_addr>` boots an OpenWrt `initramfs` image non-destructively in RAM without touching NAND flash (`go` triggers an Undefined Exception).
4. **Flash Boot (`tclinux.trx` @ `0x80000`):**
   - Stock TRX headers (`2RDH`, big-endian, 256-byte header) specify `loadaddr = 0x80002000`.
   - The bootloader validates the `2RDH` magic, payload length, and CRC32, decompresses the LZMA kernel to **`0x80002000`**, and jumps there.
   - Standard OpenWrt `econet` kernels link at `KERNEL_LOADADDR := 0x80020000`. Therefore `Device/askey_rtl0082vw` prepends `tclinux-free-bootbase-jump` (`j 0x80020000` + `122876` zero bytes = `0x1e000` bytes) before LZMA compression and sets `TRX_LOADADDR := 0x80002000`.
   - `tclinux-trx.sh` pads the TRX header + kernel to `4 MiB` (`0x400000`), placing `squashfs` `rootfs` at flash offset `0x480000` (`partition@480000` with `linux,rootfs;` nested inside `tclinux`).

---

## 3. Kernel & Driver Bring-Up (`Linux 6.18`)

- **Ethernet (`MCM MT7530` + `TRGMII`):** `patches/001-mcm-mt7530-trgmii-init.patch` initializes the internal & external MT7530 switch fabric, PHY PLLs, and port 0–4 / CPU TRGMII links. Factory MAC address is read dynamically at boot from `bootenv1` / `bootenv0` (`ethaddr=`).
- **USB 3.0 SuperSpeed PHY (`MDM9635`):** `patches/916-phy-en751221-usb-phy.patch` adds `econet,en751221-usb-phy` (`econet,xtal-20mhz`) and `econet,en751221-xhci` LTSSM timing quirks so the `MDM9635` enumerates reliably at USB 3.0 SuperSpeed.
- **GPIO Map (`gpio0`, base `512`):**
  - Critical power hogs: `10` (`board_pwr_10`), `11` (`lte_fw_p`), `16` (`lte_pwr_en`), `23` (`lte_rst`), `24` (`board_pwr_24`).
  - Wi-Fi reset: `21` (`WIFI_RST_1`, pulsed LOW → HIGH to trigger Quantenna TFTP boot).
  - Buttons (`ACTIVE_LOW`): `3` (`KEY_RFKILL`), `5` (`KEY_RESTART`).
  - LEDs (`ACTIVE_LOW`): `2` (`wan`), `4` (`lte_1`), `27` (`lte_2`), `6` (`lte_3`), `7` (`phone`), `28` (`wifi_1`).

---

## 4. Wi-Fi 6 (`QT5GA-AX`) & Modem Automation

Because no proprietary vendor firmware is redistributed here:
- On your own router, `/etc/init.d/quantenna` resolves `tclinux_slave` dynamically via `/proc/mtd`, extracts the `QT5GA-AX` firmware image (`uImage` magic `27051956`) at runtime from the untouched stock Slot 1 partition, serves it via `atftpd` on `1.1.1.1:69`, pulses `GPIO 21`, waits for RPC readiness, runs `qcsapi startprod`, disables VLAN tagging (`vlan_config ... disable`) for untagged `br-lan` bridging, applies UCI settings from `/etc/config/quantenna`, and automatically stops `atftpd` (`UDP/69=0`) once the radios report `Up`.
- Note: Do **not** use `1.1.1.1` as an upstream bootstrap DNS server on the router while `1.1.1.1` is bound to `br-lan` for Quantenna TFTP (`99-askey-defaults` configures `1.0.0.1` + `9.9.9.9` for `dnsmasq` / `https-dns-proxy`).
- `askey-auto-apn`, `askey-lte-ctl`, low-fork `askey-failover` (background forks reduced from `33` to `3` per `10s`), and `luci-app-askey-simple` provide Zero-Reload LTE failover, multi-click `rfkill` button actions (`1×` toggle, `3×` force-LTE, `4×` reset), and a mobile-friendly LuCI dashboard with an instant Expert Mode toggle. Cold-boot verified permanently in Slot 0 (`tclinux`) with clean JFFS2 overlay (`0` ECC errors).
