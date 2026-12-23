import { Button } from "@/components/ui/Button";

type ShellProps = React.ComponentProps<typeof Button>;

export function Shell(props: ShellProps) {
  return <Button {...props} />;
}

export function Rest({ tone, ...rest }: ShellProps) {
  return <Button tone={tone} {...rest} />;
}

export function Picked({ extra }: { extra: ShellProps }) {
  return <Button {...extra} />;
}
