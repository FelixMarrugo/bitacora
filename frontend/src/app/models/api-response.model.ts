export interface DashboardSummary {
  totalEntradas: number;
  pendientes: number;
  enErp: number;
  proveedorMasActivo: string;
}

export interface PurchaseOrderVerification {
  valid: boolean;
  yaIngresadoErp: boolean;
  message: string;
}
