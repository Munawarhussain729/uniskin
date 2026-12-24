import { cva, type VariantProps } from "class-variance-authority";

const dialogVariants = cva("fixed left-1/2 top-1/2 rounded-lg bg-white p-6", {
  variants: {
    size: {
      default: "max-w-lg",
      wide: "max-w-2xl",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

export function DialogContent({
  size,
  ...props
}: VariantProps<typeof dialogVariants> & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={dialogVariants({ size })} {...props} />;
}
