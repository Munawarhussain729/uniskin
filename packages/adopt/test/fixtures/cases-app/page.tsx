import { cn } from "./lib/utils";
import { Badge } from "./ui/Badge";

export function Page({ active, big, mode }: { active: boolean; big: boolean; mode: string }) {
  return (
    <main>
      <Badge tone="accent">Same</Badge>
      <Badge tone="accent">Same</Badge>
      <Badge tone={big ? "neutral" : "accent"} size="sm">Either</Badge>
      <Badge tone="neutral" className={cn("ring", active && "ring-2")}>Two classes</Badge>
      <Badge tone="neutral" className={active && "underline"}>One class</Badge>
      <Badge tone="accent" className={mode === "a" ? "x-a" : "x-b"}>Literal options</Badge>
      <Badge tone="accent" className={mode}>Unknown</Badge>
      <Badge tone="neutral" className="underline">Static</Badge>
    </main>
  );
}
