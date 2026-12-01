import { createElement } from "react"
import type { FormRoot } from "../components/form/form"
import { Body, Footer, type FormProps, Header, Section } from "../components/form/form"
import { encodeFamilyChildren } from "../shared/family-children"

export { Section }

import { FormClientRoot } from "./client/form"

const members = { Header: Header, Body: Body, Footer: Footer, Section: Section }

/** Server-safe Form facade. Stateful implementations retain their client boundaries. */
export const Form = /* @__PURE__ */ Object.assign(
  function Form(props: FormProps): ReturnType<typeof FormRoot> {
    return createElement(
      FormClientRoot,
      {
        ...props,
        __lqChildren: encodeFamilyChildren(props.children, members),
      },
      undefined,
    )
  },
  {
    displayName: "Form",
    Header: Header,
    Body: Body,
    Footer: Footer,
    Section: Section,
  },
)
