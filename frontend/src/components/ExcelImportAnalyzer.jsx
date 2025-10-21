import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import * as XLSX from 'xlsx';
import {
  Upload,
  FileSpreadsheet,
  BarChart3,
  PieChart,
  TrendingUp,
  Download,
  X,
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';

const ExcelImportAnalyzer = ({ isOpen, onClose, onDataImported, onAnalysisComplete }) => {
  const [uploadedData, setUploadedData] = useState(null);
  const [analysisResults, setAnalysisResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedSheet, setSelectedSheet] = useState('');
  const [selectedColumns, setSelectedColumns] = useState({});
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef(null);

  // Handle file upload
  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Get sheet names
        const sheetNames = workbook.SheetNames;
        
        // Parse first sheet by default
        const firstSheet = workbook.Sheets[sheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
        
        if (jsonData.length === 0) {
          throw new Error('الملف فارغ أو لا يحتوي على بيانات');
        }

        // Get headers (first row)
        const headers = jsonData[0];
        const dataRows = jsonData.slice(1);

        const dataObject = {
          fileName: file.name,
          sheetNames,
          headers,
          dataRows,
          rawData: jsonData
        };

        setUploadedData(dataObject);
        setSelectedSheet(sheetNames[0]);
        
        // Pass data to parent component
        if (onDataImported) {
          onDataImported(dataObject);
        }
        
        // Auto-detect column types
        const columnTypes = {};
        headers.forEach((header, index) => {
          if (header) {
            const sampleValues = dataRows.slice(0, 10).map(row => row[index]).filter(val => val !== undefined && val !== '');
            const isNumeric = sampleValues.every(val => !isNaN(Number(val)) && val !== '');
            const isDate = sampleValues.every(val => !isNaN(Date.parse(val)));
            
            columnTypes[header] = {
              type: isDate ? 'date' : isNumeric ? 'number' : 'text',
              values: sampleValues
            };
          }
        });

        setSelectedColumns(columnTypes);
        setShowPreview(true);

      } catch (err) {
        setError(`خطأ في قراءة الملف: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // Analyze the data
  const analyzeData = () => {
    if (!uploadedData) return;

    setLoading(true);
    
    try {
      const { headers, dataRows } = uploadedData;
      const analysis = {
        summary: {
          totalRows: dataRows.length,
          totalColumns: headers.length,
          fileName: uploadedData.fileName
        },
        columnAnalysis: {},
        charts: []
      };

      // Analyze each column
      headers.forEach((header, index) => {
        if (!header) return;

        const columnData = dataRows.map(row => row[index]).filter(val => val !== undefined && val !== '');
        const columnType = selectedColumns[header]?.type || 'text';

        let columnAnalysis = {
          name: header,
          type: columnType,
          totalValues: columnData.length,
          uniqueValues: new Set(columnData).size,
          nullValues: dataRows.length - columnData.length
        };

        if (columnType === 'number') {
          const numericData = columnData.map(val => Number(val)).filter(val => !isNaN(val));
          columnAnalysis = {
            ...columnAnalysis,
            min: Math.min(...numericData),
            max: Math.max(...numericData),
            average: numericData.reduce((sum, val) => sum + val, 0) / numericData.length,
            sum: numericData.reduce((sum, val) => sum + val, 0)
          };

          // Create bar chart for numeric data
          if (numericData.length > 0) {
            const chartData = numericData.slice(0, 20).map((value, idx) => ({
              index: idx + 1,
              value: value
            }));
            
            analysis.charts.push({
              type: 'bar',
              title: `توزيع البيانات - ${header}`,
              data: chartData,
              dataKey: 'value'
            });
          }
        } else if (columnType === 'text') {
          // Count frequency of text values
          const frequency = {};
          columnData.forEach(val => {
            frequency[val] = (frequency[val] || 0) + 1;
          });

          const sortedFrequency = Object.entries(frequency)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 10);

          columnAnalysis = {
            ...columnAnalysis,
            topValues: sortedFrequency.slice(0, 5),
            frequency: frequency
          };

          // Create pie chart for categorical data
          if (sortedFrequency.length > 0) {
            const chartData = sortedFrequency.map(([name, value]) => ({
              name: name,
              value: value
            }));

            analysis.charts.push({
              type: 'pie',
              title: `توزيع القيم - ${header}`,
              data: chartData,
              dataKey: 'value'
            });
          }
        }

        analysis.columnAnalysis[header] = columnAnalysis;
      });

      // Create correlation analysis if we have multiple numeric columns
      const numericColumns = Object.entries(analysis.columnAnalysis)
        .filter(([, analysis]) => analysis.type === 'number')
        .slice(0, 2);

      if (numericColumns.length === 2) {
        const [col1Name, col1Analysis] = numericColumns[0];
        const [col2Name, col2Analysis] = numericColumns[1];
        
        const col1Index = headers.indexOf(col1Name);
        const col2Index = headers.indexOf(col2Name);
        
        const correlationData = dataRows
          .filter(row => row[col1Index] !== undefined && row[col2Index] !== undefined)
          .slice(0, 50)
          .map(row => ({
            [col1Name]: Number(row[col1Index]) || 0,
            [col2Name]: Number(row[col2Index]) || 0
          }));

        if (correlationData.length > 0) {
          analysis.charts.push({
            type: 'scatter',
            title: `العلاقة بين ${col1Name} و ${col2Name}`,
            data: correlationData,
            dataKey: col2Name,
            xKey: col1Name
          });
        }
      }

      setAnalysisResults(analysis);
      
      // Pass analysis to parent component
      if (onAnalysisComplete) {
        onAnalysisComplete(analysis);
      }
    } catch (err) {
      setError(`خطأ في تحليل البيانات: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Export analysis results
  const exportAnalysis = () => {
    if (!analysisResults) return;

    const exportData = {
      summary: analysisResults.summary,
      columnAnalysis: analysisResults.columnAnalysis,
      timestamp: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis_${uploadedData.fileName}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Reset component
  const resetComponent = () => {
    setUploadedData(null);
    setAnalysisResults(null);
    setError(null);
    setSelectedSheet('');
    setSelectedColumns({});
    setShowPreview(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Render chart based on type
  const renderChart = (chart) => {
    const colors = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

    switch (chart.type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="index" />
              <YAxis />
              <Tooltip />
              <Bar dataKey={chart.dataKey} fill={colors[0]} />
            </BarChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={chart.data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                outerRadius={80}
                fill="#8884d8"
                dataKey={chart.dataKey}
              >
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Pie>
              <Tooltip />
            </RechartsPieChart>
          </ResponsiveContainer>
        );

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={chart.xKey} />
              <YAxis dataKey={chart.dataKey} />
              <Tooltip />
              <Line type="monotone" dataKey={chart.dataKey} stroke={colors[0]} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        );

      default:
        return <div>نوع الرسم البياني غير مدعوم</div>;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center">
            <FileSpreadsheet className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">تحليل بيانات Excel</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {!uploadedData ? (
            /* Upload Section */
            <div className="text-center">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-indigo-500 transition-colors">
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">ارفع ملف Excel للتحليل</h3>
                <p className="text-gray-500 mb-4">يدعم ملفات .xlsx و .xls</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  اختر ملف
                </button>
              </div>
            </div>
          ) : (
            /* Analysis Section */
            <div className="space-y-6">
              {/* File Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">{uploadedData.fileName}</h3>
                    <p className="text-sm text-gray-500">
                      {uploadedData.dataRows.length} صف × {uploadedData.headers.length} عمود
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowPreview(!showPreview)}
                      className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-200 rounded hover:bg-gray-300"
                    >
                      {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      {showPreview ? 'إخفاء المعاينة' : 'عرض المعاينة'}
                    </button>
                    <button
                      onClick={resetComponent}
                      className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                    >
                      رفع ملف جديد
                    </button>
                  </div>
                </div>
              </div>

              {/* Data Preview */}
              {showPreview && (
                <div className="bg-white border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-2 border-b">
                    <h4 className="font-medium">معاينة البيانات</h4>
                  </div>
                  <div className="overflow-x-auto max-h-64">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          {uploadedData.headers.map((header, index) => (
                            <th key={index} className="px-3 py-2 text-right border-b">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {uploadedData.dataRows.slice(0, 10).map((row, rowIndex) => (
                          <tr key={rowIndex}>
                            {row.map((cell, cellIndex) => (
                              <td key={cellIndex} className="px-3 py-2 border-b text-right">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Analysis Button */}
              <div className="text-center">
                <button
                  onClick={analyzeData}
                  disabled={loading}
                  className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2 mx-auto"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      جاري التحليل...
                    </>
                  ) : (
                    <>
                      <BarChart3 className="h-5 w-5" />
                      تحليل البيانات
                    </>
                  )}
                </button>
              </div>

              {/* Analysis Results */}
              {analysisResults && (
                <div className="space-y-6">
                  {/* Summary */}
                  <div className="bg-indigo-50 rounded-lg p-4">
                    <h3 className="font-bold text-indigo-800 mb-2">ملخص التحليل</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-indigo-600">
                          {analysisResults.summary.totalRows}
                        </div>
                        <div className="text-sm text-indigo-700">إجمالي الصفوف</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-indigo-600">
                          {analysisResults.summary.totalColumns}
                        </div>
                        <div className="text-sm text-indigo-700">إجمالي الأعمدة</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-indigo-600">
                          {Object.keys(analysisResults.columnAnalysis).length}
                        </div>
                        <div className="text-sm text-indigo-700">أعمدة محللة</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-indigo-600">
                          {analysisResults.charts.length}
                        </div>
                        <div className="text-sm text-indigo-700">رسوم بيانية</div>
                      </div>
                    </div>
                  </div>

                  {/* Column Analysis */}
                  <div className="bg-white border rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2 border-b">
                      <h4 className="font-medium">تحليل الأعمدة</h4>
                    </div>
                    <div className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.entries(analysisResults.columnAnalysis).map(([columnName, analysis]) => (
                          <div key={columnName} className="border rounded-lg p-3">
                            <h5 className="font-medium mb-2">{columnName}</h5>
                            <div className="text-sm space-y-1">
                              <div>النوع: <span className="font-medium">{analysis.type}</span></div>
                              <div>القيم: <span className="font-medium">{analysis.totalValues}</span></div>
                              <div>القيم الفريدة: <span className="font-medium">{analysis.uniqueValues}</span></div>
                              {analysis.type === 'number' && (
                                <>
                                  <div>المتوسط: <span className="font-medium">{analysis.average?.toFixed(2)}</span></div>
                                  <div>المجموع: <span className="font-medium">{analysis.sum?.toFixed(2)}</span></div>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Charts */}
                  {analysisResults.charts.length > 0 && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold">الرسوم البيانية</h3>
                        <button
                          onClick={exportAnalysis}
                          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                        >
                          <Download className="h-4 w-4" />
                          تصدير التحليل
                        </button>
                      </div>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {analysisResults.charts.map((chart, index) => (
                          <div key={index} className="bg-white border rounded-lg p-4">
                            <h4 className="font-medium mb-4 text-center">{chart.title}</h4>
                            {renderChart(chart)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Error Display */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-center">
                    <AlertCircle className="h-5 w-5 text-red-500 ml-2" />
                    <span className="text-red-700">{error}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ExcelImportAnalyzer;
