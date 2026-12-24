export function cn(...inputs: unknown[]): string {
  return inputs.filter(Boolean).join(" ");
}

export function variantClasses(tone: string): string {
  return tone;
}
