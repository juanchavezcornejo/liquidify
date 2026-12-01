"use client"

import { createElement } from "react"
import { Body, Footer, type FormProps, FormRoot, Header, Section } from "../../components/form/form"
import { decodeFamilyChildren, type FamilyChildren } from "../../shared/family-children"

const members = { Header: Header, Body: Body, Footer: Footer, Section: Section }
export function FormClientRoot({ __lqChildren, ...props }: FormProps & { __lqChildren: FamilyChildren }) {
  return createElement(FormRoot, props, decodeFamilyChildren(__lqChildren, members))
}
