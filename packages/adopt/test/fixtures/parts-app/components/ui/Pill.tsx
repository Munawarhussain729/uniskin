import { cva, type VariantProps } from "class-variance-authority";

const pillVariants = cva("inline-flex rounded-full px-2 text-xs", {
  variants: {
    tone: {
      calm: "bg-slate-100",
      loud: "bg-red-500 text-white",
    },
  },
  defaultVariants: {
    tone: "calm",
  },
});

export function Pill({
  tone,
  ...props
}: VariantProps<typeof pillVariants> & React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={pillVariants({ tone })} {...props} />;
}
