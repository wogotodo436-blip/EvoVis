/**
 * Tiny class-name joiner. Keeps components readable without pulling in
 * clsx/tailwind-merge as a dependency for such a small project.
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
