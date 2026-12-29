# Accessibility checks

[CyberSaathi](../README.md) / [Documentation](README.md) / Design and accessibility

Use WCAG 2.2 AA as a review target. This page records the scope of checks and open work. Formal conformance and hardware accessibility testing remain unverified.

| Task | Existing evidence | Still to check |
| --- | --- | --- |
| Narrow navigation | [Chromium test](../apps/web/e2e/cybersaathi.spec.ts) checks homepage horizontal overflow at 320 px | Drawers, long labels and zoom across all routes |
| Understand a warning | [English and Malayalam examples](SCREENSHOTS.md) | Reading order, focus changes and announcements |
| Choose a processing mode | [Settings capture](screenshots/web-settings-privacy.png) | Keyboard-only interaction and contrast in both themes |
| Use Android Simple Mode | [Test procedure](SENIOR_MODE.md) | TalkBack, font scaling, offline speech and interrupted playback |

## Open findings from the Android 16 emulator

| Screen | Observation at 320 × 640 | Acceptance check |
| --- | --- | --- |
| [Welcome](screenshots/onboarding.webp) | Dark text is difficult to distinguish from the background. | Measure contrast in both themes and check each translated label. |
| [Home](screenshots/android.webp) | The navigation bar covers part of the emergency action in the initial view. | Verify scroll clearance and that the complete action remains reachable with TalkBack and large fonts. |

Repeat on hardware before closing either item. No numeric contrast measurement is inferred from these images.

## Manual pass

1. With keyboard only, navigate from the header to each input type. Verify visible focus and a way back from each panel.
2. Submit a fictional example. Listen for the result and check whether the risk level is understandable without colour.
3. Repeat at 200% zoom or font size in English and Malayalam. Inspect clipping and action buttons.
4. Enable reduced motion and inspect both themes. Test validation errors and recovery.
5. Record OS, browser, assistive technology, build, expected result and observed behaviour. Include a synthetic screenshot where useful.

The 320 px assertion cannot establish screen reader compatibility or sufficient contrast. Add dedicated evidence for each item.

[Design reference](DESIGN_SYSTEM.md) · [Hardware matrix](ANDROID_DEVICE_TEST_PLAN.md)
