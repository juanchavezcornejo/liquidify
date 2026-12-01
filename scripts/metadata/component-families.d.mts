export interface FamilyMember {
  member: string; relationship: "owned" | "shared"; canonicalSlug?: string;
  sourcePath: string; specPath?: string; retiredNames: string[]; retiredSlugs: string[];
}
export interface ComponentFamily {
  packageName: string; slug: string; name: string; importPath: string; documentationUrl: string;
  sourcePath?: string; retiredNames?: string[]; retiredSlugs?: string[]; members: FamilyMember[];
}
export const componentFamilies: ComponentFamily[];
export function componentAnchor(name: string): string;
export const retiredComponentSlugs: Record<string, {parent: string; anchor: string; documentationUrl: string}>;
