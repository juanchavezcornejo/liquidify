"use client"

import { type ComponentPropsWithRef, type ReactNode, useEffect, useRef, useState } from "react"
import type { ComposedProps } from "../../liquid-component-props"
import { CHECKMARK_GLYPH, COPY_GLYPH } from "../../shared/clipboard-glyphs"
import { requireText } from "../../shared/consumer-text"
import { IconFrame } from "../../shared/icon-frame"
import { nativeAttributes } from "../../shared/native-attributes"
import { TextLabel } from "../../shared/text-label"
import { Button } from "../button/button"
import { Text } from "../text/text"
export interface CodeToken {
  readonly content: string
  /** Semantic highlighting token. @defaultValue `undefined` */
  readonly kind?: string
}
/** Consumer-owned code-region and clipboard text. Supply the fields used by the chosen presentation. */
export interface CodeBlockLabels {
  /** Name of the copy action. Required when the copy button is enabled. */
  readonly copy: string
  /** Feedback after copying. Required when the copy button is enabled. */
  readonly copied: string
  /** Feedback after copying fails. Required when the copy button is enabled. */
  readonly copyFailed: string
  /** Accessible name for the code region. Required when filename is omitted. */
  readonly code: string
}

type CopyLabels = Omit<CodeBlockLabels, "code"> & Partial<Pick<CodeBlockLabels, "code">>

interface CodeBlockBaseProps
  extends ComposedProps<HTMLDivElement>,
    Omit<ComponentPropsWithRef<"div">, "children" | "style" | "className" | "ref" | "dangerouslySetInnerHTML"> {
  /** Original source, rendered and copied without normalization. */
  readonly source: string
  /** Precomputed tokens whose combined content must equal source. @defaultValue `undefined` */
  readonly tokens?: readonly CodeToken[]
  /** Informational language identifier. @defaultValue `"text"` */
  readonly language?: string
  /** Optional filename in the frame header. @defaultValue `undefined` */
  readonly filename?: string
  /** Caller-supplied language display label. @defaultValue `undefined` */
  readonly languageLabel?: ReactNode
  /** Header actions composed by the caller. @defaultValue `undefined` */
  readonly actions?: ReactNode
  /** Content after the source frame. @defaultValue `undefined` */
  readonly footer?: ReactNode
  /**
   * Whether to render the clipboard action.
   * @defaultValue true
   */
  readonly showCopyButton?: boolean
  /** Consumer-owned names and feedback for the code region and copy button.
   * @referenceType CodeBlockLabels
   */
  readonly labels?: Partial<CodeBlockLabels>
}

interface CodeBlockCopyFilenameProps extends CodeBlockBaseProps {
  readonly filename: string
  readonly labels: CopyLabels
}
interface CodeBlockCopyLabelProps extends CodeBlockBaseProps {
  readonly labels: CodeBlockLabels
}
interface CodeBlockPlainFilenameProps extends CodeBlockBaseProps {
  readonly filename: string
  readonly showCopyButton: false
}
interface CodeBlockPlainLabelProps extends CodeBlockBaseProps {
  readonly labels: Partial<CodeBlockLabels> & Pick<CodeBlockLabels, "code">
  readonly showCopyButton: false
}
export type CodeBlockProps =
  | CodeBlockCopyFilenameProps
  | CodeBlockCopyLabelProps
  | CodeBlockPlainFilenameProps
  | CodeBlockPlainLabelProps

/** Presentation only: tokenization is optional and never changes the original source. */
export function CodeBlock({
  source,
  tokens,
  language = "text",
  filename,
  languageLabel,
  actions,
  footer,
  showCopyButton = true,
  labels,
  className = "",
  ...props
}: CodeBlockProps) {
  const codeLabel = requireText(filename ?? labels?.code, "CodeBlock.filename or labels.code")
  if (showCopyButton) {
    for (const key of ["copy", "copied", "copyFailed"] as const) requireText(labels?.[key], `CodeBlock.labels.${key}`)
  }
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle")
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const request = useRef(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: A new source invalidates clipboard feedback and pending requests, even though reset only needs the change signal.
  useEffect(() => {
    setStatus("idle")
    return () => {
      clearTimeout(timer.current)
      request.current++
    }
  }, [source])
  const copied = status === "copied"
  const label = copied ? labels?.copied : status === "failed" ? labels?.copyFailed : labels?.copy
  async function copy() {
    const current = ++request.current
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(source)
      if (current === request.current) setStatus("copied")
    } catch {
      if (current === request.current) setStatus("failed")
    }
    if (current === request.current) timer.current = setTimeout(() => setStatus("idle"), 2000)
  }
  const validTokens = tokens?.map((token) => token.content).join("") === source ? tokens : undefined
  let offset = 0
  const renderedTokens = validTokens
    ?.filter((token) => token.content.length > 0)
    .map((token) => {
      const start = offset
      offset += token.content.length
      return token.kind ? (
        <span className="lq-code-block-token" data-token={token.kind} key={start}>
          {token.content}
        </span>
      ) : (
        token.content
      )
    })
  return (
    <div {...nativeAttributes(props)} className={`lq-code-block ${className}`} data-language={language}>
      {(filename || languageLabel || actions) && (
        <div className="lq-code-block-header">
          <Text variant="footnote" color="inherit">
            {filename}
          </Text>
          <TextLabel variant="footnote" color="inherit">
            {languageLabel}
          </TextLabel>
          {actions}
        </div>
      )}
      <div className="lq-code-block-content">
        {/* biome-ignore lint/a11y/useSemanticElements lint/a11y/noNoninteractiveTabindex: The named pre preserves source whitespace and must receive keyboard focus to scroll overflowing code. */}
        <pre role="region" tabIndex={0} aria-label={codeLabel} dir="ltr">
          <Text as="code" variant="subheadline" fontDesign="monospaced" lineHeight="standard" color="inherit">
            {renderedTokens ?? source}
          </Text>
        </pre>
        {showCopyButton && (
          <div className="lq-code-block-copy">
            <Button
              variant="bordered"
              size="small"
              leadingIcon={
                <IconFrame
                  name={copied ? "checkmark" : "copy"}
                  glyph={copied ? CHECKMARK_GLYPH : COPY_GLYPH}
                  aria-hidden="true"
                />
              }
              aria-label={requireText(label, "CodeBlock.copy status")}
              onClick={() => {
                void copy()
              }}
            >
              <span className="lq-code-block-copy-label">{label}</span>
            </Button>
            <Text className="lq-code-block-status" role="status" variant="footnote" color="inherit">
              {status === "idle" ? "" : label}
            </Text>
          </div>
        )}
      </div>
      {footer != null && <div className="lq-code-block-footer">{footer}</div>}
    </div>
  )
}
