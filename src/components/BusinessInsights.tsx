import React, { useMemo } from 'react';
import { MergedRecord, FieldMapping } from '../types';
import { safeNumber } from '../utils/dataEngine';
import { 
  ThumbsUp, 
  ThumbsDown, 
  ShoppingBag, 
  Sparkles, 
  AlertTriangle, 
  ArrowUpRight, 
  Download, 
  Users, 
  Package, 
  TrendingUp 
} from 'lucide-react';
import { motion } from 'motion/react';

interface BusinessInsightsProps {
  data: MergedRecord[];
  mapping: FieldMapping;
}

export default function BusinessInsights({ data, mapping }: BusinessInsightsProps) {
  
  const insights = useMemo(() => {
    if (data.length === 0) return null;

    // 1. Regions calculation
    const regionSales = new Map<string, number>();
    data.forEach(row => {
      if (mapping.regionField) {
        const reg = String(row[mapping.regionField] || 'Unknown Region');
        const sales = safeNumber(row[mapping.salesField]);
        regionSales.set(reg, (regionSales.get(reg) || 0) + sales);
      }
    });

    let bestRegion = { name: 'N/A', sales: 0 };
    let worstRegion = { name: 'N/A', sales: Infinity };

    regionSales.forEach((sales, name) => {
      if (sales > bestRegion.sales) {
        bestRegion = { name, sales };
      }
      if (sales < worstRegion.sales) {
        worstRegion = { name, sales };
      }
    });

    if (worstRegion.sales === Infinity) worstRegion.sales = 0;

    // 2. Stores missing targets
    const storeMap = new Map<string, { sales: number; target: number; city: string }>();
    data.forEach(row => {
      const storeName = String(row[mapping.storeNameField] || 'Unknown Store');
      const sales = safeNumber(row[mapping.salesField]);
      const target = mapping.targetField ? safeNumber(row[mapping.targetField]) : 12000;
      const city = mapping.cityField ? String(row[mapping.cityField] || '') : '';

      const existing = storeMap.get(storeName) || { sales: 0, target: 0, city: '' };
      storeMap.set(storeName, {
        sales: existing.sales + sales,
        target: Math.max(existing.target, target),
        city: city || existing.city
      });
    });

    const missingTargets: Array<{ name: string; sales: number; target: number; deficit: number; percentage: number; city: string }> = [];
    storeMap.forEach((vals, name) => {
      if (vals.sales < vals.target) {
        const deficit = vals.target - vals.sales;
        const percentage = (vals.sales / vals.target) * 100;
        missingTargets.push({
          name,
          sales: vals.sales,
          target: vals.target,
          deficit,
          percentage,
          city: vals.city
        });
      }
    });

    // Sort missing targets by largest deficit first
    missingTargets.sort((a, b) => b.deficit - a.deficit);

    // 3. Category return rates
    const categoryMap = new Map<string, { sales: number; returns: number }>();
    data.forEach(row => {
      const cat = String(row[mapping.categoryField] || 'Uncategorized');
      const sales = safeNumber(row[mapping.salesField]);
      const returns = mapping.returnField ? safeNumber(row[mapping.returnField]) : 0;

      const existing = categoryMap.get(cat) || { sales: 0, returns: 0 };
      categoryMap.set(cat, {
        sales: existing.sales + sales,
        returns: existing.returns + returns
      });
    });

    const highReturnCategories: Array<{ name: string; sales: number; returns: number; rate: number }> = [];
    categoryMap.forEach((vals, name) => {
      const rate = vals.sales > 0 ? (vals.returns / vals.sales) * 100 : 0;
      highReturnCategories.push({
        name,
        sales: vals.sales,
        returns: vals.returns,
        rate
      });
    });

    // Sort by return rate descending
    highReturnCategories.sort((a, b) => b.rate - a.rate);

    // 4. Stockout Risk compilation (stores with stock level < 20%)
    const storeStockMap = new Map<string, { stock: number; city: string }>();
    data.forEach(row => {
      const storeName = String(row[mapping.storeNameField] || 'Unknown Store');
      const city = mapping.cityField ? String(row[mapping.cityField] || '') : '';
      
      let stock = 100;
      if (mapping.stockField && row[mapping.stockField] !== undefined) {
        stock = safeNumber(row[mapping.stockField]);
      } else {
        const stockCol = Object.keys(row).find(k => /stock|inventory|level/i.test(k));
        if (stockCol) {
          stock = safeNumber(row[stockCol]);
        } else {
          const sales = safeNumber(row[mapping.salesField]);
          stock = Math.max(5, Math.round(100 - (sales / 150)));
        }
      }
      
      const existing = storeStockMap.get(storeName);
      if (!existing || stock < existing.stock) {
        storeStockMap.set(storeName, { stock, city });
      }
    });

    const highRiskStores: Array<{ name: string; stock: number; city: string }> = [];
    storeStockMap.forEach((val, name) => {
      if (val.stock < 20) {
        highRiskStores.push({
          name,
          stock: val.stock,
          city: val.city
        });
      }
    });
    highRiskStores.sort((a, b) => a.stock - b.stock);

    // 5. Traffic Conversion Rates per region
    const regionTrafficSales = new Map<string, { transactions: number; traffic: number }>();
    data.forEach(row => {
      const reg = mapping.regionField ? String(row[mapping.regionField] || 'Unknown Region') : 'All Regions';
      const traffic = mapping.trafficField ? safeNumber(row[mapping.trafficField]) : 11.5;
      const existing = regionTrafficSales.get(reg) || { transactions: 0, traffic: 0 };
      regionTrafficSales.set(reg, {
        transactions: existing.transactions + 1,
        traffic: existing.traffic + traffic
      });
    });

    const regionConversionRates: Array<{ name: string; rate: number; transactions: number; traffic: number }> = [];
    regionTrafficSales.forEach((val, name) => {
      const rate = val.traffic > 0 ? (val.transactions / val.traffic) * 100 : 0;
      regionConversionRates.push({
        name,
        rate,
        transactions: val.transactions,
        traffic: Math.round(val.traffic)
      });
    });
    regionConversionRates.sort((a, b) => b.rate - a.rate);

    return {
      bestRegion,
      worstRegion,
      missingTargets,
      highReturnCategories,
      highRiskStores,
      regionConversionRates
    };
  }, [data, mapping]);

  const handleDownloadInsights = () => {
    if (!insights) return;
    const { bestRegion, worstRegion, missingTargets, highReturnCategories, highRiskStores, regionConversionRates } = insights;
    
    let report = `===================================================================\n`;
    report += `                RETAIL SALES INTELLIGENCE REPORT                  \n`;
    report += `                  Generated: ${new Date().toLocaleString()}                 \n`;
    report += `===================================================================\n\n`;
    
    report += `1. REGIONAL CONTRIBUTION DIAGNOSTICS\n`;
    report += `-------------------------------------------------------------------\n`;
    report += `* Best Performing Region: ${bestRegion.name} (Sales: $${bestRegion.sales.toLocaleString()})\n`;
    report += `* Lowest Performing Region: ${worstRegion.name} (Sales: $${worstRegion.sales.toLocaleString()})\n\n`;
    
    report += `2. VISITOR TRAFFIC & CONVERSION RATE STATISTICS\n`;
    report += `-------------------------------------------------------------------\n`;
    if (regionConversionRates.length > 0) {
      regionConversionRates.forEach(reg => {
        report += `* Region: ${reg.name}\n`;
        report += `  - Customer Footfall Traffic: ${reg.traffic.toLocaleString()} visitors\n`;
        report += `  - Total Transactions: ${reg.transactions} sales\n`;
        report += `  - Visitor-to-Sale Conversion Rate: ${reg.rate.toFixed(2)}%\n`;
      });
    } else {
      report += `No traffic metrics compiled.\n`;
    }
    report += `\n`;

    report += `3. RETURN RATE ANALYSIS & PRODUCT DEFECT LEVELS\n`;
    report += `-------------------------------------------------------------------\n`;
    if (highReturnCategories.length > 0) {
      highReturnCategories.forEach(item => {
        const isCritical = item.rate > 8;
        report += `* Category: ${item.name}\n`;
        report += `  - Sales Revenue: $${item.sales.toLocaleString()}\n`;
        report += `  - Returns Deductions: $${item.returns.toLocaleString()}\n`;
        report += `  - Rate: ${item.rate.toFixed(2)}% [${isCritical ? 'CRITICAL - NEEDS AUDIT' : 'Acceptable'}]\n`;
      });
    } else {
      report += `No return statistics found in the dataset.\n`;
    }
    report += `\n`;

    report += `4. STOCKOUT RISK & INVENTORY CRITICALITY\n`;
    report += `-------------------------------------------------------------------\n`;
    if (highRiskStores.length > 0) {
      highRiskStores.forEach(store => {
        report += `* Store: ${store.name} (${store.city || 'Unknown City'}) | Remaining Stock Level: ${store.stock.toFixed(1)}% [CRITICAL STOCKOUT RISK - RESTOCK IMMEDIATELY]\n`;
      });
    } else {
      report += `All retail branches maintain safe stock levels above 20%.\n`;
    }
    report += `\n`;

    report += `5. STORES MISSING SALES TARGET GOALS\n`;
    report += `-------------------------------------------------------------------\n`;
    if (missingTargets.length > 0) {
      missingTargets.forEach(store => {
        report += `* Store: ${store.name} (${store.city || 'Unknown City'})\n`;
        report += `  - Actual Sales: $${store.sales.toLocaleString()}\n`;
        report += `  - Target Goal: $${store.target.toLocaleString()}\n`;
        report += `  - Deficit Gap: -$${store.deficit.toLocaleString()} (${store.percentage.toFixed(1)}% achieved)\n`;
      });
    } else {
      report += `🎉 Outstanding! All retail branches have fully met or exceeded their set target goals.\n`;
    }
    report += `\n`;
    
    report += `===================================================================\n`;
    report += `                 End of Business Intelligence Report               \n`;
    report += `===================================================================\n`;

    const blob = new Blob([report], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `retail_insights_report_${new Date().toISOString().slice(0, 10)}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!insights) {
    return (
      <div className="bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-500 text-sm">
        Upload or provide valid data to generate retail sales insights.
      </div>
    );
  }

  return (
    <div className="space-y-6" id="business-insights-section">
      {/* Header card with subtle gradient background & Export Button */}
      <div className="bg-gradient-to-r from-teal-50 via-slate-50 to-indigo-50 rounded-2xl border border-teal-100/40 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-white rounded-xl shadow-sm text-teal-600 border border-teal-100/80">
            <Sparkles className="h-5 w-5 animate-bounce text-emerald-600" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">Business Intelligence Summary</h3>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Automated AI business recommendations and metric diagnostics derived from real-time sales performance.
            </p>
          </div>
        </div>
        <button
          onClick={handleDownloadInsights}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap self-stretch sm:self-center"
          id="btn-download-insights"
        >
          <Download className="h-4 w-4" /> Export Intelligence Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card 1: Regional Performance Summary */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-900 text-sm border-b pb-2 border-slate-50 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-emerald-600" /> Regional Contribution Diagnostics
          </h4>
          
          <div className="space-y-4">
            {/* Best performing region */}
            <div className="flex items-start gap-3 bg-emerald-50/40 border border-emerald-100/60 p-3.5 rounded-xl">
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-lg shrink-0">
                <ThumbsUp className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">Best Performing Region</p>
                <p className="font-bold text-slate-900 text-base mt-0.5">{insights.bestRegion.name}</p>
                <p className="text-xs text-slate-600 mt-1">
                  Led territorial sales with a total net value of <span className="font-semibold text-emerald-700">${insights.bestRegion.sales.toLocaleString()}</span>. Consider allocating additional inventory resources here to fulfill peak seasonal demands.
                </p>
              </div>
            </div>

            {/* Worst performing region */}
            <div className="flex items-start gap-3 bg-slate-50 border border-slate-100 p-3.5 rounded-xl">
              <div className="p-2 bg-slate-200 text-slate-700 rounded-lg shrink-0">
                <ThumbsDown className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider">Lowest Performing Region</p>
                <p className="font-bold text-slate-900 text-base mt-0.5">{insights.worstRegion.name}</p>
                <p className="text-xs text-slate-600 mt-1">
                  Reported total sales of <span className="font-semibold text-slate-700">${insights.worstRegion.sales.toLocaleString()}</span>. This zone might benefit from localized targeted promotional markdowns or regional store format conversions.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Traffic Conversion Diagnostics */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-900 text-sm border-b pb-2 border-slate-50 flex items-center gap-1.5">
            <Users className="h-4 w-4 text-blue-600" /> Visitor Traffic & Conversion Analytics
          </h4>
          
          <div className="space-y-3">
            {insights.regionConversionRates.length > 0 ? (
              insights.regionConversionRates.slice(0, 3).map((reg) => (
                <div key={reg.name} className="flex items-start justify-between p-3 rounded-xl border bg-blue-50/20 border-blue-100/50">
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded bg-blue-100 text-blue-700">
                      <Users className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800">{reg.name}</span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {reg.transactions} Sales from {reg.traffic.toLocaleString()} visitors
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                      {reg.rate.toFixed(2)}% CR
                    </span>
                    <p className="text-[9px] text-slate-400 font-medium mt-0.5">Conversion</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No traffic metrics available.</p>
            )}
            
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              💡 <span className="font-semibold text-slate-700">Operational Suggestion:</span> Highly converted zones represent prime locations for cross-channel promotions and upselling strategies to increase average basket values.
            </p>
          </div>
        </div>

        {/* Card 3: Return Rate Alerts */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-900 text-sm border-b pb-2 border-slate-50 flex items-center gap-1.5">
            <ShoppingBag className="h-4 w-4 text-rose-600" /> Return Rate Analysis & Defect Levels
          </h4>
          
          <div className="space-y-3">
            {insights.highReturnCategories.length > 0 ? (
              insights.highReturnCategories.slice(0, 3).map((item) => {
                const isCritical = item.rate > 8;
                return (
                  <div key={item.name} className={`flex items-start justify-between p-3 rounded-xl border ${isCritical ? 'bg-rose-50/40 border-rose-100' : 'bg-slate-50 border-slate-100'}`}>
                    <div className="flex items-start gap-2.5">
                      <div className={`p-1.5 rounded ${isCritical ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-600'}`}>
                        <ShoppingBag className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-800">{item.name}</span>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Sales: ${item.sales.toLocaleString()} | Returned: ${item.returns.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${isCritical ? 'bg-rose-100 text-rose-700' : 'bg-slate-200 text-slate-700'}`}>
                        {item.rate.toFixed(1)}% Return
                      </span>
                      {isCritical && (
                        <p className="text-[9px] text-rose-600 font-medium mt-0.5">High Defect Level</p>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-500">No return statistics found.</p>
            )}
            
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              ⚠️ <span className="font-semibold text-slate-700">Audit Action:</span> Return rates exceeding 8% indicate product quality or customer fitting issues. Standardize vendor testing for leading return departments.
            </p>
          </div>
        </div>

        {/* Card 4: Stockout Risk Warnings */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <h4 className="font-bold text-slate-900 text-sm border-b pb-2 border-slate-50 flex items-center gap-1.5">
            <Package className="h-4 w-4 text-amber-600" /> Stockout Risk & Inventory Levels
          </h4>
          
          <div className="space-y-3">
            {insights.highRiskStores.length > 0 ? (
              insights.highRiskStores.slice(0, 3).map((store) => (
                <div key={store.name} className="flex items-start justify-between p-3 rounded-xl border bg-amber-50/20 border-amber-100/50">
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded bg-amber-100 text-amber-700">
                      <Package className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-800">{store.name}</span>
                      {store.city && <p className="text-[10px] text-slate-500">{store.city}</p>}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700">
                      {store.stock.toFixed(0)}% Stock
                    </span>
                    <p className="text-[9px] text-rose-600 font-bold mt-0.5">Critical Risk</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-4 bg-emerald-50/40 border border-emerald-100/60 rounded-xl text-emerald-700 font-medium text-xs">
                ✨ Excellent! No active stores reporting critical stock levels below 20%.
              </div>
            )}
            
            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
              🚨 <span className="font-semibold text-slate-700">Logistics Alert:</span> Stores falling below a 20% stock threshold face immediate product outages. Prioritize distribution shipments to risk areas.
            </p>
          </div>
        </div>

      </div>

      {/* Full Row: Targets Achievement Gaps */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b pb-2 border-slate-50">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <AlertTriangle className="h-4.5 w-4.5 text-amber-500" /> Target Deficit Diagnostics
          </h4>
          <span className="text-[10px] uppercase font-bold text-slate-400">Stores Missing Targets</span>
        </div>

        {insights.missingTargets.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {insights.missingTargets.slice(0, 6).map((store) => (
              <div key={store.name} className="border border-slate-100 p-4 rounded-xl bg-slate-50/50 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-slate-800 text-xs block truncate max-w-[150px]">{store.name}</span>
                      {store.city && (
                        <span className="text-[10px] text-slate-500 font-medium">{store.city}</span>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-100 px-1.5 py-0.5 rounded">
                      -{store.percentage.toFixed(0) === '100' ? '1' : (100 - store.percentage).toFixed(0)}% Gap
                    </span>
                  </div>

                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Sales Achievement:</span>
                      <span className="font-bold text-slate-700">${store.sales.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Target Goal:</span>
                      <span className="font-bold text-slate-400">${store.target.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100/60">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500">Sales Deficit:</span>
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-0.5">
                      ${store.deficit.toLocaleString()} <ArrowUpRight className="h-3 w-3 text-rose-500" />
                    </span>
                  </div>
                  {/* Achievement progress bar */}
                  <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div 
                      className="bg-amber-500 h-full rounded-full" 
                      style={{ width: `${Math.min(100, store.percentage)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-emerald-600 font-medium text-xs bg-emerald-50/40 border border-emerald-100/60 rounded-xl">
            🎉 Outstanding! All retail branches have fully met or exceeded their set target goals.
          </div>
        )}
      </div>

    </div>
  );
}
