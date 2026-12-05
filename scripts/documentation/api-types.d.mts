import type ts from "typescript-classic"
export function parseType(text: string): ts.TypeNode
export function alternatives(node: ts.TypeNode): ts.TypeNode[]
export function callableReferences(text: string, checker: ts.TypeChecker, location: ts.Node): string[]
export function displayTypes(text: string, options?: {optional?: boolean; callables?: readonly string[]}): string[]
export function propDisplayTypes(prop: {name: string; type: string; required: boolean; typeReference?: {name: string; nullable?: boolean}}, evidence?: Record<string, string[]>): string[]
