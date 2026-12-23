import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva("inline-flex items-center rounded-full px-2", {
  variants: {
    tone: {
      neutral: "bg-stone-100 text-stone-900",
      accent: "bg-sky-100 text-sky-900",
    },
    size: {
      sm: "text-xs",
      lg: "text-base",
    },
  },
  defaultVariants: {
    tone: "neutral",
    size: "sm",
  },
});

export interface BadgeProps extends VariantProps<typeof badgeVariants> {
  className?: string;
  children?: React.ReactNode;
}

export function Badge({ className, tone, size, ...props }: BadgeProps) {
  return <span className={badgeVariants({ tone, size, className })} {...props} />;
}
