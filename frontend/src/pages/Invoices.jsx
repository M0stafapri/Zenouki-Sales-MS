import React from "react";
import { motion } from "framer-motion";
import { 
  Plus, 
  Search, 
  FileText, 
  Download, 
  X, 
  MoreVertical, 
  Eye,
  Edit
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { withPermissionCheck } from "@/components/auth";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { tripTypes } from "@/features/trips/utils";
import { useNavigate } from "react-router-dom";
import { invoiceAPI, tripAPI } from "@/api";

// Import Amiri font
import amiriRegular from '@/assets/fonts/Amiri-Regular.js';

function Invoices() {
  const [invoices, setInvoices] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [allTrips, setAllTrips] = React.useState([]);
  const { toast } = useToast();
  const [isTripSelectionDialogOpen, setIsTripSelectionDialogOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [tripSearchTerm, setTripSearchTerm] = React.useState("");
  const [tripsLoading, setTripsLoading] = React.useState(false);
  const [selectedMonth, setSelectedMonth] = React.useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedTrip, setSelectedTrip] = React.useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = React.useState(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = React.useState(false);
  const [selectedInvoice, setSelectedInvoice] = React.useState(null);
  const navigate = useNavigate();

  // Get user data
  const userData = React.useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('userData') || '{}');
    } catch (error) {
      console.error('Error parsing user data:', error);
      return {};
    }
  }, []);

  // Fetch invoices and trips from backend
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch invoices
        const invoicesResponse = await invoiceAPI.getAllInvoices({
          search: searchTerm,
          month: selectedMonth === 'all' ? undefined : selectedMonth,
        });
        
        if (invoicesResponse?.data?.invoices) {
          console.log('🔄 Invoices response:', invoicesResponse.data.invoices);
          console.log('🔄 First invoice trip data:', invoicesResponse.data.invoices[0]?.trip);
          setInvoices(invoicesResponse.data.invoices);
        }

        // Fetch trips from backend
        try {
          setTripsLoading(true);
          console.log('🔄 Fetching trips from backend...');
          const tripsResponse = await tripAPI.getTrips();
          console.log('✅ Trips response:', tripsResponse);
          if (tripsResponse) {
            setAllTrips(tripsResponse);
            console.log('✅ Set trips:', tripsResponse.length, 'trips');
          }
        } catch (error) {
          console.error('❌ Error loading trips from backend:', error);
          // Fallback to localStorage if backend fails
          try {
            const storedTrips = localStorage.getItem('trips');
            if (storedTrips) {
              const parsedTrips = JSON.parse(storedTrips);
              setAllTrips(parsedTrips);
              console.log('✅ Fallback to localStorage:', parsedTrips.length, 'trips');
            }
          } catch (localStorageError) {
            console.error('❌ Error loading trips from localStorage:', localStorageError);
          }
        } finally {
          setTripsLoading(false);
        }

      } catch (error) {
        console.error('Error fetching data:', error);
        toast({
          title: "خطأ في تحميل البيانات",
          description: "تعذر تحميل الفواتير من الخادم",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [searchTerm, selectedMonth, toast]);

  // Filter trips and invoices based on user role
  const filteredTrips = React.useMemo(() => {
    if (userData.role === 'مندوب') {
      return allTrips.filter(trip => trip.employee === userData.name);
    }
    return allTrips;
  }, [allTrips, userData]);

  const filteredInvoices = React.useMemo(() => {
    let filtered = invoices;
    
    // Apply role-based filtering
    if (userData.role === 'مندوب') {
      filtered = invoices.filter(invoice => {
        // Check if the invoice was created by or assigned to the current مندوب
        return invoice.assignedEmployee?.name === userData.name ||
               invoice.assignedEmployee?._id === userData.id ||
               invoice.assignedEmployee === userData.id ||
               invoice.createdBy?.name === userData.name ||
               invoice.createdBy?._id === userData.id ||
               invoice.createdBy === userData.id;
      });
    }

    // Apply search filter (already handled by backend, but keep for client-side filtering)
    if (searchTerm) {
      filtered = filtered.filter(invoice => 
        invoice._id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.customerPhone?.includes(searchTerm)
      );
    }


    // Apply date filter (already handled by backend, but keep for client-side filtering)
    if (selectedMonth !== 'all') {
      filtered = filtered.filter(invoice => {
        const invoiceDate = new Date(invoice.invoiceDate);
        const [filterYear, filterMonth] = selectedMonth.split('-').map(Number);
        return (
          invoiceDate.getFullYear() === filterYear &&
          (invoiceDate.getMonth() + 1) === filterMonth
        );
      });
    }

    return filtered;
  }, [invoices, userData, searchTerm, selectedMonth]);

  const _handleAdd = () => {
    // Navigate directly to the new invoice creation form
    navigate("/invoices/create");
  };
  
  const handleAdd = withPermissionCheck(_handleAdd, "invoices", "add");
  
  const handleTripSelect = async (trip) => {
    try {
      // Debug: Log the trip data being passed
      console.log('🔄 handleTripSelect - trip:', trip);
      console.log('🔄 handleTripSelect - trip.tripNumber:', trip?.tripNumber);
      console.log('🔄 handleTripSelect - trip.id:', trip?.id);
      
      // Check if an invoice already exists for this trip
      const existingInvoices = await invoiceAPI.getInvoicesByTrip(trip.id);
      
      if (existingInvoices?.data?.invoices?.length > 0) {
        setIsTripSelectionDialogOpen(false);
        toast({
          title: "لا يمكن إنشاء الفاتورة",
          description: `يوجد فاتورة بالفعل لهذه الرحلة برقم ${existingInvoices.data.invoices[0].invoiceNumber}`,
          variant: "destructive"
        });
        return;
      }

      setIsTripSelectionDialogOpen(false);
      navigate("/invoices/create", { state: { trip } });
    } catch (error) {
      console.error('Error checking existing invoices:', error);
      // If there's an error checking, allow creation
      setIsTripSelectionDialogOpen(false);
      navigate("/invoices/create", { state: { trip } });
    }
  };



  const formatCurrency = (amount) => {
    if (amount === 0 || amount === '0') {
      return '0.00';
    }
    return `${Number(amount).toFixed(2)} ج.م`;
  };

  const downloadInvoice = async (invoice) => {
    try {
      await invoiceAPI.exportToExcelSimple(invoice.id);
    toast({
      title: "تم تحميل الفاتورة",
        description: "تم تحميل الفاتورة بصيغة Excel بنجاح"
      });
    } catch (error) {
      console.error('Error downloading invoice:', error);
      toast({
        title: "خطأ في تحميل الفاتورة",
        description: "تعذر تحميل الفاتورة",
        variant: "destructive"
      });
    }
  };

  // Function to check if a trip has an invoice
  const getTripInvoice = React.useCallback((tripId) => {
    return invoices.find(invoice => invoice.trip?.id === tripId);
  }, [invoices]);

  // Function to filter trips based on search criteria
  const getFilteredTrips = React.useCallback(() => {
    console.log('🔄 getFilteredTrips - allTrips:', allTrips.length);
    console.log('🔄 getFilteredTrips - invoices:', invoices.length);
    
    // Get only active and completed trips, sorted by date
    const validTrips = allTrips
      .filter(trip => trip.tripStatus !== 'ملغاة' && trip.tripStatus !== 'cancelled')
      .sort((a, b) => new Date(b.tripDate || b.date) - new Date(a.tripDate || a.date));

    console.log('🔄 getFilteredTrips - validTrips:', validTrips.length);

    // Filter out trips that already have invoices
    const tripsWithoutInvoices = validTrips.filter(trip => {
      return !invoices.some(invoice => invoice.trip?.id === trip.id);
    });

    console.log('🔄 getFilteredTrips - tripsWithoutInvoices:', tripsWithoutInvoices.length);

    // If no search term, return only the last 5 trips without invoices
    if (!tripSearchTerm.trim()) {
      const result = tripsWithoutInvoices.slice(0, 5);
      console.log('🔄 getFilteredTrips - result (no search):', result.length);
      return result;
    }

    // Search in all relevant fields
    const searchLower = tripSearchTerm.toLowerCase().trim();
    const result = tripsWithoutInvoices.filter(trip => {
      const tripNumber = String(trip.tripNumber || '');
      const path = String(trip.path || trip.route || trip.destination || '');
      const customerName = String(trip.customerName || '');
      const price = String(trip.tripPrice || trip.price || '');

      return (
        tripNumber.includes(searchLower) ||
        path.toLowerCase().includes(searchLower) ||
        customerName.toLowerCase().includes(searchLower) ||
        price.includes(searchLower)
      );
    });

    console.log('🔄 getFilteredTrips - result (with search):', result.length);
    return result;
  }, [allTrips, invoices, tripSearchTerm]);

  const handleDeleteInvoice = async () => {
    try {
      await invoiceAPI.deleteInvoice(invoiceToDelete.id);
      
      const updatedInvoices = invoices.filter(inv => inv.id !== invoiceToDelete.id);
      setInvoices(updatedInvoices);
      setIsDeleteDialogOpen(false);
      setInvoiceToDelete(null);
      toast({
        title: "تم حذف الفاتورة",
        description: "تم حذف الفاتورة بنجاح"
      });
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast({
        title: "خطأ في حذف الفاتورة",
        description: "تعذر حذف الفاتورة",
        variant: "destructive"
      });
    }
  };

  // Add view invoice handler
  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setIsViewDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
          إدارة الفواتير
          <span className="text-2xl font-medium text-gray-500">
            ({filteredInvoices.length})
          </span>
        </h1>
        <Button className="flex items-center gap-2 w-full sm:w-auto" onClick={handleAdd}>
          <Plus className="h-5 w-5" />
          إنشاء فاتورة جديدة
        </Button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              type="text"
                placeholder="بحث في الفواتير..."
              className="w-full pr-10 pl-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            </div>
            
            <div className="flex gap-4 items-center">
              <select
                className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary bg-white dark:bg-gray-800"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              >
                {(() => {
                  const months = [];
                  const today = new Date();
                  const year = today.getFullYear();
                  
                  // Add all months of current year
                  for (let i = 0; i < 12; i++) {
                    const monthDate = new Date(year, i, 1);
                    const monthValue = `${year}-${String(i + 1).padStart(2, '0')}`;
                    const monthName = new Intl.DateTimeFormat('ar-EG', { month: 'long' }).format(monthDate);
                    months.push(
                      <option key={monthValue} value={monthValue}>
                        {monthName} {year}
                      </option>
                    );
                  }
                  
                  // Add "All Invoices" option
                  months.push(
                    <option key="all" value="all">
                      كل الفواتير
                    </option>
                  );
                  
                  return months;
                })()}
              </select>

            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="mr-2 text-gray-600">جاري تحميل الفواتير...</span>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                  <th className="text-right py-4 px-6 font-bold">رقم الفاتورة (ID)</th>
                  <th className="text-right py-4 px-6">التاريخ</th>
                  <th className="text-right py-4 px-6">الوقت</th>
                  <th className="text-right py-4 px-6">الموظف</th>
                  <th className="text-right py-4 px-6">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
              {filteredInvoices
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .map((invoice) => (
                  <motion.tr
                    key={invoice.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <td className="py-4 px-6 font-bold">#{invoice._id.slice(-8)}</td>
                    <td className="py-4 px-6">{new Date(invoice.createdAt).toLocaleDateString('ar-EG')}</td>
                    <td className="py-4 px-6">{new Date(invoice.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</td>
                    <td className="py-4 px-6">{invoice.assignedEmployee?.name || 'غير محدد'}</td>
                    <td className="py-4 px-6">
                      <div className="flex gap-2 items-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => downloadInvoice(invoice)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => handleViewInvoice(invoice)}>
                              <Eye className="h-4 w-4 ml-2" />
                              عرض الفاتورة
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/invoices/edit/${invoice.id}`, { state: { invoice } })}>
                              <Edit className="h-4 w-4 ml-2" />
                              تعديل الفاتورة
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-red-600 focus:text-red-600 dark:text-red-400 dark:focus:text-red-400"
                              onClick={() => {
                                setInvoiceToDelete(invoice);
                                setIsDeleteDialogOpen(true);
                              }}
                            >
                              <X className="h-4 w-4 ml-2" />
                              حذف الفاتورة
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              {(!filteredInvoices.length) && (
                <tr>
                  <td colSpan="5" className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileText className="h-8 w-8 opacity-50" />
                      <span className="text-lg">لا يوجد فواتير</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          )}
        </div>
      </div>

      {/* Trip Selection Dialog */}
      <Dialog open={isTripSelectionDialogOpen} onOpenChange={setIsTripSelectionDialogOpen}>
        <DialogContent className="sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle>اختيار رحلة للفاتورة</DialogTitle>
            <DialogDescription>
              اختر رحلة من القائمة أدناه لإنشاء فاتورة لها
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
            <Search className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="بحث عن رحلة..."
              className="w-full pr-10 pl-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              value={tripSearchTerm}
              onChange={(e) => setTripSearchTerm(e.target.value)}
            />
            </div>
          </div>
          
          <div className="overflow-y-auto max-h-[400px] mt-4">
            {tripsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="mr-2 text-gray-600">جاري تحميل الرحلات...</span>
              </div>
            ) : (
            <div className="grid grid-cols-1 gap-4 p-2">
              {getFilteredTrips().map(trip => {
                const existingInvoice = getTripInvoice(trip.id);
                const isDisabled = !!existingInvoice;
                
                return (
                  <div
                    key={trip.id}
                    className={`bg-white dark:bg-gray-800 rounded-lg p-4 border ${
                      isDisabled 
                        ? 'border-gray-200 dark:border-gray-700 cursor-not-allowed' 
                        : 'border-gray-200 dark:border-gray-700 hover:border-primary hover:shadow-md cursor-pointer'
                    } transition-all`}
                    onClick={() => !isDisabled && handleTripSelect(trip)}
                  >
                    {isDisabled && (
                      <div className="mb-3 bg-orange-50 text-orange-800 px-3 py-2 rounded-md flex items-center gap-2 text-sm">
                        <FileText className="w-4 h-4" />
                        تم إنشاء فاتورة برقم {existingInvoice.invoiceNumber}
                      </div>
                    )}
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-primary bg-primary/10 px-2 py-1 rounded">
                          {trip.tripNumber}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {new Date(trip.tripDate).toLocaleDateString('ar-EG')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          trip.tripStatus === 'مكتملة' ? 'bg-green-100 text-green-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {trip.tripStatus === 'مكتملة' ? 'مكتملة' : 'قيد التنفيذ'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-start gap-x-6">
                        <div className="flex-1">
                          <div className="text-sm font-semibold mb-1">المسار</div>
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {trip.path || 'غير محدد'}
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-semibold mb-1">العميل</div>
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {trip.customerName || 'غير محدد'}
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-semibold mb-1">المبلغ</div>
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {trip.tripPrice || 0} ج.م
                          </div>
                        </div>
                      </div>
                      {trip.tripType && (
                        <div className="text-xs text-gray-500 mt-2">
                           المندوب: {tripTypes.find(t => t.id === trip.tripType)?.name || trip.tripType}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              
              {getFilteredTrips().length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  {tripSearchTerm ? (
                    "لا توجد رحلات متطابقة مع البحث"
                  ) : allTrips.length === 0 ? (
                    "لا توجد رحلات متاحة في النظام"
                  ) : (
                    "جميع الرحلات المتاحة لها فواتير بالفعل"
                  )}
                </div>
              )}
            </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTripSelectionDialogOpen(false)}>
              إلغاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>تأكيد حذف الفاتورة</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من حذف الفاتورة رقم {invoiceToDelete?.id}؟
              <br />
              لا يمكن التراجع عن هذا الإجراء.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 justify-end mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setInvoiceToDelete(null);
              }}
            >
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteInvoice}
            >
              حذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Invoice Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[1200px] w-full" aria-describedby="invoice-view-description">
          <DialogHeader>
            <DialogTitle>عرض الفاتورة</DialogTitle>
            <div id="invoice-view-description" className="text-sm text-gray-500">
              عرض تفاصيل الفاتورة رقم {selectedInvoice?.invoiceNumber || selectedInvoice?.id}
            </div>
          </DialogHeader>
          
          {selectedInvoice && (
            <div className="space-y-6">
              {/* Company Header */}
              <div className="flex justify-between items-start">
                <div className="text-left">
                  <div className="text-xl font-semibold">فاتورة #{selectedInvoice.invoiceNumber || selectedInvoice.id}</div>
                  <div className="text-sm text-gray-600">
                    <div>التاريخ: {selectedInvoice.invoiceDate ? new Date(selectedInvoice.invoiceDate).toLocaleDateString('ar-EG') : '-'}</div>
                    <div>العميل: {selectedInvoice.customerName}</div>
                  </div>
                </div>
              </div>

              {/* Invoice Items */}
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-right">رقم الفاتورة (ID)</th>
                      <th className="px-4 py-2 text-right">التاريخ</th>
                      <th className="px-4 py-2 text-right">اسم العميل</th>
                      <th className="px-4 py-2 text-right">كود العميل</th>
                      <th className="px-4 py-2 text-right">كود الصنف</th>
                      <th className="px-4 py-2 text-right">الكمية</th>
                      <th className="px-4 py-2 text-right">اسم المندوب</th>
                      <th className="px-4 py-2 text-right">اسم الصنف</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedInvoice.items?.map((item, index) => (
                      <tr key={index} className="border-t">
                        <td className="px-4 py-2">{item.invoiceNumber || '-'}</td>
                        <td className="px-4 py-2">
                          {item.date ? 
                            new Date(item.date).toLocaleDateString('ar-EG') : 
                            selectedInvoice.invoiceDate ? 
                            new Date(selectedInvoice.invoiceDate).toLocaleDateString('ar-EG') : 
                            '-'
                          }
                        </td>
                        <td className="px-4 py-2">{item.customerName || selectedInvoice.customerName || '-'}</td>
                        <td className="px-4 py-2">{item.customerCode || selectedInvoice.customerCode || '-'}</td>
                        <td className="px-4 py-2">{item.itemCode || item.item || '-'}</td>
                        <td className="px-4 py-2">{item.quantity || '-'}</td>
                        <td className="px-4 py-2">{item.carType || selectedInvoice.carType || '-'}</td>
                        <td className="px-4 py-2">{item.itemName || item.description || item.item || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>



              {/* Actions */}
              <div className="flex justify-end items-center pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => downloadInvoice(selectedInvoice)}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  تحميل الفاتورة
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
}

export default Invoices;
