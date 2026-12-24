import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const tagVariants = cva("inline-flex rounded px-2 text-sm", {
  variants: {
    size: {
      small: "text-xs",
      large: "text-lg",
    },
  },
  defaultVariants: {
    size: "small",
  },
});

export interface TagProps extends VariantProps<typeof tagVariants> {
  className?: string;
}

export function Tag({ className, size, ...props }: TagProps) {
  return <span className={cn(tagVariants({ size }), "shrink-0", className)} {...props} />;
}
