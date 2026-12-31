type AssignmentRow = { facility_id: string };

export class D1UserFacilityAssignmentRepository {
  constructor(private readonly database: D1Database) {}

  async findAssignedFacilityIds(userId: string): Promise<string[]> {
    const result = await this.database
      .prepare("SELECT facility_id FROM user_facility_assignments WHERE user_id = ? ORDER BY facility_id ASC")
      .bind(userId)
      .all<AssignmentRow>();
    return result.results.map((row) => row.facility_id);
  }
}
