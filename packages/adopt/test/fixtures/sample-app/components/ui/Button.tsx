import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none",
  {
    variants: {
      color: {
        default: "bg-brand text-brand-fg hover:bg-brand/80",
        brand: "bg-brand text-brand-fg hover:bg-brand/80",
        danger: "bg-danger text-danger-fg hover:bg-danger/80",
        plain: "border border-edge text-ink bg-paper hover:bg-edge dark:bg-ink dark:text-paper",
      },
      variant: {
        outline: "border border-current bg-transparent",
        ghost: "bg-transparent text-current",
      },
      size: {
        default: "h-10 px-4 py-2",
        small: "h-8 px-2 text-xs",
        tall: "h-12 px-6 text-base",
      },
    },
    compoundVariants: [
      {
        variant: "outline",
        color: "danger",
        className: "text-danger hover:bg-danger hover:text-danger-fg",
      },
      {
        variant: "ghost",
        color: "default",
        className: "text-brand",
      },
    ],
    defaultVariants: {
      color: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export function Button({
  className,
  color,
  variant,
  size,
  loading,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        buttonVariants({ color, variant, size, className }),
        props.disabled ? "opacity-50 cursor-not-allowed" : "",
      )}
      disabled={props.disabled || loading}
      {...props}
    />
  );
}
export { buttonVariants };
