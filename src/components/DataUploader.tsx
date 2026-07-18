import React, { useRef, useState } from 'react';
import { UploadCloud, FileSpreadsheet, CheckCircle2, AlertTriangle, XCircle, Database, HelpCircle, ArrowRight, Play } from 'lucide-react';
import { FileValidationReport, JoinConfig } from '../types';
import { parseFile, validateDataset, findAutoJoinKeys, SAMPLE_SALES, SAMPLE_STORES } from '../utils/dataEngine';
import { motion } from 'motion/react';

interface DataUploaderProps {
  onDataMerged: (mergedData: any[], salesData: any[], storeData: any[], config: JoinConfig, salesReport: FileValidationReport, storeReport: FileValidationReport) => void;
  initialSalesData?: any[];
  initialStoreData?: any[];
}

export default function DataUploader({ onDataMerged, initialSalesData, initialStoreData }: DataUploaderProps) {
  const [salesFile, setSalesFile] = useState<File | null>(null);
  const [storeFile, setStoreFile] = useState<File | null>(null);
  
  const [salesRawData, setSalesRawData] = useState<any[] | null>(initialSalesData || null);
  const [storeRawData, setStoreRawData] = useState<any[] | null>(initialStoreData || null);
  
  const [salesReport, setSalesReport] = useState<FileValidationReport | null>(null);
  const [storeReport, setStoreReport] = useState<FileValidationReport | null>(null);
  
  const [parsingSales, setParsingSales] = useState(false);
  const [parsingStores, setParsingStores] = useState(false);
  
  const [joinConfig, setJoinConfig] = useState<JoinConfig | null>(null);
  const [mergeError, setMergeError] = useState<string | null>(null);

  const salesInputRef = useRef<HTMLInputElement>(null);
  const storeInputRef = useRef<HTMLInputElement>(null);

  // Drag & drop dragover states
  const [dragOverSales, setDragOverSales] = useState(false);
  const [dragOverStores, setDragOverStores] = useState(false);

  const handleSalesUpload = async (file: File) => {
    setParsingSales(true);
    setMergeError(null);
    try {
      const data = await parseFile(file);
      const report = validateDataset(data, file.name, file.size, 'sales');
      setSalesFile(file);
      setSalesRawData(data);
      setSalesReport(report);
      
      // Attempt auto-join discovery if stores are already loaded
      if (storeRawData && storeReport) {
        const salesCols = report.columns.map(c => c.name);
        const storeCols = storeReport.columns.map(c => c.name);
        const keys = findAutoJoinKeys(salesCols, storeCols);
        if (keys) setJoinConfig(keys);
      }
    } catch (err: any) {
      setSalesReport({
        fileName: file.name,
        fileSize: file.size,
        recordCount: 0,
        columns: [],
        errors: [err.message || 'Failed to parse file.'],
        warnings: [],
        isValid: false
      });
    } finally {
      setParsingSales(false);
    }
  };

  const handleStoreUpload = async (file: File) => {
    setParsingStores(true);
    setMergeError(null);
    try {
      const data = await parseFile(file);
      const report = validateDataset(data, file.name, file.size, 'stores');
      setStoreFile(file);
      setStoreRawData(data);
      setStoreReport(report);
      
      // Attempt auto-join discovery if sales are already loaded
      if (salesRawData && salesReport) {
        const salesCols = salesReport.columns.map(c => c.name);
        const storeCols = report.columns.map(c => c.name);
        const keys = findAutoJoinKeys(salesCols, storeCols);
        if (keys) setJoinConfig(keys);
      }
    } catch (err: any) {
      setStoreReport({
        fileName: file.name,
        fileSize: file.size,
        recordCount: 0,
        columns: [],
        errors: [err.message || 'Failed to parse file.'],
        warnings: [],
        isValid: false
      });
    } finally {
      setParsingStores(false);
    }
  };

  const loadSampleData = () => {
    setMergeError(null);
    const sSales = SAMPLE_SALES;
    const sStores = SAMPLE_STORES;

    const sSalesReport = validateDataset(sSales, 'sample_retail_sales_2026.csv', 8250, 'sales');
    const sStoreReport = validateDataset(sStores, 'sample_store_locations.csv', 1850, 'stores');

    setSalesRawData(sSales);
    setStoreRawData(sStores);
    setSalesReport(sSalesReport);
    setStoreReport(sStoreReport);
    setSalesFile(null);
    setStoreFile(null);

    const keys = findAutoJoinKeys(
      sSalesReport.columns.map(c => c.name),
      sStoreReport.columns.map(c => c.name)
    );
    if (keys) {
      setJoinConfig(keys);
    }
  };

  const executeMerge = () => {
    if (!salesRawData || !storeRawData || !salesReport || !storeReport || !joinConfig) {
      setMergeError('Please ensure both files are uploaded and valid before merging.');
      return;
    }

    if (!joinConfig.salesKey || !joinConfig.storeKey) {
      setMergeError('Please select matching columns to link the datasets.');
      return;
    }

    onDataMerged(
      salesRawData,
      salesRawData,
      storeRawData,
      joinConfig,
      salesReport,
      storeReport
    );
  };

  const renderFileDropZone = (
    role: 'sales' | 'stores',
    file: File | null,
    report: FileValidationReport | null,
    loading: boolean,
    dragOver: boolean,
    setDragOver: (b: boolean) => void,
    inputRef: React.RefObject<HTMLInputElement | null>,
    onUpload: (f: File) => void,
    title: string,
    description: string
  ) => {
    const isError = report && !report.isValid;
    const isSuccess = report && report.isValid;

    return (
      <div
        className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 transition-all duration-300 ${
          dragOver
            ? 'border-emerald-500 bg-emerald-50/50'
            : isSuccess
            ? 'border-emerald-200 bg-emerald-50/20'
            : isError
            ? 'border-rose-200 bg-rose-50/20'
            : 'border-slate-200 hover:border-slate-300 bg-white'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const droppedFile = e.dataTransfer.files[0];
          if (droppedFile) onUpload(droppedFile);
        }}
      >
        <input
          type="file"
          ref={inputRef}
          className="hidden"
          accept=".csv,.xls,.xlsx"
          onChange={(e) => {
            const selectedFile = e.target.files?.[0];
            if (selectedFile) onUpload(selectedFile);
          }}
        />

        {loading ? (
          <div className="flex flex-col items-center py-6">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
            <p className="mt-3 text-sm text-slate-500 font-medium">Parsing dataset...</p>
          </div>
        ) : isSuccess ? (
          <div className="flex flex-col items-center text-center">
            <div className="p-3 bg-emerald-100 rounded-full text-emerald-600 mb-3">
              <CheckCircle2 className="h-6 w-6" id={`success-icon-${role}`} />
            </div>
            <p className="text-sm font-semibold text-slate-900 truncate max-w-xs" id={`filename-${role}`}>
              {file?.name || (role === 'sales' ? 'sample_retail_sales_2026.csv' : 'sample_store_locations.csv')}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {(report.fileSize / 1024).toFixed(1)} KB • {report.recordCount.toLocaleString()} records
            </p>
            <button
              onClick={() => inputRef.current?.click()}
              className="mt-4 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
              id={`replace-btn-${role}`}
            >
              Replace File
            </button>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center text-center">
            <div className="p-3 bg-rose-100 rounded-full text-rose-600 mb-3">
              <XCircle className="h-6 w-6" id={`error-icon-${role}`} />
            </div>
            <p className="text-sm font-semibold text-slate-900 truncate max-w-xs">
              {file?.name}
            </p>
            <p className="text-xs text-rose-600 mt-2 bg-rose-50 px-3 py-1 rounded-md max-w-xs break-words">
              {report.errors[0]}
            </p>
            <button
              onClick={() => inputRef.current?.click()}
              className="mt-4 px-3 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
              id={`retry-btn-${role}`}
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center py-4 cursor-pointer" onClick={() => inputRef.current?.click()} id={`upload-zone-${role}`}>
            <div className="p-4 bg-slate-50 text-slate-400 rounded-full mb-3 group-hover:bg-slate-100 transition-colors">
              <UploadCloud className="h-6 w-6 text-slate-400 hover:text-emerald-500 transition-colors" />
            </div>
            <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
            <p className="text-xs text-slate-400 mt-1 px-4">{description}</p>
            <p className="text-[10px] text-slate-400 mt-3 font-medium bg-slate-50 px-2 py-0.5 rounded-md border border-slate-100">
              CSV or Excel
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Introduction & Starter Panel */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl text-center md:text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            <Database className="h-3.5 w-3.5" /> Intelligence Data Center
          </span>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Retail Sales Performance Engine</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Upload your transactions and corresponding store parameters to unlock performance diagnostics, profit matrices, geographical trends, and predictive business optimization models.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto shrink-0">
          <button
            onClick={loadSampleData}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-900/20 hover:shadow-emerald-600/30 active:scale-95 transition-all cursor-pointer"
            id="btn-load-samples"
          >
            <Play className="h-4.5 w-4.5 fill-current" /> Load Sample Datasets
          </button>
        </div>
      </div>

      {/* Grid of upload fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sales Upload Card */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">1. Sales Transaction Data</h3>
                <p className="text-xs text-slate-500">Log of invoices and product purchases</p>
              </div>
            </div>
            {salesReport?.isValid && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3 w-3" /> Validated
              </span>
            )}
          </div>

          {renderFileDropZone(
            'sales',
            salesFile,
            salesReport,
            parsingSales,
            dragOverSales,
            setDragOverSales,
            salesInputRef,
            handleSalesUpload,
            'Upload Sales Transactions',
            'Columns like Transaction ID, Date, Store ID, Category, Sales, Quantity, Profit'
          )}

          {/* Sales Warnings & Details */}
          {salesReport?.isValid && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2 bg-slate-50 rounded-xl p-3 text-xs"
            >
              <p className="font-medium text-slate-700">Columns Identified ({salesReport.columns.length}):</p>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                {salesReport.columns.map(c => (
                  <span
                    key={c.name}
                    className="inline-flex items-center px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600"
                  >
                    {c.name} <span className="text-[10px] text-slate-400 ml-1">({c.type})</span>
                  </span>
                ))}
              </div>
              {salesReport.warnings.map((warn, i) => (
                <div key={i} className="flex items-start gap-1.5 text-amber-600 mt-1 bg-amber-50/50 p-2 rounded border border-amber-100">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{warn}</span>
                </div>
              ))}
            </motion.div>
          )}
        </div>

        {/* Store Upload Card */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-50 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-violet-50 text-violet-600 rounded-lg">
                <Database className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">2. Store Profiles & Parameters</h3>
                <p className="text-xs text-slate-500">Metadata of active store branches</p>
              </div>
            </div>
            {storeReport?.isValid && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="h-3 w-3" /> Validated
              </span>
            )}
          </div>

          {renderFileDropZone(
            'stores',
            storeFile,
            storeReport,
            parsingStores,
            dragOverStores,
            setDragOverStores,
            storeInputRef,
            handleStoreUpload,
            'Upload Store Profiles',
            'Columns like Store ID, Store Name, Region, Store Type, Manager, Size'
          )}

          {/* Store Warnings & Details */}
          {storeReport?.isValid && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2 bg-slate-50 rounded-xl p-3 text-xs"
            >
              <p className="font-medium text-slate-700">Columns Identified ({storeReport.columns.length}):</p>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                {storeReport.columns.map(c => (
                  <span
                    key={c.name}
                    className="inline-flex items-center px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600"
                  >
                    {c.name} <span className="text-[10px] text-slate-400 ml-1">({c.type})</span>
                  </span>
                ))}
              </div>
              {storeReport.warnings.map((warn, i) => (
                <div key={i} className="flex items-start gap-1.5 text-amber-600 mt-1 bg-amber-50/50 p-2 rounded border border-amber-100">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{warn}</span>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      {/* Merging Interface Panel */}
      {salesRawData && storeRawData && salesReport && storeReport && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl border border-slate-100 p-6 shadow-md space-y-6"
          id="merge-config-panel"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-50 pb-4 gap-4">
            <div className="space-y-1">
              <h3 className="font-semibold text-slate-900 text-lg flex items-center gap-2">
                <SlidersIcon className="h-5 w-5 text-emerald-600" /> 3. Data Integration Hub
              </h3>
              <p className="text-sm text-slate-500">
                Configure the relational link to combine your transaction logs and store locations.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 self-start sm:self-auto">
              <Database className="h-4 w-4 text-slate-400" />
              <span>Left-Join Merging Model (Preserves all Transactional Sales Rows)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-4 bg-slate-50/50 rounded-xl p-5 border border-slate-100">
            {/* Sales Selector */}
            <div className="md:col-span-5 space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 block uppercase tracking-wider">
                Sales Transaction ID Column
              </label>
              <select
                value={joinConfig?.salesKey || ''}
                onChange={(e) => setJoinConfig(prev => prev ? { ...prev, salesKey: e.target.value } : { salesKey: e.target.value, storeKey: '' })}
                className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2.5 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium text-slate-800"
                id="select-sales-key"
              >
                <option value="">-- Select Store Link Key --</option>
                {salesReport.columns.map(c => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>

            {/* Join visualizer */}
            <div className="md:col-span-2 flex justify-center py-2 md:py-0">
              <div className="h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shadow-sm">
                <ArrowRight className="h-5 w-5 transform rotate-90 md:rotate-0" />
              </div>
            </div>

            {/* Store Selector */}
            <div className="md:col-span-5 space-y-1.5">
              <label className="text-xs font-semibold text-slate-600 block uppercase tracking-wider">
                Store Metadata Key Column
              </label>
              <select
                value={joinConfig?.storeKey || ''}
                onChange={(e) => setJoinConfig(prev => prev ? { ...prev, storeKey: e.target.value } : { salesKey: '', storeKey: e.target.value })}
                className="w-full text-sm bg-white border border-slate-200 rounded-lg px-3 py-2.5 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium text-slate-800"
                id="select-store-key"
              >
                <option value="">-- Select Matching Store Key --</option>
                {storeReport.columns.map(c => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mergeError && (
            <div className="flex items-center gap-2 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-3.5">
              <XCircle className="h-5 w-5 shrink-0" />
              <span>{mergeError}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              onClick={executeMerge}
              disabled={!joinConfig?.salesKey || !joinConfig?.storeKey}
              className={`w-full sm:w-auto px-6 py-3 font-semibold rounded-xl text-white shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 ${
                joinConfig?.salesKey && joinConfig?.storeKey
                  ? 'bg-emerald-600 hover:bg-emerald-500 hover:shadow-emerald-600/30 active:scale-95'
                  : 'bg-slate-300 cursor-not-allowed shadow-none'
              }`}
              id="btn-execute-merge"
            >
              Build Performance Dashboard
              <ArrowRight className="h-4.5 w-4.5" />
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function SlidersIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <line x1="4" x2="4" y1="21" y2="14" />
      <line x1="4" x2="4" y1="10" y2="3" />
      <line x1="12" x2="12" y1="21" y2="12" />
      <line x1="12" x2="12" y1="8" y2="3" />
      <line x1="20" x2="20" y1="21" y2="16" />
      <line x1="20" x2="20" y1="12" y2="3" />
      <line x1="2" x2="6" y1="14" y2="14" />
      <line x1="10" x2="14" y1="8" y2="8" />
      <line x1="18" x2="22" y1="16" y2="16" />
    </svg>
  );
}
