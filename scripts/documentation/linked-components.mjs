import { propDisplayTypes } from "./api-types.mjs"
import { compactProp } from "./contract.mjs"

export const componentProps = (component) =>
  component.props.filter((prop) => prop.declaredIn.startsWith("packages/@liquidify/"))
export function linkedSelections(page, component) {
  const selections = page.linkedComponents ?? []
  if (new Set(selections.map((item) => item.member)).size !== selections.length)
    throw new Error("Duplicate linked component selection")
  for (const selection of selections) {
    if (Object.keys(selection).some((key) => !["member", "description", "props"].includes(key)))
      throw new Error("Linked component facts cannot be authored")
    const member = component.linkedComponents?.find((item) => item.member === selection.member)
    if (!member) throw new Error(`Unknown linked component: ${component.name}.${selection.member}`)
    const props = selection.props ?? []
    if (new Set(props.map((prop) => prop.name)).size !== props.length)
      throw new Error("Duplicate linked property selection")
    for (const prop of props) {
      if (Object.keys(prop).some((key) => !["name", "note"].includes(key)))
        throw new Error("Linked property facts cannot be authored")
      if (!member.props.some((fact) => fact.name === prop.name))
        throw new Error(`Unknown linked property: ${component.name}.${selection.member}.${prop.name}`)
    }
  }
  return (component.linkedComponents ?? []).map((member) => ({
    member,
    selection: selections.find((item) => item.member === member.member) ?? { member: member.member },
  }))
}
export function resolveLinkedComponents(page, component, evidence = {}) {
  return linkedSelections(page, component).map(({ member, selection }) => ({
    ...member,
    ...(selection.description ? { description: selection.description } : {}),
    props: (selection.props ?? componentProps(member)).map(({ name, note }) => {
      const raw = member.props.find((prop) => prop.name === name)
      return {
        ...compactProp(raw),
        displayTypes: propDisplayTypes(raw, evidence[`${component.slug}.${member.member}`] ?? {}),
        ...(note ? { note } : {}),
      }
    }),
  }))
}
export function factComponent(component, reference) {
  if (!reference.member) return component
  const member = component.linkedComponents?.find((item) => item.member === reference.member)
  if (!member) throw new Error(`Unknown linked component: ${component.name}.${reference.member}`)
  return member
}
