import React, { useState } from 'react';
import { Search, Download, ArrowUpDown, ChevronLeft, ChevronRight, Filter, RefreshCw, AlertCircle } from 'lucide-react';
import { MergedRecord, FilterState, FieldMapping } from '../types';
import { safeNumber } from '../utils/dataEngine';

interface DataTableProps {
  allMergedData: MergedRecord[];
  filteredData: MergedRecord[];
  filters: FilterState;
  onFiltersChange: (newFilters: FilterState) => void;
  mapping: FieldMapping;
}

export default function DataTable({
  allMergedData,
  filteredData,
  filters,
  onFiltersChange,
  mapping
}: DataTableProps) {
  // Sort state
  const [sortField, setSortField] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  // Extract unique options for dropdown filters from the master merged dataset
  const uniqueOptions = React.useMemo(() => {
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

  // Handle individual filter edits
  const updateFilter = (field: keyof FilterState, value: string) => {
    onFiltersChange({
      ...filters,
      [field]: value
    });
    setCurrentPage(1); // Reset page on filter
  };

  const clearAllFilters = () => {
    onFiltersChange({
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
    setCurrentPage(1);
  };

  // Perform sorting on filteredData
  const sortedAndFilteredData = React.useMemo(() => {
    if (!sortField) return filteredData;

    return [...filteredData].sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      // Handle numbers
      if (sortField === mapping.salesField || sortField === mapping.profitField || sortField === mapping.quantityField) {
        const numA = safeNumber(valA);
        const numB = safeNumber(valB);
        return sortDirection === 'asc' ? numA - numB : numB - numA;
      }

      // Handle dates
      if (sortField === mapping.dateField) {
        const dateA = valA ? new Date(valA).getTime() : 0;
        const dateB = valB ? new Date(valB).getTime() : 0;
        return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
      }

      // Handle strings
      const strA = String(valA || '').toLowerCase();
      const strB = String(valB || '').toLowerCase();
      if (strA < strB) return sortDirection === 'asc' ? -1 : 1;
      if (strA > strB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortField, sortDirection, mapping]);

  // Paginated chunk
  const paginatedData = React.useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedAndFilteredData.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedAndFilteredData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(sortedAndFilteredData.length / itemsPerPage) || 1;

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleExport = () => {
    if (sortedAndFilteredData.length === 0) return;
    
    // Extract headers (excluding system prefixes starting with '_')
    const headers = Object.keys(sortedAndFilteredData[0]).filter(k => !k.startsWith('_'));
    
    const csvRows = [
      headers.join(','),
      ...sortedAndFilteredData.map(row => 
        headers.map(fieldName => {
          const val = row[fieldName];
          let cell = val === null || val === undefined ? '' : String(val);
          // Clean quotes/commas for clean csv formatting
          if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
            cell = `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        }).join(',')
      )
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "retail_sales_intelligence_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden flex flex-col space-y-4 p-5" id="data-table-section">
      {/* Search and Filters top bar */}
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Filter className="h-4.5 w-4.5 text-emerald-600" /> Master Dataset Explorer
            </h3>
            <p className="text-xs text-slate-500">Query, sort, inspect, and export clean CSVs of combined invoice transactions</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            {/* Records Counter */}
            <div className="text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl">
              Showing <span className="text-slate-900 font-extrabold">{sortedAndFilteredData.length.toLocaleString()}</span> of <span className="text-slate-900 font-extrabold">{allMergedData.length.toLocaleString()}</span> invoices
            </div>

            {/* Clear Filters Button */}
            {(filters.searchQuery || filters.category || filters.storeName || filters.region || filters.storeType || filters.city || filters.week || filters.startDate || filters.endDate) && (
              <button
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all cursor-pointer shadow-2xs"
                id="btn-clear-filters"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Reset Filters
              </button>
            )}

            {/* Export CSV Button */}
            <button
              onClick={handleExport}
              disabled={sortedAndFilteredData.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 rounded-xl shadow-sm cursor-pointer transition-all disabled:cursor-not-allowed"
              id="btn-export-csv"
            >
              <Download className="h-3.5 w-3.5" /> Export Clean CSV
            </button>
          </div>
        </div>

        {/* Global Search Bar (Specific to table) */}
        <div className="relative w-full max-w-2xl">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search combined invoice records (e.g. store names, cities, product IDs, values)..."
            value={filters.searchQuery}
            onChange={(e) => updateFilter('searchQuery', e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 placeholder-slate-400 font-medium"
            id="filter-search-input"
          />
        </div>
      </div>

      {/* Main spreadsheet representation table */}
      <div className="overflow-x-auto border border-slate-100 rounded-xl">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[10px]">
              {mapping.dateField && (
                <th onClick={() => handleSort(mapping.dateField)} className="py-3 px-4 cursor-pointer hover:bg-slate-100 select-none transition-colors">
                  <div className="flex items-center gap-1.5">
                    Date <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </div>
                </th>
              )}
              <th onClick={() => handleSort(mapping.storeNameField)} className="py-3 px-4 cursor-pointer hover:bg-slate-100 select-none transition-colors">
                <div className="flex items-center gap-1.5">
                  Store <ArrowUpDown className="h-3 w-3 text-slate-400" />
                </div>
              </th>
              {mapping.regionField && (
                <th className="py-3 px-4">Region</th>
              )}
              {mapping.categoryField && (
                <th onClick={() => handleSort(mapping.categoryField)} className="py-3 px-4 cursor-pointer hover:bg-slate-100 select-none transition-colors">
                  <div className="flex items-center gap-1.5">
                    Category <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </div>
                </th>
              )}
              <th onClick={() => handleSort(mapping.salesField)} className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none transition-colors">
                <div className="flex items-center gap-1.5 justify-end">
                  Sales <ArrowUpDown className="h-3 w-3 text-slate-400" />
                </div>
              </th>
              {mapping.profitField && (
                <th onClick={() => handleSort(mapping.profitField)} className="py-3 px-4 text-right cursor-pointer hover:bg-slate-100 select-none transition-colors">
                  <div className="flex items-center gap-1.5 justify-end">
                    Profit <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </div>
                </th>
              )}
              {mapping.quantityField && (
                <th className="py-3 px-4 text-right">Quantity</th>
              )}
              <th className="py-3 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-slate-700">
            {paginatedData.length > 0 ? (
              paginatedData.map((row, idx) => {
                const dateVal = mapping.dateField ? row[mapping.dateField] : null;
                const storeVal = row[mapping.storeNameField];
                const regionVal = mapping.regionField ? row[mapping.regionField] : null;
                const catVal = mapping.categoryField ? row[mapping.categoryField] : null;
                const salesVal = safeNumber(row[mapping.salesField]);
                const profitVal = mapping.profitField ? safeNumber(row[mapping.profitField]) : 0;
                const qtyVal = mapping.quantityField ? safeNumber(row[mapping.quantityField]) : 1;
                const isMatched = row._matched !== false;

                let formattedDate = '';
                if (dateVal) {
                  if (dateVal instanceof Date) {
                    formattedDate = dateVal.toLocaleDateString();
                  } else {
                    const parsed = new Date(dateVal);
                    formattedDate = !isNaN(parsed.getTime()) ? parsed.toLocaleDateString() : String(dateVal);
                  }
                }

                return (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    {mapping.dateField && (
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {formattedDate || 'N/A'}
                      </td>
                    )}
                    <td className="py-3.5 px-4 font-semibold text-slate-900 truncate max-w-[180px]">
                      {storeVal || 'Unknown'}
                    </td>
                    {mapping.regionField && (
                      <td className="py-3.5 px-4 text-slate-600 truncate max-w-[110px]">
                        {regionVal || 'N/A'}
                      </td>
                    )}
                    {mapping.categoryField && (
                      <td className="py-3.5 px-4 truncate max-w-[130px]">
                        <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                          {catVal || 'Uncategorized'}
                        </span>
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 font-mono">
                      ${salesVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    {mapping.profitField && (
                      <td className={`py-3.5 px-4 text-right font-semibold font-mono ${profitVal >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        ${profitVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    )}
                    {mapping.quantityField && (
                      <td className="py-3.5 px-4 text-right font-mono text-slate-600">
                        {qtyVal}
                      </td>
                    )}
                    <td className="py-3.5 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                        isMatched
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}>
                        {isMatched ? 'Synced' : 'Unlinked'}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={10} className="py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <AlertCircle className="h-6 w-6 text-slate-300 animate-pulse" />
                    <p className="text-sm font-medium">No records match the current filter matrix.</p>
                    <p className="text-xs text-slate-400">Try broadening your search query or removing column constraints.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer / Pagination Row */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-50 pt-4 text-xs text-slate-500">
        <div>
          Showing <span className="font-semibold text-slate-900">{sortedAndFilteredData.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1}</span> to{' '}
          <span className="font-semibold text-slate-900">
            {Math.min(currentPage * itemsPerPage, sortedAndFilteredData.length)}
          </span>{' '}
          of <span className="font-semibold text-slate-900">{sortedAndFilteredData.length.toLocaleString()}</span> records{' '}
          {sortedAndFilteredData.length !== allMergedData.length && (
            <span>(filtered from {allMergedData.length.toLocaleString()} total)</span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Items per page selector */}
          <div className="flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none"
            >
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </div>

          {/* Page controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-medium">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
