export const TENANT_EXPORT_COLLECTIONS = ["facilities", "sales", "advanceTickets", "adCampaigns", "users", "roles", "auditLogs"] as const;

export interface TenantExportFacility { id: string; tenantId?: string; name: string; facilityType: string; jmaAreaCode: string; createdAtIso: string }
export interface TenantExportSale { id: string; date: string; facilityId: string; category: string; salesYen: number; visitorCount: number; createdAtIso: string }
export interface TenantExportAdvanceTicket { id: string; facilityId: string; purchaseDate: string; usageDate: string; ticketType: string; ticketCount: number; amountYen: number; createdAtIso: string }
export interface TenantExportAdCampaign { id: string; facilityId: string; recordDate: string; adCostYen: number; impressionCount: number; clickCount: number; siteSessionCount: number; createdAtIso: string; updatedAtIso: string }
export interface TenantExportRolePermission { area: string; operation: string }
export interface TenantExportRole { id: string; name: string; kind: string; facilityScope: string; permissions: TenantExportRolePermission[] }
export interface TenantExportUser { id: string; loginId: string; displayName: string; tenantId: string; tenantName: string; role: TenantExportRole }
export interface TenantExportAuditLog { id: string; tenantId: string; actorUserId: string; actorLoginId: string; action: string; target: string | null; ipAddress: string | null; createdAt: string }

export interface TenantExportDocument {
  exportedAt: string; tenantId: string;
  facilities: TenantExportFacility[]; sales: TenantExportSale[]; advanceTickets: TenantExportAdvanceTicket[];
  adCampaigns: TenantExportAdCampaign[]; users: TenantExportUser[]; roles: TenantExportRole[]; auditLogs: TenantExportAuditLog[];
}
export interface TenantExportSource { loadExportDocument(tenantId: string, exportedAt: string): Promise<TenantExportDocument> }
