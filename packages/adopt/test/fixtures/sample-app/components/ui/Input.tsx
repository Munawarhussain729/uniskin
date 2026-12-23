import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

export const inputVariants = cva(
  "w-full bg-field border-edge px-3 h-9 text-sm disabled:opacity-50 transition",
  {
    variants: {
      color: {
        default: "border-edge text-ink focus:border-brand",
        brand: "border-brand text-brand focus:border-brand",
        danger: "border-danger/50 text-danger focus:border-danger",
      },
      variant: {
        boxed: "border",
        flat: "bg-field-100",
        line: "border-b",
      },
      shadow: {
        none: "",
        md: "shadow-md",
      },
      radius: {
        none: "rounded-none",
        pill: "rounded-full",
      },
      size: {
        small: "h-8 text-xs",
        medium: "h-9 text-sm",
        "2xl": "h-14 text-lg",
      },
    },
    compoundVariants: [
      {
        variant: "flat",
        color: "brand",
        className: "bg-brand/10",
      },
    ],
    defaultVariants: {
      color: "default",
      size: "medium",
      variant: "boxed",
    },
  },
);

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    VariantProps<typeof inputVariants> {}

export function Input({ className, color, size, radius, variant, shadow, ...props }: InputProps) {
  return (
    <input
      className={cn(inputVariants({ color, size, radius, variant, shadow, className }))}
      {...props}
    />
  );
}
