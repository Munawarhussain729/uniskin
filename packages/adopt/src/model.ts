import type { ComponentName } from "uniskin/adapter";

/** The tri-state label every scanned item gets. */
export type Label = "automatic" | "needs review" | "unsupported";

export interface SourceRef {
  /** Path relative to the scanned root. */
  file: string;
  /** 1-based line number. */
  line: number;
}

/** One labelled row in the scan report. */
export interface ScanItem extends SourceRef {
  label: Label;
  summary: string;
}

/** A cva compoundVariants entry: classes applied when every axis matches. */
export interface CompoundRule {
  when: Record<string, string>;
  classes: string[];
}

/**
 * Literal classes added around the cva call (the `cn()` extras), with the
 * condition that guards them when they sit inside a conditional.
 */
export interface ExtraClasses {
  /** Condition text (e.g. "props.disabled"), or null when unconditional. */
  condition: string | null;
  classes: string[];
}

/** A cva-styled component found in the scanned app. */
export interface ComponentModel {
  /** Exported component name (e.g. "Button"). */
  name: string;
  file: string;
  line: number;
  /** Local name of the cva variable (e.g. "buttonVariants"). */
  cvaVar: string;
  /** cva base class string, split into classes. */
  base: string[];
  /** Named variant axes; values map each option to its classes. */
  axes: { name: string; values: Record<string, string[]> }[];
  compounds: CompoundRule[];
  defaults: Record<string, string>;
  extras: ExtraClasses[];
  label: Label;
  notes: string[];
  /** Vocabulary word this component ports as, or null (set by `assignVocabulary`). */
  vocab: ComponentName | null;
  /** Why `vocab` is null: shown in scan, generate, rewrite. */
  vocabNote?: string;
}

/** One JSX usage of a scanned component. */
export interface Usage {
  component: string;
  /** `file` of the component the usage's import resolves to. */
  definedIn: string;
  file: string;
  line: number;
  /**
   * Resolved literal values per prop; a prop with several literals means an
   * enumerable dynamic expression (e.g. a ternary of literals).
   */
  props: Record<string, string[]>;
  /** Literal className classes; null when the expression is not fully literal. */
  className: string[] | null;
  /**
   * Static part of a non-literal `className` (`cn(...)`, template literal,
   * conditional). `classes` is the union of every class string that can
   * appear, with branches never combined, so no class set is invented.
   * `unknownParts` counts sub-expressions that could not be read; when it is
   * 0, `classes` is exhaustive, otherwise the real className may add more.
   * Null when className is absent or fully literal (then `className` holds
   * it). Such usages are always labelled needs review, and their notes still
   * mention "className".
   */
  classNamePartial: { classes: string[]; unknownParts: number } | null;
  /**
   * True when every spread attribute forwards a parameter of the enclosing
   * function (`<Button {...props} />` in a wrapper component), so the usage
   * says nothing about the wrapper's own call sites. Also noted in `notes`.
   */
  wrapper: boolean;
  /**
   * Prop names that could not be resolved statically and do not affect
   * styling (event handlers, `value`, …). Style-relevant dynamics live in
   * `notes` instead and mark the usage needs review.
   */
  dynamicProps: string[];
  label: Label;
  notes: string[];
}

export interface ScanResult {
  root: string;
  components: ComponentModel[];
  usages: Usage[];
  /** Every labelled item (components, usages, unsupported systems), sorted. */
  items: ScanItem[];
}
