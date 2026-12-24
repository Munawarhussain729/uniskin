import type { Adapter, CssRuleObject } from "uniskin/adapter";

/** Print a JS value as an adapter-file literal (2-space indent). */
function printValue(value: unknown, indent: string): string {
  if (typeof value === "string") return JSON.stringify(value);
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length === 0) return "{}";
  const inner = indent + "  ";
  const lines = keys.map((key) => {
    const k = /^[a-zA-Z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
    return `${inner}${k}: ${printValue(obj[key], inner)},`;
  });
  return `{\n${lines.join("\n")}\n${indent}}`;
}

function printRecord(rec: Record<string, unknown> | undefined, indent: string): string {
  return printValue(rec ?? {}, indent);
}

const SLOT_ORDER = ["base", "intents", "styles", "sizes", "states", "variants"] as const;
const MODIFIER_ORDER: Record<string, readonly string[]> = {
  intents: ["primary", "secondary", "success", "warning", "danger", "info", "dark"],
  styles: ["outline", "ghost", "soft"],
  sizes: ["sm", "lg"],
  states: ["disabled", "loading", "active"],
};

function sortedKeys(obj: Record<string, unknown>, order?: readonly string[]): string[] {
  const keys = Object.keys(obj);
  if (!order) return keys.sort();
  return keys.sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

/**
 * Serialize an adapter to a deterministic `defineAdapter` ESM module:
 * same input, same output, byte for byte.
 */
export function printAdapter(adapter: Adapter): string {
  const lines: string[] = [
    `import { defineAdapter } from "uniskin";`,
    ``,
    `export default defineAdapter({`,
    `  name: ${JSON.stringify(adapter.name)},`,
  ];
  if (adapter.tokens && Object.keys(adapter.tokens).length > 0) {
    const tokens = Object.fromEntries(
      sortedKeys(adapter.tokens).map((k) => [k, adapter.tokens![k]]),
    );
    lines.push(`  tokens: ${printRecord(tokens, "  ")},`);
  }
  if (adapter.darkTokens !== undefined) {
    const dark = Object.fromEntries(
      sortedKeys(adapter.darkTokens).map((k) => [k, adapter.darkTokens![k]]),
    );
    lines.push(`  darkTokens: ${printRecord(dark, "  ")},`);
  }
  if (adapter.darkRootSelector) {
    lines.push(`  darkRootSelector: ${JSON.stringify(adapter.darkRootSelector)},`);
  }
  if (adapter.keyframes && Object.keys(adapter.keyframes).length > 0) {
    const kf = Object.fromEntries(
      sortedKeys(adapter.keyframes).map((k) => [k, adapter.keyframes![k]]),
    );
    lines.push(`  keyframes: ${printRecord(kf, "  ")},`);
  }
  const components = adapter.components ?? {};
  const names = Object.keys(components).sort();
  if (names.length > 0) {
    lines.push(`  components: {`);
    for (const name of names) {
      const def = components[name as keyof typeof components]!;
      const key = /^[a-zA-Z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
      lines.push(`    ${key}: {`);
      for (const group of SLOT_ORDER) {
        const slot = def[group as keyof typeof def] as Record<string, CssRuleObject> | CssRuleObject | undefined;
        if (!slot || Object.keys(slot).length === 0) continue;
        if (group === "base") {
          lines.push(`      base: ${printValue(slot, "      ")},`);
          continue;
        }
        const ordered = Object.fromEntries(
          sortedKeys(slot as Record<string, CssRuleObject>, MODIFIER_ORDER[group]).map((k) => [
            k,
            (slot as Record<string, CssRuleObject>)[k],
          ]),
        );
        lines.push(`      ${group}: ${printValue(ordered, "      ")},`);
      }
      lines.push(`    },`);
    }
    lines.push(`  },`);
  }
  lines.push(`});`, ``);
  return lines.join("\n");
}
