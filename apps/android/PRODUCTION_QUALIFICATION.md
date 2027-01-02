# Android production qualification

## CI evidence
- Run lint and unit tests for debug and beta variants.
- Assemble and verify debug and beta APKs.
- Build the unsigned release AAB and inspect its contents.
- Keep signing credentials out of the repository and CI logs.

## Required device evidence
- Test Android 8, a current Android release and a low-memory device.
- Test first launch offline, denied notifications, background/foreground transitions, rotation and app upgrades.
- Verify Keystore-backed vault migration and recovery using disposable profiles.
- Verify TalkBack, text scaling, contrast, Malayalam rendering and emergency-action reachability.
- Record screenshots, device/build identifiers, test outcomes and unresolved defects.

An unsigned AAB and emulator build are not a signed store release or a substitute for physical-device testing.
