import React, { useMemo } from 'react';
import { FilterState, FieldMapping, MergedRecord } from '../types';
import { Filter, RefreshCw, Calendar, MapPin, Building2, Tag, Layers, Map, X, Clock } from 'lucide-react';
import { motion } from 'motion/react';

interface GlobalFiltersProps {
  allMergedData: MergedRecord[];
  filters: FilterState;
  onFiltersChange: (newFilters: FilterState) => void;
  mapping: FieldMapping;
}

export default function GlobalFilters({
  allMergedData,
  filters,
  onFiltersChange,
  mapping
}: GlobalFiltersProps) {
  // Extract unique options for dropdown filters from the master merged dataset
  const uniqueOptions = useMemo(() => {
    const categories = new Set<string>();
    const regions = new Set<string>();
    const storeTypes = new Set<string>();
    const stores = new Set<string>();
    const cities = new Set<string>();
    const weeks = new Set<string>();

    allMergedData.forEach(row => {
      const cat = row[mapping.categoryField];
      const reg = row[mapping.regionField];
      const type = row[mapping.storeTypeField];
      const store = row[mapping.storeNameField];
      const city = mapping.cityField ? row[mapping.cityField] : undefined;
      const week = mapping.weekField ? row[mapping.weekField] : undefined;

      if (cat) categories.add(String(cat));
      if (reg) regions.add(String(reg));
      if (type) storeTypes.add(String(type));
      if (store) stores.add(String(store));
      if (city) cities.add(String(city));
      if (week) weeks.add(String(week));
    });

    return {
      categories: Array.from(categories).sort(),
      regions: Array.from(regions).sort(),
      storeTypes: Array.from(storeTypes).sort(),
      stores: Array.from(stores).sort(),
      cities: Array.from(cities).sort(),
      weeks: Array.from(weeks).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    };
  }, [allMergedData, mapping]);

  // Check if any filters are currently active (excluding searchQuery)
  const hasActiveFilters = useMemo(() => {
    return (
      !!filters.category ||
      !!filters.storeName ||
      !!filters.region ||
      !!filters.storeType ||
      !!filters.city ||
      !!filters.week ||
      !!filters.startDate ||
      !!filters.endDate
    );
  }, [filters]);

  const updateFilter = (field: keyof FilterState, value: string) => {
    onFiltersChange({
      ...filters,
      [field]: value
    });
  };

  const clearDropdownFilters = () => {
    onFiltersChange({
      ...filters,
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

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-5" id="global-filters-container">
      {/* Header section of the Global Filters panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-50 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
            <Filter className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm leading-tight">Global Analytics Filters</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Refine all KPI cards, performance charts, and automated business insights instantly.
            </p>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearDropdownFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all cursor-pointer self-start sm:self-auto"
            id="btn-clear-global-filters"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Clear All Filters
          </button>
        )}
      </div>

      {/* Grid of filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Week Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Clock className="h-3 w-3 text-slate-400" /> Sales Week
          </label>
          <select
            value={filters.week}
            onChange={(e) => updateFilter('week', e.target.value)}
            disabled={!mapping.weekField || uniqueOptions.weeks.length === 0}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            id="global-filter-week"
          >
            <option value="">All Weeks ({uniqueOptions.weeks.length || 'N/A'})</option>
            {uniqueOptions.weeks.map(wk => (
              <option key={wk} value={wk}>{wk}</option>
            ))}
          </select>
        </div>

        {/* Region Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Map className="h-3 w-3 text-slate-400" /> Geographic Region
          </label>
          <select
            value={filters.region}
            onChange={(e) => updateFilter('region', e.target.value)}
            disabled={!mapping.regionField || uniqueOptions.regions.length === 0}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            id="global-filter-region"
          >
            <option value="">All Regions ({uniqueOptions.regions.length || 'N/A'})</option>
            {uniqueOptions.regions.map(reg => (
              <option key={reg} value={reg}>{reg}</option>
            ))}
          </select>
        </div>

        {/* Store Name Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Building2 className="h-3 w-3 text-slate-400" /> Store Name
          </label>
          <select
            value={filters.storeName}
            onChange={(e) => updateFilter('storeName', e.target.value)}
            disabled={uniqueOptions.stores.length === 0}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium transition-all cursor-pointer disabled:opacity-50"
            id="global-filter-store"
          >
            <option value="">All Stores ({uniqueOptions.stores.length || 'N/A'})</option>
            {uniqueOptions.stores.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {/* City Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <MapPin className="h-3 w-3 text-slate-400" /> Store City
          </label>
          <select
            value={filters.city}
            onChange={(e) => updateFilter('city', e.target.value)}
            disabled={!mapping.cityField || uniqueOptions.cities.length === 0}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            id="global-filter-city"
          >
            <option value="">All Cities ({uniqueOptions.cities.length || 'N/A'})</option>
            {uniqueOptions.cities.map(ct => (
              <option key={ct} value={ct}>{ct}</option>
            ))}
          </select>
        </div>

        {/* Store Format Type Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Layers className="h-3 w-3 text-slate-400" /> Store Format / Type
          </label>
          <select
            value={filters.storeType}
            onChange={(e) => updateFilter('storeType', e.target.value)}
            disabled={!mapping.storeTypeField || uniqueOptions.storeTypes.length === 0}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            id="global-filter-storetype"
          >
            <option value="">All Formats ({uniqueOptions.storeTypes.length || 'N/A'})</option>
            {uniqueOptions.storeTypes.map(st => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        {/* Product Category Filter */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Tag className="h-3 w-3 text-slate-400" /> Product Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            disabled={uniqueOptions.categories.length === 0}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium transition-all cursor-pointer disabled:opacity-50"
            id="global-filter-category"
          >
            <option value="">All Categories ({uniqueOptions.categories.length || 'N/A'})</option>
            {uniqueOptions.categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Date window range selector if date column is mapped */}
      {mapping.dateField && (
        <div className="bg-slate-50/50 rounded-xl border border-slate-100 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-700 shrink-0">
            <Calendar className="h-4 w-4 text-emerald-600" />
            <span>Operational Date Window:</span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => updateFilter('startDate', e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium cursor-pointer shadow-2xs w-full sm:w-auto"
              id="global-filter-date-start"
            />
            <span className="text-slate-400 font-medium shrink-0">to</span>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => updateFilter('endDate', e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-500 text-slate-700 font-medium cursor-pointer shadow-2xs w-full sm:w-auto"
              id="global-filter-date-end"
            />
          </div>
          {(filters.startDate || filters.endDate) && (
            <div className="flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-100 px-2.5 py-1 rounded-lg text-[10px] font-bold ml-auto shrink-0 animate-fade-in">
              <span>Active Date Constraint</span>
              <button
                onClick={() => {
                  onFiltersChange({
                    ...filters,
                    startDate: '',
                    endDate: ''
                  });
                }}
                className="hover:bg-emerald-100 rounded p-0.5 text-emerald-700"
                title="Clear date window"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
