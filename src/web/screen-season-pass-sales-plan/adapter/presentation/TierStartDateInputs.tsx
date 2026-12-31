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
            className="w-full rounded border border-[#BDBFC3] bg-white px-2 py-1"
            type="text"
            placeholder="例 2026-10-01"
            pattern="\\d{4}-\\d{2}-\\d{2}"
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
