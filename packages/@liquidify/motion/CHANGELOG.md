# @liquidify/motion changelog

## 0.1.0

- Animate a value with `stepSpring` and detect when it reaches its target with `isSettled`. The spring functions work without React.
- Coordinate shared glass transitions with `GlassEffectContainer` and `GlassEffectContainer.Item` from `@liquidify/motion/react`. This entry point requires React 19. Load `@liquidify/motion/morph.css` for the transitions.
- When migrating from a preview, replace `GlassMorphGroup` and `GlassMorphItem` with the container and its `.Item` member.

[Animate a value](README.md#animate-a-value) · [Shared surfaces](README.md#shared-surfaces-in-react)
