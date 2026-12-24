import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const chosenColor = "danger";

export default function Page({ flag, userColor, rest }: any) {
  return (
    <div>
      <Button color="brand" size="tall" className="mt-4" />
      <Button color="brand" className="lifted" />
      <Button color={flag ? "brand" : "danger"} size="small" />
      <Button color={userColor} />
      <Button {...rest} />
      <Button color={chosenColor} />
      <Input color="brand" radius="pill" shadow="md" size="2xl" />
      <Input color="brand" className={flag ? "mt-1" : "mt-2"} />
      <Input variant="flat" />
    </div>
  );
}
