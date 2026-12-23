import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva("rounded-full px-2", {
  variants: {
    tone: {
      neutral: "bg-zinc-100",
      warn: `bg-amber-100 ${"text-amber-900"}`,
    },
  },
  defaultVariants: {
    tone: "neutral",
  },
});

export interface BadgeProps extends VariantProps<typeof badgeVariants> {
  className?: string;
}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={badgeVariants({ tone, className })} {...props} />;
}
