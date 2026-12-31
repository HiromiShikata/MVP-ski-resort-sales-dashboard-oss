import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdvanceTicketInputView } from "./AdvanceTicketInputView";

const emptyProps = {
  facilityId: "",
  purchaseDate: "",
  usageDate: "",
  ticketType: "full_day" as const,
  ticketCount: "",
  amountYen: "",
  facilities: [],
  records: [],
  submitting: false,
  error: null,
  onFacilityChange: () => undefined,
  onPurchaseDateChange: () => undefined,
  onUsageDateChange: () => undefined,
  onTicketTypeChange: () => undefined,
  onTicketCountChange: () => undefined,
  onAmountYenChange: () => undefined,
  onSubmit: async () => undefined,
};

describe("AdvanceTicketInputView", () => {
  it("renders every advance-ticket field and ticket type", () => {
    const html = renderToStaticMarkup(<AdvanceTicketInputView {...emptyProps} />);

    for (const label of ["施設", "購入日", "利用日", "券の種類", "枚数", "金額"]) expect(html).toContain(label);
    for (const label of ["一日券", "半日券", "複数日券", "シーズン券"]) expect(html).toContain(label);
    expect(html).toContain("登録済みの前売り券");
    expect(html).toContain("—");
  });

  it("renders the registered record fields", () => {
    const html = renderToStaticMarkup(
      <AdvanceTicketInputView
        {...emptyProps}
        facilities={[{ id: "facility-1", name: "北の森", facilityType: "ski_resort", jmaAreaCode: "200000", createdAtIso: "2026-12-01T00:00:00.000Z" }]}
        records={[{ id: "ticket-1", facilityId: "facility-1", purchaseDate: "2026-12-01", usageDate: "2026-12-20", ticketType: "full_day", ticketCount: 2, amountYen: 12000, createdAtIso: "2026-12-01T01:00:00.000Z" }]}
      />,
    );

    for (const value of ["北の森", "2026-12-01", "2026-12-20", "一日券", "2", "12,000"]) expect(html).toContain(value);
  });
});
