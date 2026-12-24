import { Button } from "@/components/ui/Button";
import { cn, variantClasses } from "@/lib/utils";

export default function Page({
  active,
  extra,
  tone,
}: {
  active: boolean;
  extra: string;
  tone: "brand" | "plain";
}) {
  return (
    <div>
      <Button className={cn("mt-1", active && "ring-2", active ? "font-bold" : "font-normal")} />
      <Button className={`mt-2 ${extra}`} />
      <Button className={cn(variantClasses(tone), "mt-3")} />
      <Button className={cn("mt-4", { "shadow-sm": active, [extra]: true })} />
      <Button tone={tone} className={active ? "mt-5" : undefined} />
      <Button className={`mt-6 ${active ? "ring-4" : "ring-0"}`} />
      <Button tone="brand" className={cn("mt-7", active ? "mt-8" : "")} />
      <Button className="mt-9" />
    </div>
  );
}
