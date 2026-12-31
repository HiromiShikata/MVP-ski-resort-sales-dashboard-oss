import { describe, expect, it, vi } from "vitest";
import { D1SalesRecordRepository } from "./D1SalesRecordRepository";

describe("D1SalesRecordRepository.existsForFacilityIds", () => {
  it("returns false without preparing SQL for an empty facility list", async () => {
    const prepare = vi.fn();
    const repository = new D1SalesRecordRepository({ prepare } as unknown as D1Database);

    await expect(repository.existsForFacilityIds([])).resolves.toBe(false);
    expect(prepare).not.toHaveBeenCalled();
  });

  it("checks more than 100 facilities with one json_each query", async () => {
    const facilityIds = Array.from({ length: 101 }, (_, index) => `facility-${index}`);
    let sql = "";
    let boundValue: unknown;
    const database = {
      prepare(statement: string) {
        sql = statement;
        return {
          bind(value: unknown) {
            boundValue = value;
            return this;
          },
          first: async () => ({ found: 1 }),
        };
      },
    };
    const repository = new D1SalesRecordRepository(database as unknown as D1Database);

    await expect(repository.existsForFacilityIds(facilityIds)).resolves.toBe(true);

    expect(sql).toContain("json_each(?)");
    expect(JSON.parse(boundValue as string)).toEqual(facilityIds);
  });
});
