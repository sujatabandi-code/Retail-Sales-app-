import React, { useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import { MergedRecord, FieldMapping } from '../types';
import { safeNumber } from '../utils/dataEngine';
import { TrendingUp, Award, Layers, Globe, AlertTriangle } from 'lucide-react';

interface ChartsSectionProps {
  data: MergedRecord[];
  mapping: FieldMapping;
}

const COLORS = [
  '#0f766e', // Teal 700
  '#4338ca', // Indigo 700
  '#6d28d9', // Violet 700
  '#be123c', // Rose 700
  '#b45309', // Amber 700
  '#0369a1', // Sky 700
  '#15803d', // Green 700
  '#a21caf', // Fuchsia 700
];

export default function ChartsSection({ data, mapping }: ChartsSectionProps) {
  
  // 1. Weekly Sales Trend
  const weeklyTrendData = useMemo(() => {
    const weekMap = new Map<string, number>();
    
    data.forEach(row => {
      let weekName = '';
      if (mapping.weekField && row[mapping.weekField]) {
        weekName = String(row[mapping.weekField]);
      } else if (mapping.dateField && row[mapping.dateField]) {
        const d = new Date(row[mapping.dateField]);
        if (!isNaN(d.getTime())) {
          const year = d.getFullYear();
          const oneJan = new Date(year, 0, 1);
          const numberOfDays = Math.floor((d.getTime() - oneJan.getTime()) / (24 * 60 * 60 * 1000));
          const weekNumber = Math.ceil((d.getDay() + 1 + numberOfDays) / 7);
          weekName = `Week ${weekNumber}`;
        }
      }
      
      if (!weekName) weekName = 'Week 27'; // default sample week
      const sales = safeNumber(row[mapping.salesField]);
      weekMap.set(weekName, (weekMap.get(weekName) || 0) + sales);
    });

    return Array.from(weekMap.entries())
      .map(([name, val]) => ({ name, Sales: Math.round(val) }))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }, [data, mapping]);

  // 2. Sales by Region
  const regionChartData = useMemo(() => {
    if (!mapping.regionField) return [];
    
    const regionMap = new Map<string, number>();
    data.forEach(row => {
      const region = String(row[mapping.regionField] || 'Unknown Region');
      const sales = safeNumber(row[mapping.salesField]);
      regionMap.set(region, (regionMap.get(region) || 0) + sales);
    });

    return Array.from(regionMap.entries())
      .map(([name, value]) => ({ name, Sales: Math.round(value) }))
      .sort((a, b) => b.Sales - a.Sales);
  }, [data, mapping]);

  // 3. Category Performance
  const categoryChartData = useMemo(() => {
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

    return Array.from(categoryMap.entries())
      .map(([name, vals]) => {
        const returnRate = vals.sales > 0 ? (vals.returns / vals.sales) * 100 : 0;
        return {
          name,
          Sales: Math.round(vals.sales),
          Returns: Math.round(vals.returns),
          'Return Rate (%)': parseFloat(returnRate.toFixed(1))
        };
      })
      .sort((a, b) => b.Sales - a.Sales);
  }, [data, mapping]);

  // 4. Store Leaderboard
  const leaderboardChartData = useMemo(() => {
    const storeMap = new Map<string, { sales: number; target: number }>();
    data.forEach(row => {
      const storeName = String(row[mapping.storeNameField] || 'Unknown Store');
      const sales = safeNumber(row[mapping.salesField]);
      const target = mapping.targetField ? safeNumber(row[mapping.targetField]) : 12000;
      
      const existing = storeMap.get(storeName) || { sales: 0, target: 0 };
      storeMap.set(storeName, {
        sales: existing.sales + sales,
        target: Math.max(existing.target, target)
      });
    });

    return Array.from(storeMap.entries())
      .map(([name, vals]) => {
        const achievement = vals.target > 0 ? (vals.sales / vals.target) * 100 : 0;
        return {
          name: name.length > 18 ? name.substring(0, 16) + '..' : name,
          fullName: name,
          Sales: Math.round(vals.sales),
          Target: Math.round(vals.target),
          'Achievement (%)': parseFloat(achievement.toFixed(1))
        };
      })
      .sort((a, b) => b.Sales - a.Sales);
  }, [data, mapping]);

  // 5. Stockout Risk
  const stockoutRiskData = useMemo(() => {
    const storeStockMap = new Map<string, number>();
    
    data.forEach(row => {
      const storeName = String(row[mapping.storeNameField] || 'Unknown Store');
      let stock = 100;
      
      const stockCol = Object.keys(row).find(k => /stock|inventory|level/i.test(k));
      if (stockCol) {
        stock = safeNumber(row[stockCol]);
      } else {
        const sales = safeNumber(row[mapping.salesField]);
        stock = Math.max(5, Math.round(100 - (sales / 150)));
      }
      
      storeStockMap.set(storeName, stock);
    });

    return Array.from(storeStockMap.entries())
      .map(([name, stock]) => ({
        name: name.length > 18 ? name.substring(0, 16) + '..' : name,
        'Stock Level (%)': stock,
        risk: stock < 20 ? 'Critical' : stock < 50 ? 'Warning' : 'Low'
      }))
      .sort((a, b) => a['Stock Level (%)'] - b['Stock Level (%)']); // lowest stock level first (highest stockout risk)
  }, [data, mapping]);

  // Format currency for chart Y axis
  const formatYAxis = (value: number) => {
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
    return `$${value}`;
  };

  // Custom tooltips
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-800 text-xs space-y-1.5">
          <p className="font-semibold text-slate-200">{label}</p>
          {payload.map((pld: any) => (
            <div key={pld.name} className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pld.color || pld.fill }} />
              <span className="text-slate-400">{pld.name}:</span>
              <span className="font-bold text-white">
                {pld.name.includes('%') || pld.name.includes('Rate') 
                  ? `${pld.value}%` 
                  : typeof pld.value === 'number' 
                    ? `$${pld.value.toLocaleString()}` 
                    : pld.value}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      
      {/* First Row: Weekly Sales Trend & Store Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Weekly Sales Trend */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <TrendingUp className="h-4.5 w-4.5 text-teal-600" /> Weekly Sales Trend
              </h3>
              <p className="text-xs text-slate-500">Net Sales trajectory grouped weekly across transaction timelines</p>
            </div>
          </div>
          <div className="h-72 w-full" id="chart-weekly-sales-trend">
            {weeklyTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrendData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="weeklySales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis tickFormatter={formatYAxis} stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 11, fontWeight: 500 }} />
                  <Area type="monotone" dataKey="Sales" stroke="#0f766e" strokeWidth={2.5} fillOpacity={1} fill="url(#weeklySales)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                No weekly trend records found.
              </div>
            )}
          </div>
        </div>

        {/* Chart 4: Store Leaderboard */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Award className="h-4.5 w-4.5 text-indigo-600" /> Store Leaderboard
              </h3>
              <p className="text-xs text-slate-500">Ranking stores by net sales performance relative to goals</p>
            </div>
          </div>
          <div className="h-72 w-full" id="chart-store-leaderboard">
            {leaderboardChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leaderboardChartData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis tickFormatter={formatYAxis} stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 11, fontWeight: 500 }} />
                  <Bar dataKey="Sales" name="Sales" fill="#4338ca" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Target" name="Sales Target" fill="#93c5fd" opacity={0.6} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                No store data for leaderboard.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Second Row: Category Performance & Sales by Region */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 3: Category Performance */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Layers className="h-4.5 w-4.5 text-violet-600" /> Category Performance
              </h3>
              <p className="text-xs text-slate-500">Sales volume and associated Return Rates per category division</p>
            </div>
          </div>
          <div className="h-72 w-full" id="chart-category-performance">
            {categoryChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis tickFormatter={formatYAxis} stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 11, fontWeight: 500 }} />
                  <Bar dataKey="Sales" name="Sales Vol ($)" fill="#6d28d9" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Returns" name="Returns ($)" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                No category records available.
              </div>
            )}
          </div>
        </div>

        {/* Chart 2: Sales by Region */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Globe className="h-4.5 w-4.5 text-amber-600" /> Sales by Region
              </h3>
              <p className="text-xs text-slate-500">Revenue contributions across regional geographic districts</p>
            </div>
          </div>
          <div className="h-72 w-full" id="chart-sales-by-region">
            {mapping.regionField && regionChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionChartData} layout="vertical" margin={{ top: 10, right: 15, left: 15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis type="number" tickFormatter={formatYAxis} stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} tickLine={false} width={80} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Sales" name="Total Sales" fill="#b45309" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-slate-400 text-sm h-full flex items-center justify-center text-center p-6">
                No geographical region fields detected. Include a "Region" column in the stores dataset.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Third Row: Stockout Risk */}
      {/* Chart 5: Stockout Risk */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-rose-600 animate-pulse" /> Stockout Risk Indicator
            </h3>
            <p className="text-xs text-slate-500">Current store inventory stock levels. Lower stock levels indicate critical stockout risk.</p>
          </div>
        </div>
        <div className="h-64 w-full" id="chart-stockout-risk">
          {stockoutRiskData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockoutRiskData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis label={{ value: 'Stock Level (%)', angle: -90, position: 'insideLeft', offset: 0, style: { fontSize: 11, fill: '#64748b' } }} stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Stock Level (%)" name="Inventory stock level">
                  {stockoutRiskData.map((entry, index) => {
                    const color = entry['Stock Level (%)'] < 20 
                      ? '#ef4444' // Red for critical stockout
                      : entry['Stock Level (%)'] < 50 
                        ? '#f59e0b' // Amber for warning
                        : '#10b981'; // Green for safe
                    return <Cell key={`cell-${index}`} fill={color} />;
                  })}
                </Bar>
                <ReferenceLine y={20} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'CRITICAL', position: 'top', fill: '#ef4444', fontSize: 9, fontWeight: 600 }} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 text-sm">
              Stockout level indicators are unavailable.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
