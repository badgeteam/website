---
title: "Rework manual"
nodateline: true
weight: 20
---

{{% alert title="This is a reconstruction" color="warning" %}}
We could not find the original manual. We wrote this page in December 2026 from the hardware design files, the firmware source and photos from 2020. We tested the firmware build, but nobody has tried these steps on a badge yet.
{{% /alert %}}

This rework makes a "purist" badge: LEDs the right way round, MOSFETs back in place, and firmware to match. Before the event we removed the five MOSFETs and fitted bodge wires, because the LED footprints were reversed.

Do all three parts. The LEDs will not work correctly if you stop halfway.

## What you need

* A soldering iron with a fine tip, flux, solder wick and tweezers. Hot air helps.
* A multimeter with a diode test.
* 5 N-channel MOSFETs in SOT-23, with pin 1 = gate, pin 2 = source, pin 3 = drain. The design files give no part number. Choose a logic-level type that switches fully on at 3.3 V.
* A USB-to-serial adapter with **3.3 V** power and signals.

## Where the parts are

![Back of the badge, with part numbers](badge-back.png)

This picture comes from the design files, so it shows the MOSFETs (Q2 to Q6) in place and no bodge wires.

| MOSFET | Bodge wire runs from test pad | LEDs in this group |
|--------|-------------------------------|--------------------|
| Q2     | 0                             | D3 to D8           |
| Q3     | 1                             | D9 to D14          |
| Q4     | 2                             | D15 to D20         |
| Q5     | 3                             | D21 to D26         |
| Q6     | TP4                           | D27 to D32         |

Each wire runs from the test pad to the drain pad of the MOSFET. The red lines on this sheet from 2020 show the wires:

![The bodge wire plan from 2020](bodge-wire-plan.jpg)

## Part 1: remove the wires and fit the MOSFETs

1. Remove the batteries and disconnect the programmer.
2. Remove the five bodge wires.
3. Clean the pads of Q2 to Q6. Remove any MOSFET legs that are left. We cut the MOSFETs off, so some pads and traces may be damaged.
4. Solder the five MOSFETs in place. The drain is the single leg on its own side.
5. Check for shorts between the three pads of each MOSFET.

Do **not** turn D1 and D2 around. These are the diodes near the power circuit and the programmer header. We already fitted them correctly in 2020.

## Part 2: flip the LEDs

There are 30 LEDs, D3 to D32. Do them one at a time.

1. Remove the LED.
2. Turn it over so that its two ends swap places. The light must still shine in the same direction as before.
3. Solder it back.
4. Check it with the diode test. The cathode (-) must connect to the drain of the MOSFET in the table above.

## Part 3: flash the firmware

The normal firmware inverts some LED pins to suit the bodge wires. The `PURIST_BADGE` option turns that off.

1. Install `gcc-avr` and `binutils-avr`, and [pymcuprog](https://pypi.org/project/pymcuprog/) (`pip install pymcuprog`).
2. Get the source:

   ```bash
   git clone https://github.com/badgeteam/hackerhotel-2020-software.git
   cd "hackerhotel-2020-software/Working IO code"
   ```

3. Open `Lib/resources.h` and remove the `//` in front of `#define PURIST_BADGE`.
4. Build the firmware. The build script is from 2020, and newer versions of GCC need the `sed` line to fix it. We tested this with avr-gcc 14.2. The result is `ISR_IO.hex`:

   ```bash
   sed -i 's/ --param inline-call-cost=2//; s/-std=gnu99/-std=gnu99 -fcommon/' maak.sh
   ./maak.sh
   ```

5. Remove the batteries and set the power switch to **OFF**. In this position the badge takes its power from the programmer header.
6. Connect the adapter to the PROGRAMMER header:

   | Badge | Adapter |
   |-------|---------|
   | GND   | GND     |
   | OUT   | RX      |
   | IN    | TX      |
   | VIN   | 3.3 V   |

   The badge already has the resistor that UPDI programming needs between IN and OUT.

7. Flash the badge. Change `/dev/ttyUSB0` if your adapter has a different name. This erases the chip, and you may lose your game progress.

   ```bash
   pymcuprog write -t uart -u /dev/ttyUSB0 -d attiny1617 -f ISR_IO.hex --erase --verify
   ```

8. Disconnect the adapter, put the batteries back and switch the badge on.

## If something does not work

* **One LED stays dark:** check its direction and its solder joints.
* **A whole group from the table stays dark:** check the MOSFET of that group and the traces around it.
* **All LEDs behave strangely:** check that you built the firmware with `PURIST_BADGE` enabled.

## Sources

* [Hardware design files](https://github.com/badgeteam/hackerhotel-2020-hardware)
* [Firmware source](https://github.com/badgeteam/hackerhotel-2020-software)
* [Photos and story of the 2020 rework](https://github.com/badgeteam/website.old/tree/master/content/blog/bodgetheme2020/20200505_hh2020_sweatshop)
