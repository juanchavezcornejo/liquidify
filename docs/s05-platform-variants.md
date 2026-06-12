§05 
## Platform variants — iOS · iPadOS · macOS.
Three variants. Selected explicitly by the consumer. Never auto-detected from the user-agent. The platform changes the look-and-feel only — the API surface and prop names are identical across variants. 

> ⚠ Re-framed by §24 (era two) — Era two replaces the single `<PlatformProvider>` with **three orthogonal, nestable providers** — `<Theme>` (scheme) · `<Material>` (glass default + shared filter host) · `<Backdrop>` (perf / volatility scope) — per D7. (`PlatformProvider` is already 0 files in code.) The platform *contract* below — explicit selection, never auto-detected, identical API across variants — still holds; only the provider that carries the scoped default changes. Locked by §22 via **ADR-0013** (provider-surface · new). See §24.4.

```
<PlatformProvider platform="macos">
  <App />
</PlatformProvider>

<Button platform="ios" />
```

### Precedence & default rules 
  1. `<PlatformProvider platform=...>` sets the contextual default.
  2. A component's `platform` prop, if provided, wins over context.
  3. If no provider is present, the default is `"ios"` (rationale: the largest Apple-aesthetic web audience). This default emits a development-mode warning so consumers notice the implicit choice.
  4. Auto-detection from `navigator.userAgent` is forbidden. Container queries for "wide-enough viewport ⇒ macOS look" are forbidden. Platform is a consumer choice, not an inferred attribute.

### What differs across variants 
| Concern | iOS | iPadOS | macOS |
| --- | --- | --- | --- |
| Touch / hover | Touch-first; no hover | Touch-first; no hover | Hover required |
| Default control sizes | 44pt min hit target | 44pt min hit target | 32pt typical, 22pt mini |
| Glass material | Translucent, vibrant | Translucent, slightly heavier | Chrome-leaning, more saturation |
| Type ramp | iOS HIG Display/Text | iOS HIG Display/Text + reading sizes | macOS HIG Display/Body |
| Default radius | 10–14pt | 10–14pt | 6–10pt |
| Press feedback | Scale + opacity | Scale + opacity | Tint shift, no scale |
| Shadow weight | Soft, ambient | Soft, ambient | Crisp, directional |

### What stays identical across variants 
  * **Component API surface** — props, events, ARIA roles, ref types.
  * **Behaviour** — keyboard navigation, focus order, controlled/uncontrolled patterns.
  * **Token names** — `--lq-color-bg-primary`, `--lq-radius-control`, etc. The values change per variant; the names do not.

> Why no auto-detection — The library may be embedded in dashboards, design tools, marketing sites, and Electron-wrapped desktops where navigator.userAgent is meaningless or wrong. Forcing the consumer to declare the variant explicitly removes a category of "why does it look wrong on my Mac" bug reports. ADR-0019 in flight.
