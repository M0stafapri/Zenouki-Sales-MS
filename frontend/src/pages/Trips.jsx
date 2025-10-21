import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Calendar, Grid, Plus, FileDown } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import TripsView from "@/features/trips/components/TripsView";
import TripsCalendarView from "@/features/trips/components/TripsCalendarView";
import { cn } from "@/lib/utils";
import { tripTypes } from "@/features/trips/utils";
import * as XLSX from 'xlsx';
import { tripAPI, supplierAPI } from "@/api";

function Trips() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [userData, setUserData] = useState(null);
  const [filteredTrips, setFilteredTrips] = useState([]);
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'calendar'
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [displayedTripsCount, setDisplayedTripsCount] = useState(0);
  const { toast } = useToast();

  // Function to format date as YYYY-MM-DD
  const formatDate = (dateString) => {
    if (!dateString) return '';
    
    // If it's already a date string in YYYY-MM-DD format, return as is
    if (typeof dateString === 'string' && dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return dateString;
    }
    
    // If it's a full ISO date string, extract the date part
    if (typeof dateString === 'string' && dateString.includes('T')) {
      return dateString.slice(0, 10);
    }
    
    // If it's a Date object, format it
    if (dateString instanceof Date) {
      return dateString.toISOString().slice(0, 10);
    }
    
    // For any other format, try to create a Date and format it
    try {
      const date = new Date(dateString);
      if (!isNaN(date.getTime())) {
        return date.toISOString().slice(0, 10);
      }
    } catch (error) {
      console.error('Error formatting date:', dateString, error);
    }
    
    return '';
  };

  // Helper to get supplier name from suppliers array
  const getSupplierName = (supplierIdOrObj, suppliersArr) => {
    if (!supplierIdOrObj) return '';
    if (typeof supplierIdOrObj === 'object' && supplierIdOrObj.name) return supplierIdOrObj.name;
    const found = suppliersArr.find(s => String(s.id) === String(supplierIdOrObj) || String(s._id) === String(supplierIdOrObj));
    return found?.name || '';
  };

  // Function to transform backend trip data to frontend format (without supplierName)
  const transformTripData = (backendTrips) => {
    return backendTrips.map(trip => ({
      id: trip.id || trip._id,
      tripNumber: trip.tripNumber,
      customerName: trip.customerName,
      customerPhone: trip.customerPhone,
      customerWhatsApp: trip.customerWhatsApp,
      date: formatDate(trip.tripDate),
      type: trip.tripType,
      route: trip.path,
      commercialPrice: trip.commercialPrice,
      tripPrice: trip.tripPrice || trip.commercialPrice,
      paidAmount: trip.paidAmount,
      collection: trip.collection,
      commission: trip.commission,
      supplier: trip.supplier?.id || trip.supplier,
      vehicleType: trip.carType,
      driverName: trip.driverName,
      driverPhone: trip.driverPhone,
      employee: trip.assignedEmployee?.name || trip.assignedEmployee,
      status: trip.tripStatus || 'قيد التنفيذ',
      isSettled: trip.isSettled,
      quantity: trip.quantity || 1,
      paymentProof: trip.paymentProof,
      createdAt: trip.createdAt,
      updatedAt: trip.updatedAt
    }));
  };

  // State to hold backend trips before transformation
  const [backendTrips, setBackendTrips] = useState([]);

  // Function to load trips from backend
  const loadTripsFromBackend = async () => {
    console.log('🔄 loadTripsFromBackend called');
    try {
      const response = await tripAPI.getTrips();
      const tripsRaw = response?.data?.trips || response || [];
      console.log('🔄 Raw trips from backend:', tripsRaw);
      setBackendTrips(tripsRaw);
      // Debug log
      console.log('Fetched trips from backend:', tripsRaw);
      console.log('Response structure:', response);
    } catch (error) {
      console.error('Error loading trips or user data:', error);
      setFilteredTrips([]);
    }
  };

  // Load user data and filter trips
  useEffect(() => {
    loadTripsFromBackend();
  }, []);

  // Fetch suppliers from backend
  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const suppliersData = await supplierAPI.getAllSuppliers();
        setSuppliers(suppliersData?.data?.suppliers || []);
      } catch (error) {
        console.error('Error fetching suppliers:', error);
      }
    };
    
    fetchSuppliers();
  }, []);

  // Transform trips after both suppliers and backendTrips are loaded
  useEffect(() => {
    console.log('🔄 Transformation effect triggered');
    console.log('🔄 backendTrips length:', backendTrips.length);
    console.log('🔄 suppliers length:', suppliers.length);
    
    if (backendTrips.length > 0) {
      const transformedTrips = transformTripData(backendTrips).map(trip => ({
        ...trip,
        supplierName: getSupplierName(trip.supplier, suppliers)
      }));
      console.log('🔄 Transformed trips:', transformedTrips);
      setTrips(transformedTrips);
      const storedUserData = localStorage.getItem('userData');
      if (storedUserData) {
        const parsedUserData = JSON.parse(storedUserData);
        setUserData(parsedUserData);
        setFilteredTrips(transformedTrips);
      } else {
        setFilteredTrips(transformedTrips);
      }
    }
  }, [backendTrips, suppliers]);

  useEffect(() => {
    // Debug log for filtered trips
    console.log('Filtered trips for display:', filteredTrips);
  }, [filteredTrips]);

  // Function to export trips to Excel
  const handleExportToExcel = () => {
    try {
      // Create the worksheet data
      const worksheetData = filteredTrips.map(trip => ({
        'رقم الرحلة': trip.tripNumber,
        'النوع': tripTypes.find(t => t.id === trip.type)?.name || '',
        'التاريخ': trip.date,
        'المسار': trip.route,
        'الكمية': trip.quantity || 1,
        'السعر التجاري': trip.commercialPrice,
        'سعر الرحلة': trip.tripPrice,
        'المبلغ المدفوع': trip.paidAmount,
        'التحصيل': trip.collection,
        'العمولة': trip.commission,
        'الصنف': getSupplierName(trip.supplier, suppliers),
        'الحالة': trip.status === 'completed' || trip.status === 'مكتملة' ? 'مكتملة' : trip.status === 'active' || trip.status === 'قيد التنفيذ' ? 'قيد التنفيذ' : trip.status === 'cancelled' || trip.status === 'ملغاة' ? 'ملغاة' : trip.status,
        'تمت التسوية': trip.isSettled ? 'نعم' : 'لا'
      }));

      // Convert worksheet data to Excel file
      const worksheet = XLSX.utils.json_to_sheet(worksheetData, { skipHeader: false });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Trips");
      
      // Generate Excel file
      XLSX.writeFile(workbook, `trips-${new Date().toISOString().split('T')[0]}.xlsx`);

      toast({
        title: "تم التصدير بنجاح",
        description: `تم تصدير ${worksheetData.length} رحلة إلى ملف Excel`,
      });
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast({
        title: "خطأ في التصدير",
        description: "حدث خطأ أثناء تصدير البيانات",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">
            جميع الرحلات
            <span className="text-gray-500 mr-2">({displayedTripsCount})</span>
          </h1>
          <div className="flex items-center gap-2 bg-white rounded-lg p-1 shadow-sm border">
            <Button 
              variant="ghost" 
              size="sm"
              className={cn(
                "flex items-center gap-1",
                viewMode === 'table' && "bg-primary text-white"
              )}
              onClick={() => setViewMode('table')}
            >
              <Grid className="h-4 w-4" />
              <span>جدول</span>
            </Button>
            <Button 
              variant="ghost" 
              size="sm"
              className={cn(
                "flex items-center gap-1",
                viewMode === 'calendar' && "bg-primary text-white"
              )}
              onClick={() => setViewMode('calendar')}
            >
              <Calendar className="h-4 w-4" />
              <span>تقويم</span>
            </Button>
          </div>
        </div>
        <div className="flex gap-2">
          <Button 
            className="flex items-center gap-2" 
            onClick={() => setIsDialogOpen(true)}
          >
            <Plus className="h-5 w-5" />
            إضافة رحلة جديدة
          </Button>
          <Button 
            variant="outline"
            className="flex items-center gap-2" 
            onClick={handleExportToExcel}
          >
            <FileDown className="h-5 w-5" />
            تصدير كملف Excel
          </Button>
        </div>
      </div>

      {viewMode === 'table' ? (
        <TripsView
          trips={filteredTrips}
          emptyMessage="لا يوجد رحلات"
          filterStatus={null}
          showTitle={false}
          isDialogOpen={isDialogOpen}
          setIsDialogOpen={setIsDialogOpen}
          onTripsCountChange={setDisplayedTripsCount}
          onTripCreated={loadTripsFromBackend}
          suppliers={suppliers}
          refreshTrips={loadTripsFromBackend}
        />
      ) : (
        <TripsCalendarView 
          trips={filteredTrips} 
          suppliers={suppliers} 
          isDialogOpen={isDialogOpen}
          setIsDialogOpen={setIsDialogOpen}
          onTripCreated={loadTripsFromBackend}
          refreshTrips={loadTripsFromBackend}
          onTripDeleted={loadTripsFromBackend}
        />
      )}
    </div>
  );
}

export default Trips;
