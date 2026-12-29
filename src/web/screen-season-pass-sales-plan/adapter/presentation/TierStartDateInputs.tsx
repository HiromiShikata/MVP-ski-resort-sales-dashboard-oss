export type TierStartDateInputsProps = {
  tiers: readonly { tierName: string; recordedStart: string }[];
  starts: Readonly<Record<string, string>>;
  onChange: (starts: Record<string, string>) => void;
};

export function TierStartDateInputs({
  tiers,
  starts,
  onChange,
}: TierStartDateInputsProps) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {tiers.map((tier) => (
        <label key={tier.tierName} className="grid gap-1 text-sm">
          {tier.tierName}
          <input
            type="date"
            value={starts[tier.tierName] ?? tier.recordedStart}
            onChange={(event) =>
              onChange({ ...starts, [tier.tierName]: event.target.value })
            }
          />
        </label>
      ))}
    </div>
  );
}
