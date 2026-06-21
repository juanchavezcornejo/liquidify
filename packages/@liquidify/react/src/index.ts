/**
 * React component library for Apple's Liquid Glass material.
 *
 * `@liquidify/react` is the consumer-facing package. It exports React components
 * that render the Liquid Glass material using the four-layer engine from
 * `@liquidify/glass` and design tokens from `@liquidify/tokens`.
 *
 * ## Component structure
 *
 * Every component lives in `src/components/<name>/` as exactly five files:
 *
 * - `spec.md` — canonical specification (§11 schema)
 * - `<name>.tsx` — implementation
 * - `<name>.test.tsx` — unit tests
 * - `<name>.stories.tsx` — Storybook stories
 * - `<name>.e2e.spec.ts` — Playwright end-to-end tests
 *
 * ## Exports
 *
 * Named exports only. No default exports.
 *
 * ## Unit policy (ADR-0003)
 *
 * `rem`-primary, tokens-only. All visual values come from `--lq-*` tokens.
 * Raw `px`, `em`, and `pt` are forbidden — enforced by `no_raw_css_units.py`.
 *
 * @see ADR-0003 — CSS units and token policy
 * @see §07 — Repository structure (bible)
 * @see §11 — Spec as source of truth (bible)
 */

export type { ButtonProps, ButtonRole, ButtonSize, ButtonVariant } from "./components/button/button"
export { Button } from "./components/button/button"
export type { MenuItem, MenuNode, MenuProps, MenuSection, MenuSubmenu } from "./components/menu/menu"
export { Menu } from "./components/menu/menu"
export type { PickerItem, PickerPlacement, PickerProps, PickerVariant } from "./components/picker/picker"
export { Picker } from "./components/picker/picker"
export type { PopUpButtonProps, PopUpItem } from "./components/pop-up-button/pop-up-button"
export { PopUpButton } from "./components/pop-up-button/pop-up-button"
export type { ProgressIndicatorProps, ProgressIndicatorSize } from "./components/progress-indicator/progress-indicator"
export { ProgressIndicator } from "./components/progress-indicator/progress-indicator"
export type {
  SegmentedControlItemProps,
  SegmentedControlProps,
  SegmentedControlSize,
} from "./components/segmented-control/segmented-control"
export { SegmentedControl } from "./components/segmented-control/segmented-control"
export type { SliderProps, SliderVariant } from "./components/slider/slider"
export { Slider } from "./components/slider/slider"
export type {
  LineLimit,
  TextFieldProps,
  TextFieldSizing,
  TextFieldVariant,
} from "./components/text-field/text-field"
export { TextField } from "./components/text-field/text-field"
export type { ToggleProps } from "./components/toggle/toggle"
export { Toggle } from "./components/toggle/toggle"
export type { IconName, IconProps } from "./icon"
export { Icon } from "./icon"
export type {
  ControlProps,
  LiquidColor,
  LiquidTint,
  PresentationalProps,
  SizedControlProps,
  TintableControlProps,
} from "./liquid-component-props"
export { LIQUID_COLORS, LIQUID_TINTS } from "./liquid-component-props"
export type { PopoverContentProps, PopoverProps, PopoverTriggerProps } from "./overlay/overlay"
export { Popover } from "./overlay/overlay"
export type { Size } from "./sizing"
export { SIZE_SCALE } from "./sizing"
export type { SlotProps } from "./slot"
export { Slot } from "./slot"
