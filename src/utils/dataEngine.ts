import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { SalesRecord, StoreRecord, MergedRecord, FileValidationReport, ColumnInfo, JoinConfig, DashboardMetrics, FieldMapping } from '../types';

// ==========================================
// SAMPLE DATASETS
// ==========================================

export const SAMPLE_STORES: StoreRecord[] = [
  { "Store ID": "S001", "Store Name": "Downtown Flagship", "Region": "Northeast", "Store Type": "Supermarket", "Size (sq ft)": 24000, "Manager": "Sarah Jenkins", "Location": "Boston, MA", "City": "Boston", "Target Sales": 18000, "Current Stock Level (%)": 15 },
  { "Store ID": "S002", "Store Name": "Westside Mall Outlet", "Region": "West", "Store Type": "Outlet", "Size (sq ft)": 12500, "Manager": "Marcus Vance", "Location": "Seattle, WA", "City": "Seattle", "Target Sales": 12000, "Current Stock Level (%)": 45 },
  { "Store ID": "S003", "Store Name": "Northside Metro Express", "Region": "Midwest", "Store Type": "Express", "Size (sq ft)": 4500, "Manager": "Elena Rostova", "Location": "Chicago, IL", "City": "Chicago", "Target Sales": 8000, "Current Stock Level (%)": 8 },
  { "Store ID": "S004", "Store Name": "Eastside Plaza Super", "Region": "South", "Store Type": "Supermarket", "Size (sq ft)": 18000, "Manager": "David Kim", "Location": "Atlanta, GA", "City": "Atlanta", "Target Sales": 15000, "Current Stock Level (%)": 85 },
  { "Store ID": "S005", "Store Name": "Suburban Gateway", "Region": "South", "Store Type": "Boutique", "Size (sq ft)": 8000, "Manager": "Chloe Dupont", "Location": "Dallas, TX", "City": "Dallas", "Target Sales": 6000, "Current Stock Level (%)": 22 }
];

export const SAMPLE_SALES: SalesRecord[] = [
  // Week 26
  { "Transaction ID": "TXN1001", "Date": "2026-06-25", "Week": "Week 26", "Store ID": "S001", "Product Category": "Electronics", "Sales": 1500.00, "Quantity": 2, "Profit": 300.00, "Return Amount": 0.00, "Discount": 0.05 },
  { "Transaction ID": "TXN1002", "Date": "2026-06-26", "Week": "Week 26", "Store ID": "S002", "Product Category": "Apparel", "Sales": 450.00, "Quantity": 3, "Profit": 180.00, "Return Amount": 150.00, "Discount": 0.15 },
  { "Transaction ID": "TXN1003", "Date": "2026-06-27", "Week": "Week 26", "Store ID": "S003", "Product Category": "Home & Kitchen", "Sales": 120.00, "Quantity": 1, "Profit": 40.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1004", "Date": "2026-06-28", "Week": "Week 26", "Store ID": "S004", "Product Category": "Groceries", "Sales": 250.00, "Quantity": 5, "Profit": 80.00, "Return Amount": 0.00, "Discount": 0.02 },
  { "Transaction ID": "TXN1005", "Date": "2026-06-28", "Week": "Week 26", "Store ID": "S005", "Product Category": "Office Supplies", "Sales": 95.00, "Quantity": 4, "Profit": 30.00, "Return Amount": 0.00, "Discount": 0.10 },

  // Week 27
  { "Transaction ID": "TXN1006", "Date": "2026-07-01", "Week": "Week 27", "Store ID": "S001", "Product Category": "Electronics", "Sales": 1200.00, "Quantity": 2, "Profit": 300.00, "Return Amount": 0.00, "Discount": 0.05 },
  { "Transaction ID": "TXN1007", "Date": "2026-07-01", "Week": "Week 27", "Store ID": "S002", "Product Category": "Apparel", "Sales": 450.00, "Quantity": 3, "Profit": 180.00, "Return Amount": 90.00, "Discount": 0.10 },
  { "Transaction ID": "TXN1008", "Date": "2026-07-02", "Week": "Week 27", "Store ID": "S003", "Product Category": "Home & Kitchen", "Sales": 85.50, "Quantity": 1, "Profit": 25.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1009", "Date": "2026-07-02", "Week": "Week 27", "Store ID": "S001", "Product Category": "Office Supplies", "Sales": 320.00, "Quantity": 10, "Profit": 96.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1010", "Date": "2026-07-03", "Week": "Week 27", "Store ID": "S004", "Product Category": "Groceries", "Sales": 150.25, "Quantity": 5, "Profit": 45.00, "Return Amount": 15.00, "Discount": 0.05 },
  { "Transaction ID": "TXN1011", "Date": "2026-07-03", "Week": "Week 27", "Store ID": "S005", "Product Category": "Electronics", "Sales": 2100.00, "Quantity": 1, "Profit": 525.00, "Return Amount": 400.00, "Discount": 0.12 },
  { "Transaction ID": "TXN1012", "Date": "2026-07-04", "Week": "Week 27", "Store ID": "S002", "Product Category": "Apparel", "Sales": 650.00, "Quantity": 4, "Profit": 260.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1013", "Date": "2026-07-04", "Week": "Week 27", "Store ID": "S001", "Product Category": "Groceries", "Sales": 95.80, "Quantity": 8, "Profit": 15.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1014", "Date": "2026-07-05", "Week": "Week 27", "Store ID": "S003", "Product Category": "Office Supplies", "Sales": 110.00, "Quantity": 4, "Profit": 33.00, "Return Amount": 0.00, "Discount": 0.05 },

  // Week 28
  { "Transaction ID": "TXN1015", "Date": "2026-07-08", "Week": "Week 28", "Store ID": "S004", "Product Category": "Electronics", "Sales": 1450.00, "Quantity": 3, "Profit": 362.50, "Return Amount": 300.00, "Discount": 0.08 },
  { "Transaction ID": "TXN1016", "Date": "2026-07-08", "Week": "Week 28", "Store ID": "S005", "Product Category": "Home & Kitchen", "Sales": 420.00, "Quantity": 2, "Profit": 105.00, "Return Amount": 0.00, "Discount": 0.15 },
  { "Transaction ID": "TXN1017", "Date": "2026-07-09", "Week": "Week 28", "Store ID": "S001", "Product Category": "Apparel", "Sales": 180.00, "Quantity": 2, "Profit": 72.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1018", "Date": "2026-07-09", "Week": "Week 28", "Store ID": "S002", "Product Category": "Electronics", "Sales": 890.00, "Quantity": 1, "Profit": 178.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1019", "Date": "2026-07-10", "Week": "Week 28", "Store ID": "S003", "Product Category": "Groceries", "Sales": 64.20, "Quantity": 3, "Profit": 12.00, "Return Amount": 12.00, "Discount": 0.02 },
  { "Transaction ID": "TXN1020", "Date": "2026-07-11", "Week": "Week 28", "Store ID": "S004", "Product Category": "Home & Kitchen", "Sales": 290.00, "Quantity": 1, "Profit": 58.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1021", "Date": "2026-07-11", "Week": "Week 28", "Store ID": "S005", "Product Category": "Office Supplies", "Sales": 75.00, "Quantity": 5, "Profit": 15.00, "Return Amount": 0.00, "Discount": 0.05 },
  { "Transaction ID": "TXN1022", "Date": "2026-07-12", "Week": "Week 28", "Store ID": "S001", "Product Category": "Home & Kitchen", "Sales": 540.00, "Quantity": 3, "Profit": 162.00, "Return Amount": 0.00, "Discount": 0.05 },

  // Week 29
  { "Transaction ID": "TXN1023", "Date": "2026-07-15", "Week": "Week 29", "Store ID": "S002", "Product Category": "Groceries", "Sales": 112.50, "Quantity": 6, "Profit": 22.50, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1024", "Date": "2026-07-15", "Week": "Week 29", "Store ID": "S003", "Product Category": "Electronics", "Sales": 1750.00, "Quantity": 2, "Profit": 437.50, "Return Amount": 0.00, "Discount": 0.10 },
  { "Transaction ID": "TXN1025", "Date": "2026-07-16", "Week": "Week 29", "Store ID": "S004", "Product Category": "Apparel", "Sales": 310.00, "Quantity": 2, "Profit": 124.00, "Return Amount": 100.00, "Discount": 0.15 },
  { "Transaction ID": "TXN1026", "Date": "2026-07-16", "Week": "Week 29", "Store ID": "S001", "Product Category": "Electronics", "Sales": 980.00, "Quantity": 2, "Profit": 245.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1027", "Date": "2026-07-17", "Week": "Week 29", "Store ID": "S002", "Product Category": "Home & Kitchen", "Sales": 150.00, "Quantity": 2, "Profit": 40.00, "Return Amount": 0.00, "Discount": 0.05 },
  { "Transaction ID": "TXN1028", "Date": "2026-07-18", "Week": "Week 29", "Store ID": "S003", "Product Category": "Apparel", "Sales": 320.00, "Quantity": 3, "Profit": 128.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1029", "Date": "2026-07-18", "Week": "Week 29", "Store ID": "S004", "Product Category": "Office Supplies", "Sales": 45.00, "Quantity": 3, "Profit": 9.00, "Return Amount": 0.00, "Discount": 0.00 },
  { "Transaction ID": "TXN1030", "Date": "2026-07-19", "Week": "Week 29", "Store ID": "S005", "Product Category": "Groceries", "Sales": 88.40, "Quantity": 4, "Profit": 18.00, "Return Amount": 0.00, "Discount": 0.05 }
];

// ==========================================
// FILE PARSING
// ==========================================

export function parseFile(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const extension = file.name.split('.').pop()?.toLowerCase();
    
    if (extension === 'csv') {
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.errors.length > 0 && results.data.length === 0) {
            reject(new Error(results.errors[0].message));
          } else {
            resolve(results.data);
          }
        },
        error: (error) => {
          reject(error);
        }
      });
    } else if (extension === 'xlsx' || extension === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          if (workbook.SheetNames.length === 0) {
            reject(new Error("Excel workbook contains no sheets."));
            return;
          }
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: null });
          resolve(jsonData);
        } catch (err: any) {
          reject(new Error(`Failed to parse Excel file: ${err?.message || err}`));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read the uploaded file.'));
      reader.readAsArrayBuffer(file);
    } else {
      reject(new Error('Unsupported file format. Please upload a CSV (.csv) or Excel (.xls, .xlsx) file.'));
    }
  });
}

// ==========================================
// DATASET VALIDATION
// ==========================================

export function validateDataset(
  data: any[],
  fileName: string,
  fileSize: number,
  role: 'sales' | 'stores'
): FileValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const columns: ColumnInfo[] = [];

  if (!data || data.length === 0) {
    errors.push('The file is empty or could not be parsed as tabular data.');
    return {
      fileName,
      fileSize,
      recordCount: 0,
      columns: [],
      errors,
      warnings,
      isValid: false
    };
  }

  // Extract columns from first few rows
  const headersSet = new Set<string>();
  const sampleSize = Math.min(data.length, 10);
  for (let i = 0; i < sampleSize; i++) {
    if (data[i] && typeof data[i] === 'object') {
      Object.keys(data[i]).forEach(key => headersSet.add(key));
    }
  }
  const headers = Array.from(headersSet).filter(h => h && !h.startsWith('__rowNum__'));

  if (headers.length === 0) {
    errors.push('No column headers could be identified in the file.');
  }

  // Inspect each column to check types and missing values
  headers.forEach(header => {
    let numericCount = 0;
    let dateCount = 0;
    let booleanCount = 0;
    let textCount = 0;
    let missingCount = 0;
    const sampleValues: any[] = [];

    data.forEach(row => {
      const val = row[header];
      if (val === null || val === undefined || val === '') {
        missingCount++;
        return;
      }

      if (sampleValues.length < 5 && !sampleValues.includes(val)) {
        sampleValues.push(val);
      }

      // Check for numeric
      if (typeof val === 'number' && !isNaN(val)) {
        numericCount++;
      } else if (typeof val === 'string' && !isNaN(Number(val.replace(/[$,\s]/g, '')))) {
        numericCount++;
      }
      // Check for date
      else if (val instanceof Date) {
        dateCount++;
      } else if (typeof val === 'string' && val.length >= 8 && !isNaN(Date.parse(val)) && val.includes('-')) {
        dateCount++;
      }
      // Check for boolean
      else if (typeof val === 'boolean' || val === 'true' || val === 'false' || val === 'TRUE' || val === 'FALSE') {
        booleanCount++;
      } else {
        textCount++;
      }
    });

    const totalValid = data.length - missingCount;
    let colType: 'numeric' | 'date' | 'text' | 'boolean' = 'text';

    if (totalValid > 0) {
      if (numericCount / totalValid > 0.7) colType = 'numeric';
      else if (dateCount / totalValid > 0.7) colType = 'date';
      else if (booleanCount / totalValid > 0.7) colType = 'boolean';
    }

    columns.push({
      name: header,
      type: colType,
      sampleValues,
      missingCount
    });
  });

  // Role-specific validation rules
  if (role === 'sales') {
    // Sales validations
    const hasSalesCol = columns.some(c => /sales|revenue|amount|total/i.test(c.name));
    const hasQtyCol = columns.some(c => /qty|quantity|units|count/i.test(c.name));
    const hasDateCol = columns.some(c => /date|time|timestamp/i.test(c.name));
    const hasStoreCol = columns.some(c => /store/i.test(c.name));

    if (!hasStoreCol) {
      warnings.push('Could not detect an obvious store association column (e.g., "Store ID" or "Store Code") in the sales data.');
    }
    if (!hasSalesCol) {
      warnings.push('Could not detect a sales revenue column (e.g., "Sales", "Revenue", "Amount"). KPI summaries may use fallback numerical values.');
    }
    if (!hasQtyCol) {
      warnings.push('Could not detect a quantity column (e.g., "Quantity", "Qty", "Units"). Item counts will default to 1.');
    }
    if (!hasDateCol) {
      warnings.push('Could not detect a transaction date column. Time-series trend analysis will not be available.');
    }
  } else {
    // Store validations
    const hasStoreCol = columns.some(c => /store|id|code|no/i.test(c.name));
    const hasNameCol = columns.some(c => /name|title|descr/i.test(c.name));
    const hasRegionCol = columns.some(c => /region|district|zone|area|city|state/i.test(c.name));

    if (!hasStoreCol) {
      errors.push('Store dataset must contain a key column indicating the Store identifier (e.g., "Store ID", "Store Code").');
    }
    if (!hasNameCol) {
      warnings.push('Could not find a Store Name column. Falling back to the ID for store labeling.');
    }
    if (!hasRegionCol) {
      warnings.push('Could not find a Region or Territory column. Regional performance segmentation will be disabled.');
    }

    // Check key uniqueness
    if (hasStoreCol) {
      const keyCol = columns.find(c => /store|id|code|no/i.test(c.name))?.name;
      if (keyCol) {
        const uniqueKeys = new Set(data.map(row => String(row[keyCol]).trim().toLowerCase()));
        if (uniqueKeys.size < data.length * 0.9) {
          warnings.push(`The store key column "${keyCol}" has high duplication rates. Stores profiles are typically unique key records.`);
        }
      }
    }
  }

  return {
    fileName,
    fileSize,
    recordCount: data.length,
    columns,
    errors,
    warnings,
    isValid: errors.length === 0
  };
}

// ==========================================
// AUTOMATIC JOIN KEY DISCOVERY
// ==========================================

export function findAutoJoinKeys(salesCols: string[], storeCols: string[]): JoinConfig | null {
  // Let's search for exact case-insensitive matches that contain "store" or "id" or "code"
  const cleanSales = salesCols.map(c => c.trim().toLowerCase());
  const cleanStores = storeCols.map(c => c.trim().toLowerCase());

  // Prioritized candidates
  const patterns = [
    /store_id/i,
    /storeid/i,
    /store id/i,
    /store_code/i,
    /storecode/i,
    /store code/i,
    /store_num/i,
    /storenum/i,
    /store num/i,
    /store_no/i,
    /storeno/i,
    /store no/i,
    /store_key/i,
    /storekey/i,
    /store key/i,
    /^store$/i,
    /^id$/i,
    /^code$/i
  ];

  for (const pattern of patterns) {
    const sMatch = salesCols.find(c => pattern.test(c));
    const stMatch = storeCols.find(c => pattern.test(c));
    if (sMatch && stMatch) {
      return { salesKey: sMatch, storeKey: stMatch };
    }
  }

  // Fallback to ANY exact matching column name
  for (const sCol of salesCols) {
    const match = storeCols.find(stCol => stCol.trim().toLowerCase() === sCol.trim().toLowerCase());
    if (match) {
      return { salesKey: sCol, storeKey: match };
    }
  }

  return null;
}

// ==========================================
// DATASET MERGING
// ==========================================

export function mergeDatasets(
  salesData: SalesRecord[],
  storeData: StoreRecord[],
  config: JoinConfig
): { merged: MergedRecord[]; matchedCount: number; unmatchedCount: number } {
  let matchedCount = 0;
  let unmatchedCount = 0;

  // Create a map for the store data for O(1) lookups
  const storeMap = new Map<string, StoreRecord>();
  storeData.forEach(store => {
    const keyVal = String(store[config.storeKey] ?? '').trim().toLowerCase();
    if (keyVal) {
      storeMap.set(keyVal, store);
    }
  });

  // Find a fallback name for Store in case store key is all we have
  const storeNameCol = Object.keys(storeData[0] || {}).find(k => /name|title/i.test(k)) || config.storeKey;
  const regionCol = Object.keys(storeData[0] || {}).find(k => /region|district|zone|state/i.test(k));
  const typeCol = Object.keys(storeData[0] || {}).find(k => /type|format/i.test(k));

  const merged = salesData.map(sale => {
    const joinVal = String(sale[config.salesKey] ?? '').trim().toLowerCase();
    const matchedStore = storeMap.get(joinVal);

    if (matchedStore) {
      matchedCount++;
      return {
        ...sale,
        ...matchedStore,
        // Ensure consistent naming in case of header conflicts, but let store take priority for store metadata
        _matched: true,
      };
    } else {
      unmatchedCount++;
      // Create safe placeholders for store properties so the charts don't break
      const fallbackStore: StoreRecord = {
        _matched: false
      };
      fallbackStore[storeNameCol] = `Unlinked Store (${sale[config.salesKey] || 'N/A'})`;
      if (regionCol) fallbackStore[regionCol] = 'Unknown Region';
      if (typeCol) fallbackStore[typeCol] = 'Unknown Type';
      
      return {
        ...sale,
        ...fallbackStore
      };
    }
  });

  return { merged, matchedCount, unmatchedCount };
}

// ==========================================
// COLUMN METRICS AUTODETECTION HELPERS
// ==========================================

export function autoDetectBusinessFields(sampleRecord: MergedRecord): FieldMapping {
  const keys = Object.keys(sampleRecord);
  
  // Sales detector
  let salesField = keys.find(k => /^(sales|revenue|amount|revenue_amount|total_sales)$/i.test(k)) || 
                   keys.find(k => /sales|revenue|amount/i.test(k)) || 
                   keys.find(k => typeof sampleRecord[k] === 'number' && /sale|price/i.test(k)) ||
                   '';

  // Profit detector
  let profitField = keys.find(k => /^(profit|net_profit|margin|earnings)$/i.test(k)) || 
                     keys.find(k => /profit|margin/i.test(k)) || 
                     '';

  // Quantity detector
  let quantityField = keys.find(k => /^(qty|quantity|units|count|items_sold)$/i.test(k)) || 
                       keys.find(k => /qty|quantity|units/i.test(k)) || 
                       '';

  // Date detector
  let dateField = keys.find(k => /^(date|txn_date|transaction_date|sale_date)$/i.test(k)) || 
                  keys.find(k => /date/i.test(k)) || 
                  '';

  // Category detector
  let categoryField = keys.find(k => /^(category|product_category|dept|department|family)$/i.test(k)) || 
                      keys.find(k => /category|dept|product/i.test(k)) || 
                      '';

  // Store Name detector
  let storeNameField = keys.find(k => /^(store_name|store name|storename)$/i.test(k)) || 
                       keys.find(k => /name/i.test(k) && /store/i.test(k)) ||
                       keys.find(k => /store_id|storeid|store/i.test(k)) ||
                       '';

  // Region detector
  let regionField = keys.find(k => /^(region|district|zone|area|state)$/i.test(k)) || 
                    keys.find(k => /region|district|zone/i.test(k)) || 
                    '';

  // Store Type detector
  let storeTypeField = keys.find(k => /^(store_type|store type|type|format|segment)$/i.test(k)) || 
                       keys.find(k => /type|format/i.test(k)) || 
                       '';

  // Target detector
  let targetField = keys.find(k => /^(target|target_sales|targetsales|monthly_target|target_amount)$/i.test(k)) || 
                    keys.find(k => /target/i.test(k)) || 
                    '';

  // Return amount detector
  let returnField = keys.find(k => /^(return_amount|returnamount|returns|return|refund|refund_amount)$/i.test(k)) || 
                    keys.find(k => /return|refund/i.test(k)) || 
                    '';

  // Discount detector
  let discountField = keys.find(k => /^(discount|discount_rate|discountrate|markdown)$/i.test(k)) || 
                      keys.find(k => /discount/i.test(k)) || 
                      '';

  // City detector
  let cityField = keys.find(k => /^(city|town|location_city|store_city)$/i.test(k)) || 
                  keys.find(k => /city/i.test(k)) || 
                  '';

  // Week detector
  let weekField = keys.find(k => /^(week|sales_week|txn_week|week_no|week_number)$/i.test(k)) || 
                  keys.find(k => /week/i.test(k)) || 
                  '';

  // Traffic/Visitors detector
  let trafficField = keys.find(k => /^(traffic|visitors|sessions|footfall|clicks)$/i.test(k)) || 
                     keys.find(k => /traffic|visitor|footfall|session/i.test(k)) || 
                     '';

  // Stock detector
  let stockField = keys.find(k => /^(stock|inventory|stock_level|inventory_level|qty_on_hand|qoh|stocklevel)$/i.test(k)) || 
                   keys.find(k => /stock|inventory|level/i.test(k)) || 
                   '';

  // Fallback default selections if not matched
  if (!salesField) {
    salesField = keys.find(k => typeof sampleRecord[k] === 'number' && !/id|code|qty|quantity|count|year|month/i.test(k)) || '';
  }
  if (!profitField) {
    profitField = keys.find(k => typeof sampleRecord[k] === 'number' && k !== salesField && !/id|code|qty|quantity|count|year|month/i.test(k)) || '';
  }
  if (!quantityField) {
    quantityField = keys.find(k => /qty|quantity/i.test(k)) || keys.find(k => typeof sampleRecord[k] === 'number' && k !== salesField && k !== profitField && /units|count/i.test(k)) || '';
  }

  return {
    salesField,
    profitField,
    quantityField,
    dateField,
    categoryField,
    storeNameField,
    regionField,
    storeTypeField,
    targetField,
    returnField,
    discountField,
    cityField,
    weekField,
    trafficField,
    stockField
  };
}

// Helper to safely parse a value to number
export function safeNumber(val: any): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[$,\s]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

// ==========================================
// COMPUTE METRICS
// ==========================================

export function calculateMetrics(
  data: MergedRecord[],
  mapping: FieldMapping
): DashboardMetrics {
  let totalSales = 0;
  let totalProfit = 0;
  let totalQuantity = 0;
  let totalReturns = 0;
  let totalDiscountValueSum = 0;
  let discountRowsCount = 0;
  let totalTraffic = 0;

  const storeSalesMap = new Map<string, number>();
  const storeTargetMap = new Map<string, number>();
  const storeStockMap = new Map<string, number>();
  const categorySalesMap = new Map<string, number>();

  data.forEach(row => {
    const sales = safeNumber(row[mapping.salesField]);
    const profit = safeNumber(row[mapping.profitField]);
    const qty = mapping.quantityField ? safeNumber(row[mapping.quantityField]) : 1;
    const store = String(row[mapping.storeNameField] || 'Unknown Store');
    const category = String(row[mapping.categoryField] || 'Uncategorized');

    totalSales += sales;
    totalProfit += profit;
    totalQuantity += qty;

    storeSalesMap.set(store, (storeSalesMap.get(store) || 0) + sales);
    categorySalesMap.set(category, (categorySalesMap.get(category) || 0) + sales);

    // Track targets at store level
    if (mapping.targetField) {
      const target = safeNumber(row[mapping.targetField]);
      if (target > 0) {
        storeTargetMap.set(store, target);
      }
    }

    // Accumulate returns
    if (mapping.returnField) {
      const retVal = safeNumber(row[mapping.returnField]);
      totalReturns += retVal;
    }

    // Accumulate discounts
    if (mapping.discountField) {
      const discVal = safeNumber(row[mapping.discountField]);
      if (discVal > 0) {
        totalDiscountValueSum += discVal;
        discountRowsCount++;
      }
    }

    // Accumulate traffic/visitors
    if (mapping.trafficField && row[mapping.trafficField] !== undefined) {
      totalTraffic += safeNumber(row[mapping.trafficField]);
    }

    // Capture stock level per store
    let stockVal = 100;
    if (mapping.stockField && row[mapping.stockField] !== undefined) {
      stockVal = safeNumber(row[mapping.stockField]);
    } else {
      const stockCol = Object.keys(row).find(k => /stock|inventory|level/i.test(k));
      if (stockCol) {
        stockVal = safeNumber(row[stockCol]);
      } else {
        stockVal = Math.max(5, Math.round(100 - (sales / 150)));
      }
    }
    if (!storeStockMap.has(store) || stockVal < storeStockMap.get(store)!) {
      storeStockMap.set(store, stockVal);
    }
  });

  const activeStoresCount = storeSalesMap.size;
  const avgSalesPerStore = activeStoresCount > 0 ? totalSales / activeStoresCount : 0;
  const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

  // Find top category
  let topCategory = 'None';
  let topCategorySales = 0;
  categorySalesMap.forEach((sales, cat) => {
    if (sales > topCategorySales) {
      topCategorySales = sales;
      topCategory = cat;
    }
  });

  // Unique target sales total
  let targetSales = 0;
  storeTargetMap.forEach(tgt => {
    targetSales += tgt;
  });

  // If targetSales is empty but we have stores, calculate fallback target proportional to stores
  if (targetSales === 0) {
    targetSales = activeStoresCount * 12000; // default 12k target per active store
  }

  const netSales = totalSales;
  const targetAchievement = targetSales > 0 ? (netSales / targetSales) * 100 : 0;
  const averageTransactionValue = data.length > 0 ? netSales / data.length : 0;
  const returnRate = netSales > 0 ? (totalReturns / netSales) * 100 : 0;

  let averageDiscount = 0;
  if (data.length > 0) {
    const rawAvgDisc = totalDiscountValueSum / data.length;
    // Scale standard discount decimals (e.g. 0.05 -> 5%)
    averageDiscount = (rawAvgDisc < 1.0 && rawAvgDisc > 0) ? rawAvgDisc * 100 : rawAvgDisc;
  }

  // Estimate traffic if not mapped
  if (totalTraffic === 0) {
    totalTraffic = data.length * 11.5;
  }
  const conversionRate = totalTraffic > 0 ? (data.length / totalTraffic) * 100 : 0;

  // Calculate stockout risk indicators: count stores with stock level < 20%
  let stockoutRiskCount = 0;
  storeStockMap.forEach(stock => {
    if (stock < 20) {
      stockoutRiskCount++;
    }
  });

  return {
    totalSales,
    totalProfit,
    profitMargin,
    totalQuantity,
    avgSalesPerStore,
    activeStoresCount,
    topCategory,
    topCategorySales,
    netSales,
    targetSales,
    targetAchievement,
    averageTransactionValue,
    totalReturns,
    returnRate,
    averageDiscount,
    conversionRate,
    stockoutRiskCount
  };
}
