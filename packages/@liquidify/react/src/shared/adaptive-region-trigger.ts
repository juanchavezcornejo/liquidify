import type { AriaAttributes } from "react"
import type { ButtonProps } from "../components/button/button"

/** Spread onto a real Button, including its accessibility attributes and ref. */
export type AdaptiveRegionTriggerProps = ButtonProps & AriaAttributes
