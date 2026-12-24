import { Button } from "../ui/Button";
import { tokens, spreadTokens, computedTokens } from "../styles/tokens";
import { palette } from "../lib/palette";
import { mutable } from "../lib/palette";

export function Page() {
  return (
    <main>
      <Button className={tokens.primary}>Primary</Button>
      <Button className={tokens["ghost"]}>Ghost</Button>
      <Button className={palette.a}>Palette</Button>
      <Button className={tokens.missing}>Missing</Button>
      <Button className={tokens.choice}>Choice</Button>
      <Button className={computedTokens.x}>Computed</Button>
      <Button className={spreadTokens.a}>Spread</Button>
      <Button className={mutable.b}>Mutated</Button>
    </main>
  );
}

export function Shadowed({ tokens }: { tokens: Record<string, string> }) {
  return <Button className={tokens.primary}>Shadowed</Button>;
}
