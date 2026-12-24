import { cva, type VariantProps } from "class-variance-authority";

const sheetVariants = cva("fixed inset-y-0 bg-white p-6", {
  variants: {
    side: {
      right: "right-0 border-l",
      left: "left-0 border-r",
    },
  },
  defaultVariants: {
    side: "right",
  },
});

export function SheetContent({
  side,
  ...props
}: VariantProps<typeof sheetVariants> & React.HTMLAttributes<HTMLDivElement>) {
  return <div className={sheetVariants({ side })} {...props} />;
}
