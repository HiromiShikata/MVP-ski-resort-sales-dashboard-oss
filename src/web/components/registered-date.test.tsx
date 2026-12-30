import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdSiteAccessInputView } from "../screen-ad-site-access-input/adapter/presentation/AdSiteAccessInputView";
import { AdvanceTicketInputView } from "../screen-advance-ticket-input/adapter/presentation/AdvanceTicketInputView";

const facilities = [{ id: "facility-1", name: "白馬エリア", facilityType: "ski_resort" as const, jmaAreaCode: "hakuba", createdAtIso: "2026-12-01T00:00:00Z" }];
const createdAtIso = "2026-12-30T15:00:00Z";

describe("registered date on the input screens", () => {
  it.each([
    {
      screen: "ad and site access input",
      element: (
        <AdSiteAccessInputView
          {...({} as Parameters<typeof AdSiteAccessInputView>[0])}
          registrationGuidanceReleased={true}
          facilities={facilities}
          records={[{ id: "ad-1", facilityId: "facility-1", recordDate: "2026-12-01", adCostYen: 1, impressionCount: 1, clickCount: 1, siteSessionCount: 1, createdAtIso, updatedAtIso: createdAtIso }]}
        />
      ),
    },
    {
      screen: "advance ticket input",
      element: (
        <AdvanceTicketInputView
          {...({} as Parameters<typeof AdvanceTicketInputView>[0])}
          registrationGuidanceReleased={true}
          facilities={facilities}
          records={[{ id: "ticket-1", facilityId: "facility-1", purchaseDate: "2026-12-01", usageDate: "2026-12-02", ticketType: "full_day", ticketCount: 1, amountYen: 1, createdAtIso }]}
        />
      ),
    },
  ])("is the Japanese date on $screen", ({ element }) => {
    expect(renderToStaticMarkup(element)).toContain("<td>2026-12-31</td>");
  });
});
