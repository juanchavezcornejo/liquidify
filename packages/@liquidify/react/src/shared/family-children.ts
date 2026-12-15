import { Children, createElement, type ElementType, Fragment, isValidElement, type ReactNode } from "react"

interface MemberNode {
  readonly format: "liquidify-family-child-v1"
  readonly member: string
  readonly key: string | null
  readonly props: Record<string, unknown>
}
export type FamilyChildren = ReactNode | MemberNode | readonly FamilyChildren[]
type Members = Readonly<Record<string, ElementType>>

/** Encode only members recognized before the RSC boundary obscures their types. */
export function encodeFamilyChildren(children: ReactNode, members: Members): FamilyChildren {
  if (Array.isArray(children)) {
    // Assign React's positional keys before rebuilding unkeyed JSX siblings.
    // React keeps these distinct from explicit keys, including "0" and "null".
    const siblings = children.some((child) => isValidElement(child) && child.key === null)
      ? Children.toArray(children)
      : children
    return siblings.map((child) => encodeFamilyChildren(child, members))
  }
  if (!isValidElement<Record<string, unknown>>(children)) {
    if (children && typeof children === "object" && Symbol.iterator in children)
      return encodeFamilyChildren(Array.from(children as Iterable<ReactNode>), members)
    return children
  }
  const member =
    children.type === Fragment ? "$fragment" : Object.keys(members).find((name) => children.type === members[name])
  if (!member) return children
  return {
    format: "liquidify-family-child-v1",
    member,
    key: children.key,
    props: {
      ...children.props,
      ...(Object.hasOwn(children.props, "children")
        ? { children: encodeFamilyChildren(children.props.children as ReactNode, members) }
        : {}),
    },
  }
}

/** Rebuild actual leaf identities before the owning client's strict validation. */
export function decodeFamilyChildren(children: FamilyChildren, members: Members): ReactNode {
  if (Array.isArray(children)) return children.map((child) => decodeFamilyChildren(child, members))
  if (
    !children ||
    typeof children !== "object" ||
    !("format" in children) ||
    children.format !== "liquidify-family-child-v1"
  )
    return children as ReactNode
  const node = children as MemberNode
  const type = node.member === "$fragment" ? Fragment : members[node.member]
  if (!type) throw new Error(`Unknown transported family member: ${node.member}`)
  return createElement(type, {
    ...node.props,
    // Passing null explicitly to createElement creates the literal key "null".
    key: node.key ?? undefined,
    ...(Object.hasOwn(node.props, "children")
      ? { children: decodeFamilyChildren(node.props.children as FamilyChildren, members) }
      : {}),
  })
}
