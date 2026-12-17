# OmniRoute for Gentle Shell and GPUI
Preserve standalone Pi support.

## Specs
S1 “ya funciona bien en pi ahora creemos un nuevo plugin para https://github.com/Gentleman-Programming/gentle-shell-gpui porque no me aparese”
S2 “para los 2 en pi solo ya carga bien pero falta gentle shell y gpui”

## Tasks
T1 [x] S1-S2 Register OmniRoute for Shell and GPUI | inline | 56f101f
T2 [x] S1-S2 Verify both host paths and document usage | independent verification | docs: closing commit

## Log
L1 ya funciona bien en pi ahora creemos un nuevo plugin para https://github.com/Gentleman-Programming/gentle-shell-gpui porque no me aparese
L2 para los 2 en pi solo ya carga bien pero falta gentle shell y gpui
L3 GPUI helper before: nan only. After: nan and omniroute; native select/text/secret login and Pi CLI shared profile confirmed with synthetic key. 15/15 tests.
L4 Full Gentle Shell 5.4.0 package and GPUI helper passed with an isolated profile after supplying the missing contracts directory. Independent review found no blocker. No real credential or GUI window used.
