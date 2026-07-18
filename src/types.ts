export interface SalesRecord {
  [key: string]: any;
}

export interface StoreRecord {
  [key: string]: any;
}

export interface MergedRecord {
  [key: string]: any;
}

export interface ColumnInfo {
  name: string;
  type: 'numeric' | 'date' | 'text' | 'boolean';
  sampleValues: any[];
  missingCount: number;
}

export interface FileValidationReport {
  fileName: string;
  fileSize: number;
  recordCount: number;
  columns: ColumnInfo[];
  errors: string[];
  warnings: string[];
  isValid: boolean;
}

export interface JoinConfig {
  salesKey: string;
  storeKey: string;
}

export interface FilterState {
  searchQuery: string;
  region: string;
  storeType: string;
  category: string;
  startDate: string;
  endDate: string;
  storeName: string;
  city: string;
  week: string;
}

export interface DashboardMetrics {
  totalSales: number;
  totalProfit: number;
  profitMargin: number;
  totalQuantity: number;
  avgSalesPerStore: number;
  activeStoresCount: number;
  topCategory: string;
  topCategorySales: number;
  // New metrics requested
  netSales: number;
  targetSales: number;
  targetAchievement: number;
  averageTransactionValue: number;
  totalReturns: number;
  returnRate: number;
  averageDiscount: number;
  conversionRate: number;
  stockoutRiskCount: number;
}

export interface FieldMapping {
  salesField: string;
  profitField: string;
  quantityField: string;
  dateField: string;
  categoryField: string;
  storeNameField: string;
  regionField: string;
  storeTypeField: string;
  // New field mappings
  targetField: string;
  returnField: string;
  discountField: string;
  cityField: string;
  weekField: string;
  trafficField: string;
  stockField: string;
}

