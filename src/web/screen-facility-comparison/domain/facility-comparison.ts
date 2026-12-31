export type FacilityId = string;

export type SalesCategoryId = "liftTicket" | "restaurant" | "shop" | "parking";

export type SalesCategory = { id: SalesCategoryId; name: string };

export const salesCategories: readonly SalesCategory[] = [
  { id: "liftTicket", name: "リフト券" },
  { id: "restaurant", name: "レストラン" },
  { id: "shop", name: "売店" },
  { id: "parking", name: "駐車場" },
];

export type SalesManYenByCategory = Record<SalesCategoryId, number | null>;

export type FacilityComparisonRow = {
  facilityId: FacilityId;
  facilityName: string;
  salesManYen: number | null;
  salesManYenByCategory: SalesManYenByCategory;
  yoyPercent: number | null;
  advanceTicketRatioPercent: number | null;
  visitorCount: number | null;
  isSelected: boolean;
};

export type FacilityComparisonSummary = {
  salesManYen: number | null;
  salesManYenByCategory: SalesManYenByCategory;
  yoyAveragePercent: number | null;
  advanceTicketRatioAveragePercent: number | null;
  visitorCount: number | null;
};

export type FacilityComparison = {
  periodDays: number;
  rows: readonly FacilityComparisonRow[];
  summary: FacilityComparisonSummary;
};
