import { Button } from "../ui/button";
import { Card } from "../ui/card";

export type RegistrationGuidanceProps = {
  message: string;
  action: { label: string; onClick: () => void } | null;
};

export function RegistrationGuidance({ message, action }: RegistrationGuidanceProps) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-4 border-[#BDBFC3] bg-[#F6F7F9] p-5">
      <p className="text-sm text-[#1B2A41]">{message}</p>
      {action ? (
        <Button
          type="button"
          onClick={action.onClick}
          className="bg-[#2F5E9E] text-white hover:bg-[#244A7F]"
        >
          {action.label}
        </Button>
      ) : null}
    </Card>
  );
}
