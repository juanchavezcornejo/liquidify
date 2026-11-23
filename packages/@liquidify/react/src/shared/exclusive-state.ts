/**
 * A public state axis accepts a controlled value or an uncontrolled seed, never
 * both. Distribution preserves discriminants when Props is itself a union.
 * Callbacks and every unrelated property retain their original contract.
 */
export type ExclusiveState<Props, Value extends keyof Props, Default extends keyof Props> = Props extends unknown
  ? Omit<Props, Value | Default> &
      (
        | (Readonly<Pick<Props, Value>> & { readonly [Key in Default]?: never })
        | ({ readonly [Key in Value]?: never } & Readonly<Pick<Props, Default>>)
      )
  : never
