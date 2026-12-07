/** Library-owned authoring contract. Technical facts exist only in resolved bundles. */
export type Inline =
  | { kind: 'text' | 'code'; text: string }
  | { kind: 'strong' | 'emphasis'; content: Inline[] }
  | { kind: 'link'; href: string; content: Inline[] }
  | { kind: 'fact'; reference: FactReference }
export type FactReference =
  | { kind: 'prop'; member?: string; name: string; field: 'type' | 'default' | 'required' }
  | { kind: 'token'; name: string; selector: string }
  | { kind: 'import' }
export type Block =
  | { kind: 'prose'; content: Inline[] }
  | { kind: 'list'; ordered?: boolean; items: Inline[][] }
  | { kind: 'subsection'; id: string; title: string; aliases?: string[]; blocks: Block[] }
  | { kind: 'note' | 'disclosure'; title: string; blocks: Block[] }
  | { kind: 'code'; language: 'tsx' | 'jsx' | 'ts' | 'js' | 'css' | 'json' | 'html' | 'bash' | 'text'; code: string }
  | { kind: 'example' | 'figure'; id: string }
  | { kind: 'examples'; ids: string[]; id?: string }
  | { kind: 'table'; columns: Inline[][]; rows: Inline[][][]; caption?: Inline[] }
  | { kind: 'reference'; reference: 'props' | 'tokens' | 'related' | 'resources' }
export interface PropSelection { name: string; note?: Inline[] }
export interface LinkedComponentSelection { member: string; description?: Inline[]; props?: PropSelection[] }
export interface LinkedComponent { member: string; usageName: string; relationship: "owned" | "shared"; canonicalSlug?: string; anchor: string; sourcePath: string; specPath?: string; retiredNames: string[]; retiredSlugs: string[]; description?: Inline[]; props: (Prop & {note?: Inline[]})[] }
export interface TokenSelection { name: string }
export interface TemplateSection { id: string; title: string; role: 'usage' | 'topic' | 'accessibility' | 'api' | 'customization' | 'related'; aliases?: string[]; blocks: Block[] }
export interface TemplateExample { id: string; title: string; description: string; source: string }
export interface FigureAsset { source: string; width: number; height: number }
export interface TemplateFigure {
  id: string; title: string; caption: Inline[]; alt: string; kind: 'capture' | 'diagram' | 'retained' | 'reference'; required: boolean
  example?: string; source?: string; assets?: {light: FigureAsset; dark: FigureAsset}; mobile?: {light: FigureAsset; dark: FigureAsset}; provenance?: string; brief?: string
}
export interface SourceReference { sourceId: string; relationship: 'direct' | 'related'; rationale: string; adaptation: string; headings: string[]; description?: Inline[] }
export interface RelatedLink { title: string; href: string; description?: Inline[] }
export interface SourceRecord { id: string; kind: 'apple-hig' | 'apple-swiftui'; title: string; url: string; markdownUrl: string; status: 'retrieved' | 'unavailable'; retrievedAt: string; sha256?: string; headings: string[]; error?: string; review?: {reviewer: string; reviewedAt: string; sha256: string; headings: string[]} }
export interface ComponentTemplate {
  $schema: string; schemaVersion: 4; slug: string; status: 'draft' | 'ready'
  header: {description: string; introduction: Inline[]; figure?: string}
  sections: TemplateSection[]; examples: TemplateExample[]; figures: TemplateFigure[]
  linkedComponents?: LinkedComponentSelection[]
  props: PropSelection[]; tokens: TokenSelection[]; related: (RelatedLink | SourceReference)[]
  resources: ({kind: 'source' | 'storybook'} | {kind: 'link'; title: string; href: string})[]
  researchException?: { reason: string }
  figureBriefs?: string[]
  review?: {reviewer: string; reviewedAt: string; evidence: string; content: string; figures: string}
}
export interface NamedTypeReference { name: string; description: string; definition?: string; nullable?: boolean; fields: { name: string; type: string; optional: boolean; description: string }[] }
export interface Prop { typeReference?: NamedTypeReference; name: string; type: string; displayTypes: string[]; required: boolean; requirement: 'required' | 'conditional' | 'optional'; description: string; defaultValue?: string; declaredIn: string }
export interface TemplateBundle {
  format: 'liquidify-component-template'; schemaVersion: 5; slug: string; package: {name: string; version: string}; page: ComponentTemplate
  linkedComponents: LinkedComponent[]
  contract: {name: string; importPath: string; props: Prop[]}
  tokens: {name: string; values: Record<string,string>; package: string}[]
  related: RelatedLink[]; research: {sources: SourceRecord[]; exception?: {reason: string}}
  importCode: string; resources: {title: string; href: string; memberAnchor?: string}[]
  examples: Record<string,{source: string; code: string; files: Record<string,string>; sha256: string}>
  figures: Record<string,{asset: {src: string; darkSrc: string; width: number; height: number; mobile?: {src: string; darkSrc: string; width: number; height: number}}; provenance?: Record<string,unknown>}>
  facts: Record<string,string>; assets: Record<string,{path: string; sha256: string; bytes: number}>
  evidence: {fingerprint: string; artifacts: Record<string,string>; sources: Record<string,string>}; diagnostics: string[]; fingerprint: string
}
