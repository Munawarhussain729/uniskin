import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";

export default function Page() {
  return (
    <main>
      <Button tone="brand" emphasis="strong" className="mt-4">
        Save
      </Button>
      <Tag size="large">New</Tag>
    </main>
  );
}
