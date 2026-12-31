import type { Facility, FacilityRepository } from "./facility";

export class InMemoryFacilityRepository implements FacilityRepository {
  private readonly facilitiesById = new Map<string, Facility>();

  async insert(facility: Facility): Promise<void> {
    this.facilitiesById.set(facility.id, facility);
  }

  async findById(facilityId: string): Promise<Facility | null> {
    return this.facilitiesById.get(facilityId) ?? null;
  }

  async findAll(): Promise<Facility[]> {
    return [...this.facilitiesById.values()];
  }

  async findExistingIds(facilityIds: string[]): Promise<string[]> {
    return facilityIds.filter((facilityId) => this.facilitiesById.has(facilityId));
  }
}
