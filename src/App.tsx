import React, { useState, useMemo } from 'react';
import { Database, TrendingUp, RefreshCw, Layers, CheckCircle2, Sliders, HelpCircle, FileText, ArrowRight, Activity, Percent, ArrowUpDown } from 'lucide-react';
import { MergedRecord, FileValidationReport, JoinConfig, FilterState, FieldMapping } from './types';
import { mergeDatasets, autoDetectBusinessFields, calculateMetrics } from './utils/dataEngine';
import DataUploader from './components/DataUploader';
import KPICards from './components/KPICards';
import ChartsSection from './components/ChartsSection';
import BusinessInsights from './components/BusinessInsights';
import DataTable from './components/DataTable';
import GlobalFilters from './components/GlobalFilters';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [mergedData, setMergedData] = useState<MergedRecord[] | null>(null);
  const [salesRaw, setSalesRaw] = useState<any[] | null>(null);
  const [storeRaw, setStoreRaw] = useState<any[] | null>(null);
  
  const [salesReport, setSalesReport] = useState<FileValidationReport | null>(null);
  const [storeReport, setStoreReport] = useState<FileValidationReport | null>(null);
  const [joinConfig, setJoinConfig] = useState<JoinConfig | null>(null);
  
  // Custom manual mappings in case the auto-detector needs adjustment
  const [customMapping, setCustomMapping] = useState<FieldMapping | null>(null);
  const [isMappingOpen, setIsMappingOpen] = useState(false);

  // Success alert message on upload
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters State
  const [filters, setFilters] = useState<FilterState>({
    searchQuery: '',
    region: '',
    storeType: '',
    category: '',
    startDate: '',
    endDate: '',
    storeName: '',
    city: '',
    week: ''
  });

  // Callback when datasets are parsed and link configured
  const handleDataMerged = (
    merged: any[],
    sales: any[],
    stores: any[],
    config: JoinConfig,
    sReport: FileValidationReport,
    stReport: FileValidationReport
  ) => {
    setSalesRaw(sales);
    setStoreRaw(stores);
    setSalesReport(sReport);
    setStoreReport(stReport);
    setJoinConfig(config);

    // Merge actual data using keys
    const result = mergeDatasets(sales, stores, config);
    setMergedData(result.merged);

    // Auto detect mapped fields from first record
    const detected = autoDetectBusinessFields(result.merged[0]);
    setCustomMapping(detected);

    // Show success alert
    setSuccessMessage(
      `Datasets combined successfully! Synced ${result.matchedCount.toLocaleString()} sales rows with store profiles on common column "${config.salesKey}".`
    );
    setTimeout(() => setSuccessMessage(null), 8000);
  };

  // Compute actual business fields in play
  const finalMapping = useMemo(() => {
    if (customMapping) return customMapping;
    if (mergedData && mergedData.length > 0) {
      return autoDetectBusinessFields(mergedData[0]);
    }
    return {
      salesField: '',
      profitField: '',
      quantityField: '',
      dateField: '',
      categoryField: '',
      storeNameField: '',
      regionField: '',
      storeTypeField: '',
      targetField: '',
      returnField: '',
      discountField: '',
      cityField: '',
      weekField: '',
      trafficField: '',
      stockField: ''
    };
  }, [mergedData, customMapping]);

  // Compute list of all columns in merged dataset to allow custom selection remapping
  const mergedColumns = useMemo(() => {
    if (!mergedData || mergedData.length === 0) return [];
    return Object.keys(mergedData[0]).filter(k => !k.startsWith('_'));
  }, [mergedData]);

  // Reset the dashboard back to uploads
  const resetApp = () => {
    setMergedData(null);
    setSalesRaw(null);
    setStoreRaw(null);
    setSalesReport(null);
    setStoreReport(null);
    setJoinConfig(null);
    setCustomMapping(null);
    setFilters({
      searchQuery: '',
      region: '',
      storeType: '',
      category: '',
      startDate: '',
      endDate: '',
      storeName: '',
      city: '',
      week: ''
    });
  };

  // Filter combined rows
  const filteredData = useMemo(() => {
    if (!mergedData) return [];

    return mergedData.filter(row => {
      // 1. Text Search Filter
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        const rowString = Object.values(row)
          .map(val => String(val ?? '').toLowerCase())
          .join(' ');
        if (!rowString.includes(query)) return false;
      }

      // 2. Product Category Filter
      if (filters.category && finalMapping.categoryField) {
        if (String(row[finalMapping.categoryField]) !== filters.category) return false;
      }

      // 3. Store Name Filter
      if (filters.storeName && finalMapping.storeNameField) {
        if (String(row[finalMapping.storeNameField]) !== filters.storeName) return false;
      }

      // 4. Region Filter
      if (filters.region && finalMapping.regionField) {
        if (String(row[finalMapping.regionField]) !== filters.region) return false;
      }

      // 5. Store Format Type Filter
      if (filters.storeType && finalMapping.storeTypeField) {
        if (String(row[finalMapping.storeTypeField]) !== filters.storeType) return false;
      }

      // 6. Week Filter
      if (filters.week && finalMapping.weekField) {
        if (String(row[finalMapping.weekField]) !== filters.week) return false;
      }

      // 7. City Filter
      if (filters.city && finalMapping.cityField) {
        if (String(row[finalMapping.cityField]) !== filters.city) return false;
      }

      // 6. Date window filtering
      if (finalMapping.dateField) {
        const rawDateVal = row[finalMapping.dateField];
        if (rawDateVal) {
          const rowTime = new Date(rawDateVal).getTime();
          
          if (filters.startDate) {
            const startTime = new Date(filters.startDate).getTime();
            if (rowTime < startTime) return false;
          }
          
          if (filters.endDate) {
            const endTime = new Date(filters.endDate).getTime();
            if (rowTime > endTime + 86399000) return false; // add ~24 hrs to include full day
          }
        }
      }

      return true;
    });
  }, [mergedData, filters, finalMapping]);

  // Calculate high level dashboard metrics for filtered rows
  const dashboardMetrics = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        totalSales: 0,
        totalProfit: 0,
        profitMargin: 0,
        totalQuantity: 0,
        avgSalesPerStore: 0,
        activeStoresCount: 0,
        topCategory: 'None',
        topCategorySales: 0,
        netSales: 0,
        targetSales: 0,
        targetAchievement: 0,
        averageTransactionValue: 0,
        totalReturns: 0,
        returnRate: 0,
        averageDiscount: 0
      };
    }
    return calculateMetrics(filteredData, finalMapping);
  }, [filteredData, finalMapping]);

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans text-slate-800 antialiased selection:bg-emerald-500 selection:text-white">
      {/* Dynamic Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-sm/5 backdrop-blur-md bg-white/95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-md shadow-emerald-500/10 text-white">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 tracking-tight">Retail Sales Intelligence</h1>
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Enterprise Performance Hub</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mergedData ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsMappingOpen(prev => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer shadow-sm/5"
                  id="btn-toggle-mapping"
                >
                  <Sliders className="h-3.5 w-3.5 text-slate-500" /> Remap Columns
                </button>
                <button
                  onClick={resetApp}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-100 rounded-xl transition-colors cursor-pointer"
                  id="btn-upload-new"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reset Datasets
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 bg-slate-50 border px-3 py-1.5 rounded-full">
                <Activity className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
                <span>Sync Center Ready</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full space-y-6">
        
        {/* Success alert message for datasets uploaded */}
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-start gap-3 shadow-sm text-sm text-emerald-800"
            id="success-upload-toast"
          >
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Datasets Integrated & Validated</p>
              <p className="text-emerald-700 text-xs leading-relaxed">{successMessage}</p>
            </div>
            <button 
              onClick={() => setSuccessMessage(null)} 
              className="text-emerald-500 hover:text-emerald-800 font-semibold text-xs ml-auto hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </motion.div>
        )}

        {/* Dynamic Mapping Customization Drawer/Tray */}
        <AnimatePresence>
          {isMappingOpen && mergedData && mergedData.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden p-5 space-y-4"
              id="mapping-customization-drawer"
            >
              <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Visual Schema Configuration</h4>
                  <p className="text-xs text-slate-400">Map the parsed CSV column names to key dashboard indicators</p>
                </div>
                <button
                  onClick={() => setIsMappingOpen(false)}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer"
                >
                  Save & Apply Settings
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {/* Sales Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Gross Sales Column</label>
                  <select
                    value={finalMapping.salesField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), salesField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Profit Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Net Profit Column</label>
                  <select
                    value={finalMapping.profitField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), profitField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Qty Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Quantity Sold Column</label>
                  <select
                    value={finalMapping.quantityField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), quantityField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Date Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Transaction Date Column</label>
                  <select
                    value={finalMapping.dateField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), dateField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Category Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Product Category Column</label>
                  <select
                    value={finalMapping.categoryField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), categoryField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Store Name Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Store Identifier Name Column</label>
                  <select
                    value={finalMapping.storeNameField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), storeNameField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Region Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Geographic Region Column</label>
                  <select
                    value={finalMapping.regionField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), regionField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Store Type Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Store Format Column</label>
                  <select
                    value={finalMapping.storeTypeField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), storeTypeField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Target Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Store Target Column</label>
                  <select
                    value={finalMapping.targetField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), targetField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Return Amount Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Return Amount Column</label>
                  <select
                    value={finalMapping.returnField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), returnField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Discount Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Discount Column</label>
                  <select
                    value={finalMapping.discountField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), discountField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* City Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Store City Column</label>
                  <select
                    value={finalMapping.cityField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), cityField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Week Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Sales Week Column</label>
                  <select
                    value={finalMapping.weekField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), weekField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Traffic Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Visitor Traffic Column</label>
                  <select
                    value={finalMapping.trafficField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), trafficField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>

                {/* Stock Level Map */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Inventory Stock Level Column</label>
                  <select
                    value={finalMapping.stockField}
                    onChange={(e) => setCustomMapping(prev => ({ ...(prev || finalMapping), stockField: e.target.value }))}
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-none focus:border-emerald-500 text-slate-700"
                  >
                    <option value="">-- None --</option>
                    {mergedColumns.map(col => <option key={col} value={col}>{col}</option>)}
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Conditional Layout Routing */}
        {mergedData && mergedData.length > 0 ? (
          <div className="space-y-8 animate-fade-in">
            
            {/* Global Filters Panel */}
            <GlobalFilters
              allMergedData={mergedData}
              filters={filters}
              onFiltersChange={setFilters}
              mapping={finalMapping}
            />
            
            {/* Dashboard Sub Header info */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm/5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                  <Database className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 leading-tight">Master Database Link Activated</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Merged <span className="font-semibold text-slate-800">{salesRaw?.length.toLocaleString()}</span> sales invoices with <span className="font-semibold text-slate-800">{storeRaw?.length.toLocaleString()}</span> stores profiles using join key <span className="font-semibold text-slate-800">"{joinConfig?.salesKey}"</span>.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 bg-emerald-50/50 text-emerald-800 border border-emerald-100 px-3 py-1.5 rounded-xl text-xs font-semibold self-start md:self-auto">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
                <span>100% Data Integrity Sync</span>
              </div>
            </div>

            {/* KPI Metrics Cards */}
            <KPICards metrics={dashboardMetrics} />

            {/* Business Insights Summary Section */}
            <BusinessInsights data={filteredData} mapping={finalMapping} />

            {/* Dashboard Graphs & Analytics Section */}
            <ChartsSection data={filteredData} mapping={finalMapping} />

            {/* Dynamic Search, Filter, Pagination and Spreadsheet Table */}
            <DataTable
              allMergedData={mergedData}
              filteredData={filteredData}
              filters={filters}
              onFiltersChange={setFilters}
              mapping={finalMapping}
            />

          </div>
        ) : (
          /* Landing Page: File upload hub and loaders */
          <div className="space-y-6">
            <DataUploader 
              onDataMerged={handleDataMerged}
              initialSalesData={salesRaw || undefined}
              initialStoreData={storeRaw || undefined}
            />
            
            {/* Helpful instructions layout */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <HelpCircle className="h-4.5 w-4.5 text-slate-400" /> Upload File Schema Guidelines
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                To maximize structural integration and automated mappings, ensure your CSV or Excel files share a linking code column representing Store IDs. Below are recommended templates:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-2">
                  <p className="font-semibold text-slate-700 flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-slate-400" /> Recommended Sales Log CSV:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-slate-500 pl-1 font-mono text-[10px]">
                    <li>Transaction ID, Date (YYYY-MM-DD), Store ID, Category, Sales, Quantity, Profit</li>
                  </ul>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 space-y-2">
                  <p className="font-semibold text-slate-700 flex items-center gap-1">
                    <Database className="h-3.5 w-3.5 text-slate-400" /> Recommended Store Profiles CSV:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-slate-500 pl-1 font-mono text-[10px]">
                    <li>Store ID, Store Name, Region, Store Type, Manager, Size (sq ft)</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-100 py-6 text-center text-xs text-slate-400">
        <p>© 2026 Retail Sales Intelligence. Built with React, Tailwind CSS and Recharts.</p>
      </footer>
    </div>
  );
}
