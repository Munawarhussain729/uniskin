import { cva } from "class-variance-authority";

const buttonVariants = cva("inline-flex items-center", {
  variants: {
    tone: {
      solid: "bg-blue-600 text-white",
      ghost: "bg-transparent",
    },
  },
  defaultVariants: { tone: "solid" },
});

export function Button({
  className,
  tone,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "solid" | "ghost" }) {
  return <button className={buttonVariants({ tone }) + " " + (className ?? "")} {...props} />;
}
