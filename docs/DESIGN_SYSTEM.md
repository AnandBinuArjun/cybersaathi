# Interface design reference

[CyberSaathi](../README.md) / [Documentation](README.md) / Design and accessibility

Use the [web stylesheet](../apps/web/src/app/globals.css) as the source for active web colours. Compare [shared tokens](../packages/design-tokens/tokens.json) and the [Android design system](../apps/android/app/src/main/java/com/cybersaathi/app/core/designsystem) when changing themes.

| Purpose | Dark theme | Light theme |
| --- | --- | --- |
| Page | `#050D20` | `#F7F9FE` |
| Surface | `#0C1830` | `#FFFFFF` |
| Primary text | `#F8FAFF` | `#08152D` |
| Secondary text | `#A5B4CC` | `#485C78` |
| Border | `#223454` | `#DCE5F3` |

## Reading order

Use a clear heading, the warning, the immediate action and supporting details in that order. Keep confidence visible next to risk. Use words alongside icons and colour. Make the next action understandable even when a user skips technical details.

## Type and interaction

Web font stacks prefer Manrope for headings, Inter for body text and Noto Sans Malayalam for Malayalam. Use the system fallback when an optional family is unavailable. Give controls room for translated labels and aim for at least 44 × 44 CSS pixels on touch screens.

Test keyboard focus, reduced motion, line wrapping and high zoom before changing the layout. Review light and dark contrast independently.

[Brand assets](BRAND_GUIDELINES.md) · [Screen layouts](UI_REDESIGN.md) · [Accessibility checks](ACCESSIBILITY_REPORT.md)
