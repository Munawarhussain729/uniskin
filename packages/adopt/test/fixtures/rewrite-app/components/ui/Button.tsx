import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva("inline-flex items-center rounded-md px-3 py-1 font-medium", {
  variants: {
    tone: {
      neutral: "bg-slate-200 text-slate-900",
      brand: "bg-teal-600 text-white",
    },
    emphasis: {
      plain: "",
      strong: "font-bold",
    },
  },
  compoundVariants: [
    {
      tone: "brand",
      emphasis: "strong",
      className: "ring-2 ring-teal-300",
    },
  ],
  defaultVariants: {
    tone: "neutral",
    emphasis: "plain",
  },
});

export interface ButtonProps extends VariantProps<typeof buttonVariants> {
  className?: string;
}

export function Button({ className, tone, emphasis, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        buttonVariants({ tone, emphasis }),
        props.disabled ? "opacity-40" : "",
        className,
      )}
      {...props}
    />
  );
}
export { buttonVariants };
