
import React, { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useLocalStorage } from "@/lib/hooks/useLocalStorage";
import { useNotifications } from "@/context/NotificationsContext";
import { employeeAPI, customerAPI, supplierAPI, tripAPI } from "@/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  Area,
  AreaChart
} from "recharts";
import {
  Users,
  UserCheck,
  Clock,
  DollarSign,
  TrendingUp,
  Truck,
  Map,
  Award,
  Medal,
  FileSpreadsheet,
  BarChart3,
  PieChart as PieChartIcon
} from "lucide-react";
import { format, subMonths, startOfYear, endOfMonth, eachMonthOfInterval } from "date-fns";
import { ar } from "date-fns/locale";
import { TripDetailsDialog } from "@/features/trips/components/TripDetailsDialog";
import ExcelImportAnalyzer from "@/components/ExcelImportAnalyzer";

function Dashboard() {
  // State for real data from backend
  const [employees, setEmployees] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [recentTrips, setRecentTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  
  // Fallback to localStorage data
  const [localStorageEmployees] = useLocalStorage("employees", []);
  const [localStorageTrips] = useLocalStorage("trips", []);
  const [localStorageSuppliers] = useLocalStorage("suppliers", []);
  const [localStorageCustomers] = useLocalStorage("customers", []);
  
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isExcelAnalyzerOpen, setIsExcelAnalyzerOpen] = useState(false);
  
  // Excel data state
  const [excelData, setExcelData] = useState(null);
  const [excelAnalysis, setExcelAnalysis] = useState(null);
  
  // استخدام مفتاح userData بدلاً من currentUser للحصول على بيانات المستخدم الحالي
  const [userData, setUserData] = useState(null);
  const { notifyTargetAchievement } = useNotifications();

  // Fetch real data from backend
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Check authentication token
      const authToken = localStorage.getItem('authToken');
      console.log('🔐 Auth token exists:', !!authToken);
      if (authToken) {
        console.log('🔐 Auth token (first 20 chars):', authToken.substring(0, 20) + '...');
      }
      
      // Fetch dashboard stats first (public endpoint - no auth required)
      const dashboardStatsResponse = await employeeAPI.getDashboardStats();
      
      if (dashboardStatsResponse.status === 'success') {
        const stats = dashboardStatsResponse.data.statistics;
        const dashboardEmployees = dashboardStatsResponse.data.employees || [];
        const dashboardRecentTrips = dashboardStatsResponse.data.recentTrips || [];
        
        setEmployees(dashboardEmployees);
        setDashboardStats(stats);
        setRecentTrips(dashboardRecentTrips);
        setLastUpdate(new Date());
        
        console.log('✅ Dashboard stats fetched successfully:', {
          totalEmployees: stats.totalEmployees,
          activeEmployees: stats.activeEmployees,
          managerCount: stats.managerCount,
          employeeCount: stats.employeeCount,
          totalCustomers: stats.totalCustomers,
          totalSuppliers: stats.totalSuppliers,
          todaysTripsCount: stats.todaysTripsCount,
          upcomingTripsCount: stats.upcomingTripsCount,
          monthlyRevenue: stats.monthlyRevenue
        });
        console.log('📊 Dashboard employees data:', dashboardEmployees);
        console.log('📊 Recent trips data:', dashboardRecentTrips);
      } else {
        console.warn('⚠️ Failed to fetch dashboard stats, using localStorage data');
        setEmployees(localStorageEmployees);
      }
      
      // Fetch other data in parallel (these require authentication)
      const [customersResponse, suppliersResponse, tripsResponse] = await Promise.allSettled([
        customerAPI.getAllCustomers(),
        supplierAPI.getAllSuppliers(),
        tripAPI.getAllTrips()
      ]);
      
      // Handle customers data
      if (customersResponse.status === 'fulfilled' && customersResponse.value.status === 'success') {
        setCustomers(customersResponse.value.data.customers || []);
        console.log('✅ Customers data fetched successfully:', customersResponse.value.data.customers?.length || 0, 'customers');
      } else {
        console.warn('⚠️ Failed to fetch customers from API, using localStorage data');
        console.error('❌ Customers API Error:', customersResponse.reason);
        setCustomers(localStorageCustomers);
      }
      
      // Handle suppliers data
      if (suppliersResponse.status === 'fulfilled' && suppliersResponse.value.status === 'success') {
        setSuppliers(suppliersResponse.value.data.suppliers || []);
        console.log('✅ Suppliers data fetched successfully:', suppliersResponse.value.data.suppliers?.length || 0, 'suppliers');
      } else {
        console.warn('⚠️ Failed to fetch suppliers from API, using localStorage data');
        console.error('❌ Suppliers API Error:', suppliersResponse.reason);
        setSuppliers(localStorageSuppliers);
      }
      
      // Handle trips data
      if (tripsResponse.status === 'fulfilled' && tripsResponse.value.status === 'success') {
        setTrips(tripsResponse.value.data.trips || []);
        console.log('✅ Trips data fetched successfully:', tripsResponse.value.data.trips?.length || 0, 'trips');
      } else {
        console.warn('⚠️ Failed to fetch trips from API, using localStorage data');
        console.error('❌ Trips API Error:', tripsResponse.reason);
        setTrips(localStorageTrips);
      }
      
      console.log('🎉 Dashboard data refresh completed successfully');
      
    } catch (err) {
      console.error('❌ Error fetching dashboard data:', err);
      setError(err.message || 'حدث خطأ أثناء جلب البيانات');
      
      // Fallback to localStorage data
      setEmployees(localStorageEmployees);
      setCustomers(localStorageCustomers);
      setSuppliers(localStorageSuppliers);
      setTrips(localStorageTrips);
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount and set up live updates
  useEffect(() => {
    fetchDashboardData();
    
    // Set up live updates every 30 seconds
    const intervalId = setInterval(() => {
      console.log('🔄 Auto-refreshing dashboard data...');
      fetchDashboardData();
    }, 30000); // 30 seconds
    
    // Cleanup interval on component unmount
    return () => clearInterval(intervalId);
  }, []);

  // قراءة بيانات المستخدم من localStorage عند تحميل الصفحة
  useEffect(() => {
    try {
      const storedUserData = localStorage.getItem('userData');
      if (storedUserData) {
        const parsedUserData = JSON.parse(storedUserData);
        setUserData(parsedUserData);
        console.log('👤 Current user data:', parsedUserData);
      }
    } catch (error) {
      console.error('خطأ في قراءة بيانات المستخدم:', error);
    }
  }, []);

  // Filtrar viajes según الرول المستخدم
  const filteredTrips = React.useMemo(() => {
    // Si el usuario tiene rol "موظف" (empleado), solo mostrar sus propias rutas
    if (userData?.role === "employee") {
      return trips.filter(trip => trip.employee === userData.name);
    }
    // Para administradores وآخرين، عرض جميع الرحلات
    return trips;
  }, [trips, userData]);

  // Calculate statistics using real data from backend
  const totalClients = dashboardStats?.totalCustomers || [...new Set(filteredTrips.map(trip => trip.customerName))].length;
  const totalTrips = filteredTrips.length;
  const activeEmployees = dashboardStats?.activeEmployees || employees.filter(emp => emp.status === "active" || emp.status === "نشط").length || employees.length;
  const totalEmployees = dashboardStats?.totalEmployees || employees.length;
  
  // Debug logging for dashboard statistics
  console.log('📈 Dashboard Statistics:', {
    totalClients,
    totalTrips,
    activeEmployees,
    totalEmployees,
    employeesCount: employees.length,
    employeesData: employees,
    filteredTripsCount: filteredTrips.length
  });

  // Current date
  const today = new Date();
  

  // Recent activity - use backend recent trips data if available, otherwise fallback to local trips
  const recentActivityTrips = recentTrips.length > 0 ? recentTrips : [...trips]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);
    
  // Get current month name in Arabic
  const getCurrentMonthName = () => {
    const months = [
      'يناير', 'فبراير', 'مارس', 'إبريل', 'مايو', 'يونيو',
      'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
    ];
    return months[new Date().getMonth()];
  };

  // Get top performing employees
  const getTopEmployees = () => {
    // Get current month and year
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    // Filter trips for current month - use all trips, not just filtered trips
    const currentMonthTrips = trips.filter(trip => {
      const tripDate = new Date(trip.date);
      return tripDate.getMonth() === currentMonth && tripDate.getFullYear() === currentYear;
    });
    
    // Count trips per employee
    const employeeTrips = {};
    
    currentMonthTrips.forEach(trip => {
      if (trip.employee) {
        if (!employeeTrips[trip.employee]) {
          // Find employee name from employees array
          const employee = employees.find(e => e.id?.toString() === trip.employee?.toString() || e.name === trip.employee);
          employeeTrips[trip.employee] = {
            id: trip.employee,
            name: employee ? employee.name : trip.employee,
            count: 0
          };
        }
        employeeTrips[trip.employee].count += 1;
      }
    });
    
    // Convert to array and sort by trip count
    const topEmployees = Object.values(employeeTrips)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
      
    return topEmployees;
  };

  // Get monthly data for charts
  const getMonthlyData = () => {
    const months = eachMonthOfInterval({
      start: startOfYear(new Date()),
      end: new Date()
    });

    return months.map(month => {
      const monthTrips = trips.filter(trip => {
        const tripDate = new Date(trip.date);
        return tripDate.getMonth() === month.getMonth() && 
               tripDate.getFullYear() === month.getFullYear();
      });

      return {
        month: format(month, 'MMM', { locale: ar }),
        trips: monthTrips.length,
        revenue: monthTrips.reduce((sum, trip) => sum + (parseFloat(trip.tripPrice) || 0), 0)
      };
    });
  };

  // Get yearly commission data
  const getYearlyCommissionData = () => {
    const months = eachMonthOfInterval({
      start: startOfYear(new Date()),
      end: new Date()
    });

    return months.map(month => {
      const monthTrips = trips.filter(trip => {
        const tripDate = new Date(trip.date);
        return tripDate.getMonth() === month.getMonth() && 
               tripDate.getFullYear() === month.getFullYear() &&
               trip.status === "completed";
      });

      const totalCommission = monthTrips.reduce((sum, trip) => {
        const commission = parseFloat(trip.commission) || 0;
        return sum + commission;
      }, 0);

      return {
        month: format(month, 'MMM', { locale: ar }),
        commission: totalCommission
      };
    });
  };

  // Get supplier chart data
  const getSupplierChartData = () => {
    const supplierTrips = {};
    
    trips.forEach(trip => {
      const supplierName = suppliers.find(s => s.id === Number(trip.supplier))?.name || trip.supplier;
      if (supplierName) {
        supplierTrips[supplierName] = (supplierTrips[supplierName] || 0) + 1;
      }
    });

    return Object.entries(supplierTrips)
      .map(([name, trips]) => ({ name, trips }))
      .sort((a, b) => b.trips - a.trips)
      .slice(0, 5);
  };

  // Utility functions
  function formatCurrency(amount) {
    return new Intl.NumberFormat('ar-SA', { style: 'currency', currency: 'SAR' }).format(amount);
  }

  function AnimatedNumber({ value, duration = 1500, formatter = (val) => val }) {
    const [displayValue, setDisplayValue] = useState(0);
    const requestRef = useRef();
    const startTimeRef = useRef();

    useEffect(() => {
      const animate = (timestamp) => {
        if (!startTimeRef.current) startTimeRef.current = timestamp;
        const progress = Math.min((timestamp - startTimeRef.current) / duration, 1);
        
        const easeOutQuad = (t) => t * (2 - t);
        const easedProgress = easeOutQuad(progress);
        const currentValue = Math.floor(easedProgress * value);
        
        setDisplayValue(currentValue);
        
        if (progress < 1) {
          requestRef.current = requestAnimationFrame(animate);
        }
      };
      
      requestRef.current = requestAnimationFrame(animate);
      
      return () => {
        if (requestRef.current) {
          cancelAnimationFrame(requestRef.current);
        }
      };
    }, [value, duration]);

    return <span>{formatter(displayValue)}</span>;
  }

  const handleTripClick = (trip) => {
    setSelectedTrip(trip);
    setIsDetailsDialogOpen(true);
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-lg">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold mb-2">خطأ في تحميل البيانات</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <div className="flex gap-2 justify-center">
            <button 
              onClick={fetchDashboardData}
              className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90"
            >
              إعادة المحاولة
            </button>
            {error.includes('تسجيل الدخول') && (
              <button 
                onClick={() => window.location.href = '/login'}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
              >
                تسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Welcome message */}
      <div className="bg-indigo-50 rounded-lg p-6 mb-8 border-r-4 border-indigo-500 animate-fadeIn">
        <h2 className="text-2xl font-bold text-indigo-700 mb-1">
          مرحباً {userData?.name ? userData.name.split(' ')[0] : "الموظف"} <span className="text-red-500 text-2xl">❤️</span>
        </h2>
        <p className="text-indigo-600">نتمنى لك يوم سعيد</p>
      </div>
      

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">
            لوحة القيادة
          </h1>
          {!localStorage.getItem('authToken') && (
            <p className="text-sm text-amber-600 mt-1">
              ⚠️ بعض البيانات من التخزين المحلي - يرجى تسجيل الدخول للحصول على جميع البيانات المحدثة
            </p>
          )}
        </div>
        <div className="flex items-center gap-4">
          {lastUpdate && (
            <div className="text-sm text-gray-500">
              آخر تحديث: {lastUpdate.toLocaleTimeString('ar-SA')}
            </div>
          )}
          <button 
            className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-md flex items-center transition-all hover:shadow-lg active:shadow-inner"
            onClick={() => setIsExcelAnalyzerOpen(true)}
          >
            <FileSpreadsheet className="ml-2 h-5 w-5" />
            تحليل بيانات Excel
          </button>
          <button 
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md flex items-center transition-all hover:shadow-lg active:shadow-inner"
            onClick={fetchDashboardData}
          >
            <TrendingUp className="ml-2 h-5 w-5" />
            تحديث البيانات
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">إجمالي العملاء</h3>
            <Users className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber value={totalClients} />
          </p>
          <p className="text-sm text-gray-500">عدد العملاء النشطين</p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">إجمالي الموظفين</h3>
            <UserCheck className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber value={totalEmployees} />
          </p>
          <p className="text-sm text-gray-500">
            <AnimatedNumber value={activeEmployees} /> موظف نشط
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow transform hover:translate-y-[-2px] transition-all hover:shadow-md">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-medium">الأصناف</h3>
            <Truck className="h-5 w-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-bold">
            <AnimatedNumber value={suppliers.length} />
          </p>
          <p className="text-sm text-gray-500">إجمالي الأصناف المتاحة</p>
        </div>
      </div>

      {/* Excel Data Visualization Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Excel Data Overview */}
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-all">
          <div className="flex items-center mb-4">
            <FileSpreadsheet className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">نظرة عامة على البيانات المستوردة</h2>
          </div>
          {excelData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{excelData.dataRows.length}</div>
                  <div className="text-sm text-blue-700">إجمالي الصفوف</div>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{excelData.headers.length}</div>
                  <div className="text-sm text-green-700">إجمالي الأعمدة</div>
                </div>
              </div>
              <div className="text-sm text-gray-600">
                <p><strong>اسم الملف:</strong> {excelData.fileName}</p>
                <p><strong>آخر تحديث:</strong> {new Date().toLocaleString('ar-SA')}</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <FileSpreadsheet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">لم يتم استيراد أي بيانات من Excel بعد</p>
              <p className="text-sm text-gray-400 mt-2">استخدم زر "تحليل بيانات Excel" لاستيراد البيانات</p>
            </div>
          )}
        </div>
        
        {/* Excel Data Analysis */}
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-all">
          <div className="flex items-center mb-4">
            <BarChart3 className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">تحليل البيانات المستوردة</h2>
          </div>
          {excelAnalysis ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">{Object.keys(excelAnalysis.columnAnalysis).length}</div>
                  <div className="text-sm text-purple-700">أعمدة محللة</div>
                </div>
                <div className="text-center p-3 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">{excelAnalysis.charts.length}</div>
                  <div className="text-sm text-orange-700">رسوم بيانية</div>
                </div>
              </div>
              <div className="text-sm text-gray-600">
                <p><strong>نوع البيانات:</strong> {excelAnalysis.summary.totalColumns > 0 ? 'متعدد الأعمدة' : 'غير محدد'}</p>
                <p><strong>حالة التحليل:</strong> مكتمل</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">لم يتم تحليل أي بيانات بعد</p>
              <p className="text-sm text-gray-400 mt-2">استورد بيانات Excel أولاً ثم قم بتحليلها</p>
            </div>
          )}
        </div>
      </div>

      {/* Excel Charts Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Excel Data Charts */}
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-all">
          <div className="flex items-center mb-4">
            <PieChartIcon className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">رسوم بيانية للبيانات المستوردة</h2>
          </div>
          <div className="h-[300px] w-full flex items-center justify-center">
            {excelAnalysis && excelAnalysis.charts.length > 0 ? (
              <div className="w-full h-full">
                {excelAnalysis.charts.slice(0, 1).map((chart, index) => (
                  <div key={index} className="h-full">
                    {chart.type === 'pie' ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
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
                              <Cell key={`cell-${index}`} fill={['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'][index % 6]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : chart.type === 'bar' ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chart.data}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="index" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey={chart.dataKey} fill="#4f46e5" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center text-gray-500">نوع الرسم البياني غير مدعوم</div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-500">
                <PieChartIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p>لا توجد رسوم بيانية متاحة</p>
                <p className="text-sm text-gray-400 mt-2">استورد و حلل بيانات Excel أولاً</p>
              </div>
            )}
          </div>
        </div>

        {/* Excel Data Summary */}
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-md transition-all">
          <div className="flex items-center mb-4">
            <TrendingUp className="h-6 w-6 text-indigo-500 ml-2" />
            <h2 className="text-xl font-bold">ملخص البيانات المستوردة</h2>
          </div>
          {excelAnalysis ? (
            <div className="space-y-4">
              <div className="space-y-3">
                {Object.entries(excelAnalysis.columnAnalysis).slice(0, 5).map(([columnName, analysis]) => (
                  <div key={columnName} className="border-b pb-3 last:border-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-sm">{columnName}</span>
                      <span className="text-xs text-gray-500">{analysis.type}</span>
                    </div>
                    <div className="text-xs text-gray-600">
                      <span>القيم: {analysis.totalValues}</span>
                      <span className="mx-2">|</span>
                      <span>فريدة: {analysis.uniqueValues}</span>
                      {analysis.type === 'number' && analysis.average && (
                        <>
                          <span className="mx-2">|</span>
                          <span>متوسط: {analysis.average.toFixed(2)}</span>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {Object.keys(excelAnalysis.columnAnalysis).length > 5 && (
                <p className="text-xs text-gray-500 text-center">
                  و {Object.keys(excelAnalysis.columnAnalysis).length - 5} أعمدة أخرى...
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">لا توجد بيانات للعرض</p>
              <p className="text-sm text-gray-400 mt-2">استورد بيانات Excel لرؤية الملخص</p>
            </div>
          )}
        </div>
      </div>

      {/* Excel Data Trends - Full Width */}
      <div className="bg-white p-6 rounded-lg shadow mb-8 hover:shadow-md transition-all w-full">
        <div className="flex items-center mb-4">
          <TrendingUp className="h-6 w-6 text-indigo-500 ml-2" />
          <h2 className="text-xl font-bold">اتجاهات البيانات المستوردة</h2>
        </div>
        <p className="text-gray-500 mb-4">
          {excelAnalysis ? 
            `تحليل الاتجاهات للبيانات المستوردة من ${excelData?.fileName || 'الملف'} - ${excelAnalysis.charts.length} رسم بياني متاح` :
            'لا توجد بيانات مستوردة لعرض الاتجاهات'
          }
        </p>
        <div className="h-[300px] w-full">
          {excelAnalysis && excelAnalysis.charts.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              {excelAnalysis.charts[1]?.type === 'scatter' ? (
                <LineChart data={excelAnalysis.charts[1].data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorExcelData" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey={excelAnalysis.charts[1].xKey} />
                  <YAxis dataKey={excelAnalysis.charts[1].dataKey} />
                  <Tooltip />
                  <Area 
                    type="monotone" 
                    dataKey={excelAnalysis.charts[1].dataKey} 
                    stroke="#4f46e5" 
                    fillOpacity={1} 
                    fill="url(#colorExcelData)" 
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              ) : excelAnalysis.charts[1]?.type === 'bar' ? (
                <BarChart data={excelAnalysis.charts[1].data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="index" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey={excelAnalysis.charts[1].dataKey} fill="#4f46e5" />
                </BarChart>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-500">
                    <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p>نوع الرسم البياني غير مدعوم للاتجاهات</p>
                  </div>
                </div>
              )}
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-500">
                <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p>لا توجد بيانات كافية لعرض الاتجاهات</p>
                <p className="text-sm text-gray-400 mt-2">استورد و حلل بيانات Excel لعرض الاتجاهات</p>
              </div>
            </div>
          )}
        </div>
      </div>
      

      {/* Trip Details Dialog */}
      <TripDetailsDialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        selectedTrip={selectedTrip}
        suppliers={suppliers}
      />

      {/* Excel Import Analyzer */}
      <ExcelImportAnalyzer
        isOpen={isExcelAnalyzerOpen}
        onClose={() => setIsExcelAnalyzerOpen(false)}
        onDataImported={(data) => setExcelData(data)}
        onAnalysisComplete={(analysis) => setExcelAnalysis(analysis)}
      />
    </div>
  );
}

export default Dashboard;
