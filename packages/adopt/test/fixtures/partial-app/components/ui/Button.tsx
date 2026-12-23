import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";

const buttonVariants = cva("inline-flex items-center rounded-md text-sm", {
  variants: {
    tone: {
      brand: "bg-brand text-brand-fg",
      plain: "bg-paper text-ink",
    },
  },
  defaultVariants: {
    tone: "brand",
  },
});

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "brand" | "plain";
}

export function Button({ className, tone, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ tone }), className)} {...props} />;
}
