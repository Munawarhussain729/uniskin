export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

// Apps read env at module level; the render page has to survive that.
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost";
