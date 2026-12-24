import { cva } from "class-variance-authority";

const tooltipVariants = cva("rounded-md bg-black px-3 py-1.5 text-sm text-white");

export function TooltipContent(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={tooltipVariants()} {...props} />;
}
