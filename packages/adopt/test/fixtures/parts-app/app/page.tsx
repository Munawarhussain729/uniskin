import { DialogContent } from "@/components/ui/Dialog";
import { SheetContent } from "@/components/ui/Sheet";
import { TooltipContent } from "@/components/ui/Tooltip";
import { Pill } from "@/components/ui/Pill";

export default function Page() {
  return (
    <div>
      <DialogContent size="wide" />
      <SheetContent side="left" />
      <TooltipContent>Hint</TooltipContent>
      <Pill tone="loud" />
    </div>
  );
}
