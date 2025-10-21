import React, { useState, useEffect } from "react";
import { Plus, Trash2, CheckCircle2, XCircle, AlertTriangle, FileDown } from "lucide-react";
import { useNotifications } from "@/context/NotificationsContext";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";

import { TripTable } from "./TripTable";
import { TripForm } from "./TripForm";
import { TripDetailsDialog } from "./TripDetailsDialog";
import { DeleteTripDialog } from "./DeleteTripDialog";
import { SettlementDialog } from "./SettlementDialog";
import { TripFilters } from "./TripFilters";
import { generateTripNumber, filterTripsByDate, sortTrips, tripTypes } from "../utils";

import * as XLSX from 'xlsx';
import { tripAPI, employeeAPI, customerAPI } from "@/api";
import { supplierAPI } from "@/api";

// Lista de tipos de vehículos (misma que en la página de proveedores y formulario de viajes)
const vehicleTypes = [
  { id: "h1", name: "H1" },
  { id: "hiace", name: "هايس" },
  { id: "coaster", name: "كوستر" },
  { id: "bus28", name: "باص 28" },
  { id: "bus33", name: "باص 33" },
  { id: "mcv500", name: "مرسيدس MCV500" },
  { id: "mcv600", name: "مرسيدس MCV600" },
  { id: "wedding", name: "زفة" },
  { id: "elantra", name: "النترا" },
  { id: "tucson", name: "توسان" },
  { id: "sportage", name: "سبورتاج" },
  { id: "mg", name: "ام جي" },
];

function TripsView({ title, trips, emptyMessage, filterStatus, showTitle = true, isDialogOpen: propIsDialogOpen, setIsDialogOpen: propSetIsDialogOpen, onTripsCountChange, onTripCreated, refreshTrips }) {
  // No longer use localStorage for trips; always use the trips prop from parent
  const [suppliers, setSuppliers] = React.useState([]);
  const [employees, setEmployees] = React.useState([]);
  const [customers, setCustomers] = React.useState([]);
  const { notifyTripCompletion } = useNotifications();
  
  // Add local state for dialog if not provided as prop
  const [localIsDialogOpen, setLocalIsDialogOpen] = React.useState(false);
  const isDialogOpen = propIsDialogOpen !== undefined ? propIsDialogOpen : localIsDialogOpen;
  const setIsDialogOpen = propSetIsDialogOpen || setLocalIsDialogOpen;
  
  // Always use the trips prop for displayTrips
  const displayTrips = trips || [];
  
  // استخراج بيانات المستخدم الحالي من localStorage
  const [userData, setUserData] = useState(null);
  
  // Cargar datos del usuario al inicio
  React.useEffect(() => {
    try {
      const storedUserData = localStorage.getItem('userData');
      if (storedUserData) {
        setUserData(JSON.parse(storedUserData));
      }
    } catch (error) {
      console.error('خطأ في قراءة بيانات المستخدم:', error);
    }
  }, []);

  // Fetch employees and customers from backend
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const [employeesData, customersData] = await Promise.all([
          employeeAPI.getAllEmployees(),
          customerAPI.getAllCustomers()
        ]);
        
        setEmployees(employeesData?.data?.employees || []);
        setCustomers(customersData?.data?.customers || []);
      } catch (error) {
        console.error('Error fetching employees or customers:', error);
      }
    };
    
    fetchData();
  }, []);
  
  // Get toast function at the component level (not inside a hook or effect)
  const { toast } = useToast();
  

  const [searchTerm, setSearchTerm] = React.useState("");
  const [dateFilter, setDateFilter] = React.useState("currentMonth");
  const [customDate, setCustomDate] = React.useState("");
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const [selectedSuppliers, setSelectedSuppliers] = React.useState([]);
  const [selectedEmployees, setSelectedEmployees] = React.useState([]);
  const [settlementStatus, setSettlementStatus] = React.useState("all");
  const [sortField, setSortField] = React.useState("date");
  const [sortDirection, setSortDirection] = React.useState("desc");
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isSettlementDialogOpen, setIsSettlementDialogOpen] = React.useState(false);
  const [currentTrip, setCurrentTrip] = React.useState(null);
  const [selectedTrip, setSelectedTrip] = React.useState(null);
  const [tripToDelete, setTripToDelete] = React.useState(null);
  const [tripToSettle, setTripToSettle] = React.useState(null);
  const [selectedSupplierVehicles, setSelectedSupplierVehicles] = React.useState([]);
  const [selectedTrips, setSelectedTrips] = React.useState([]);
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = React.useState(false);
  const [isBulkSettlementDialogOpen, setIsBulkSettlementDialogOpen] = React.useState(false);
  const [bulkSettlementAction, setBulkSettlementAction] = React.useState(null); // 'settled' or 'unsettled'
  const [isBulkStatusDialogOpen, setIsBulkStatusDialogOpen] = React.useState(false);
  const [isStatusChangeDialogOpen, setIsStatusChangeDialogOpen] = React.useState(false);
  const [tripStatusData, setTripStatusData] = React.useState(null);
  const [invoices, setInvoices] = React.useState([]);

  const [formData, setFormData] = React.useState({
    tripNumber: "",
    type: "",
    date: "",
    customerName: "",
    customerPhone: "",
    customerWhatsApp: "",
    route: "",
    commercialPrice: "",
    tripPrice: "",
    paidAmount: "",
    collection: "",
    commission: "",
    supplier: "",
    vehicleType: "",
    driverName: "",
    driverPhone: "",
    paymentProof: "",
    quantity: 1,
    baseCommercialPrice: "",
    baseTripPrice: "",
    isSettled: false
  });

  const filteredTrips = React.useMemo(() => {
    // Filtrar las rutas según التاريخ الرحلة هو اليوم أو المستقبل
    let filtered = displayTrips; // Usar los viajes que se muestran en esta vista
    
    // Si المستخدم لديه دور "موظف" (الموظف), عرض فقط طرقه الخاصة
    if (userData?.role === "employee") {
      filtered = filtered.filter(trip => trip.employee === userData.name);
    }

    if (searchTerm) {
      filtered = filtered.filter((trip) =>
        trip.tripNumber?.toString().includes(searchTerm) ||
        trip.route?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        trip.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        trip.customerPhone?.includes(searchTerm)
      );
    }

    filtered = filterTripsByDate(filtered, dateFilter, customDate, startDate, endDate);

    // Filter by multiple suppliers
    if (selectedSuppliers.length > 0) {
      filtered = filtered.filter(trip => selectedSuppliers.includes(trip.supplier));
    }
    
    // Filter by multiple employees
    if (selectedEmployees.length > 0) {
      filtered = filtered.filter(trip => selectedEmployees.includes(trip.employee));
    }

    // Filter by settlement status
    if (settlementStatus !== "all") {
      if (settlementStatus === "settled") {
        filtered = filtered.filter(trip => trip.isSettled === true);
      } else if (settlementStatus === "unsettled") {
        filtered = filtered.filter(trip => trip.isSettled === false);
      }
    }

    return sortTrips(filtered, sortField, sortDirection);
  }, [displayTrips, userData, searchTerm, dateFilter, customDate, startDate, endDate, selectedSuppliers, selectedEmployees, settlementStatus, sortField, sortDirection]);

  // Send filtered trips count to parent component
  React.useEffect(() => {
    if (onTripsCountChange) {
      onTripsCountChange(filteredTrips.length);
    }
  }, [filteredTrips.length, onTripsCountChange]);

  const handleViewDetails = (trip) => {
    setSelectedTrip(trip);
    setIsDetailsDialogOpen(true);
  };

  const handleEdit = (trip) => {
    setCurrentTrip(trip);
    
          // Map backend field names to frontend field names
      const mappedTripData = {
        ...trip,
        // Map backend fields to frontend form fields
        date: trip.tripDate || trip.date,
        type: trip.tripType || trip.type,
        route: trip.path || trip.route,
        vehicleType: trip.carType || trip.vehicleType,
        // Keep other fields as they are
        customerName: trip.customerName,
        customerPhone: trip.customerPhone,
        customerWhatsApp: trip.customerWhatsApp,
        commercialPrice: trip.commercialPrice,
        tripPrice: trip.tripPrice,
        paidAmount: trip.paidAmount,
        collection: trip.collection,
        commission: trip.commission,
        quantity: trip.quantity || 1,
        supplier: trip.supplier?.id || trip.supplier?._id || trip.supplier,
        driverName: trip.driverName,
        driverPhone: trip.driverPhone,
        paymentProof: trip.paymentProof,
        isSettled: trip.isSettled || false,
        status: trip.tripStatus || trip.status,
        // Add base prices for calculations
        baseCommercialPrice: trip.baseCommercialPrice || trip.commercialPrice,
        baseTripPrice: trip.baseTripPrice || trip.tripPrice,
      };
    
    setFormData(mappedTripData);
    if (setIsDialogOpen) {
      setIsDialogOpen(true);
    }
  };

  const handleDelete = (trip) => {
    setTripToDelete(trip);
    setIsDeleteDialogOpen(true);
  };

  const handleGenerateInvoice = (trip) => {
    // Check if trip is cancelled
    if (trip.status === "cancelled") {
      toast({
        title: "لا يمكن إنشاء فاتورة",
        description: "لا يمكن إنشاء فاتورة للرحلات الملغاة",
        variant: "destructive"
      });
      return;
    }

    // Check if invoice already exists for this trip
    const existingInvoice = invoices.find(inv => inv.tripDetails?.tripNumber === trip.tripNumber);
    if (existingInvoice) {
      toast({
        title: "يوجد فاتورة للرحلة من قبل",
        description: `الفاتورة رقم ${existingInvoice.id} تم إنشاؤها مسبقاً لهذه الرحلة`,
        variant: "destructive"
      });
      return;
    }

    // Create invoice data from trip
    const today = new Date().toISOString().split('T')[0];
    const tripPrice = Number(trip.tripPrice);
    const paidAmount = Number(trip.paidAmount || 0);
    const remainingAmount = tripPrice - paidAmount;

    // Determine invoice status automatically
    let status;
    if (paidAmount === 0) {
      status = "معلق";
    } else if (paidAmount < tripPrice) {
      status = "معلق";
    } else {
      status = "مدفوع";
    }

    const invoice = {
      id: trip.tripNumber,
      customerName: trip.customerName,
      date: today, // Use today's date
      items: [{
        item: tripTypes.find(t => t.id === trip.type)?.name || trip.type,
        date: trip.date,
        description: trip.route,
        unitPrice: tripPrice / (trip.quantity || 1),
        quantity: trip.quantity || 1,
        total: tripPrice
      }],
      totalAmount: tripPrice,
      paidAmount: paidAmount,
      remainingAmount: remainingAmount,
      status: status, // Add status field
      tripDetails: trip // Store the full trip details
    };

    try {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.onload = () => {
        const invoiceContent = `
          <div id="invoice" style="
            width: 794px;
            height: 1123px;
            margin: auto;
            padding: 40px;
            position: relative;
            box-sizing: border-box;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            direction: rtl;
          ">
            <!-- Background Logo -->
            <div style="
              position: absolute;
              top: 50%;
              left: 50%;
              transform: translate(-50%, -50%);
              width: 80%;
              height: 80%;
              background: url('/src/assets/img/logo.png') no-repeat center;
              background-size: contain;
              opacity: 0.05;
              z-index: -1;
            "></div>

            <!-- Header Section -->
            <div style="
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 40px;
            ">
              <!-- Logo on the right -->
              <img src="/src/assets/img/logo.png" alt="Logo" style="
                width: 120px;
                height: auto;
              ">
              
              <!-- Title on the left -->
              <div style="
                font-size: 36px;
                font-weight: bold;
                color: #1a1a1a;
              ">فاتورة</div>
            </div>

            <!-- Company Info -->

            <!-- Invoice Details -->
            <div style="
              margin-top: 30px;
              font-size: 14px;
              color: #333;
              position: relative;
              height: 80px;
            ">
              <!-- Right side - Invoice To -->
              <div style="
                position: absolute;
                right: 0;
                top: 0;
              ">
                <span style="font-weight: bold;">فاتورة لـ</span>
                <span style="margin-right: 8px;">${invoice.customerName}</span>
              </div>

              <!-- Left side - Invoice Number and Date -->
              <div style="
                position: absolute;
                left: 0;
                top: 0;
              ">
                <div style="margin-bottom: 4px;">
                  <span style="font-weight: bold;">رقم الفاتورة</span>
                  <span style="margin-right: 8px;">${invoice.id}</span>
                </div>
                <div>
                  <span style="font-weight: bold;">تاريخ الفاتورة</span>
                  <span style="margin-right: 8px;">${invoice.date}</span>
                </div>
              </div>
            </div>

            <!-- Items Table -->
            <table style="
              width: 100%;
              border-collapse: collapse;
              margin-top: 30px;
              font-size: 14px;
              table-layout: fixed;
            ">
              <thead>
                <tr>
                  <th style="
                    width: 15%;
                    border: 0.5px solid #e5e5e5;
                    padding: 8px 10px;
                    background-color: #f2f2f2;
                    font-weight: bold;
                    text-align: right;
                  ">البند</th>
                  <th style="
                    width: 15%;
                    border: 0.5px solid #e5e5e5;
                    padding: 8px 10px;
                    background-color: #f2f2f2;
                    font-weight: bold;
                    text-align: right;
                  ">التاريخ</th>
                  <th style="
                    width: 30%;
                    border: 0.5px solid #e5e5e5;
                    padding: 8px 10px;
                    background-color: #f2f2f2;
                    font-weight: bold;
                    text-align: right;
                  ">الوصف</th>
                  <th style="
                    width: 15%;
                    border: 0.5px solid #e5e5e5;
                    padding: 8px 10px;
                    background-color: #f2f2f2;
                    font-weight: bold;
                    text-align: right;
                  ">سعر الوحدة</th>
                  <th style="
                    width: 10%;
                    border: 0.5px solid #e5e5e5;
                    padding: 8px 10px;
                    background-color: #f2f2f2;
                    font-weight: bold;
                    text-align: right;
                  ">الكمية</th>
                  <th style="
                    width: 15%;
                    border: 0.5px solid #e5e5e5;
                    padding: 8px 10px;
                    background-color: #f2f2f2;
                    font-weight: bold;
                    text-align: right;
                  ">المجموع</th>
                </tr>
              </thead>
              <tbody>
                ${invoice.items?.map(item => `
                  <tr>
                    <td style="
                      border: 0.5px solid #e5e5e5;
                      padding: 12px 15px;
                      background-color: #fbfbfb;
                      vertical-align: top;
                      text-align: right;
                    ">${item.item || '-'}</td>
                    <td style="
                      border: 0.5px solid #e5e5e5;
                      padding: 12px 15px;
                      background-color: #fbfbfb;
                      vertical-align: top;
                      text-align: right;
                    ">${item.date || '-'}</td>
                    <td style="
                      border: 0.5px solid #e5e5e5;
                      padding: 12px 15px;
                      background-color: #fbfbfb;
                      vertical-align: top;
                      text-align: right;
                    ">${item.description || '-'}</td>
                    <td style="
                      border: 0.5px solid #e5e5e5;
                      padding: 12px 15px;
                      background-color: #fbfbfb;
                      vertical-align: top;
                      text-align: right;
                    ">${item.unitPrice?.toFixed(2) || '0.00'}</td>
                    <td style="
                      border: 0.5px solid #e5e5e5;
                      padding: 12px 15px;
                      background-color: #fbfbfb;
                      vertical-align: top;
                      text-align: right;
                    ">${item.quantity}</td>
                    <td style="
                      border: 0.5px solid #e5e5e5;
                      padding: 12px 15px;
                      background-color: #fbfbfb;
                      vertical-align: top;
                      text-align: right;
                    ">${item.total?.toFixed(2) || '0.00'}</td>
                  </tr>
                `).join('') || ''}
              </tbody>
            </table>


            <!-- Notes Section -->
            <div style="
              margin-top: 40px;
              padding-top: 20px;
              border-top: 1px solid #eee;
              color: #dc2626;
              font-weight: bold;
              font-size: 14px;
              line-height: 1.8;
            ">
              <p>- يتم توفير سيارات بديلة علي الفور من نفس النوع المذكور اعلاه، وذلك في حالة تعطل السيارة او توقفها عن العمل</p>
              <p>- قد تتغير الأسعار في حالة زيادة اسعار الوقود</p>
            </div>
          </div>
        `;

        // Create a temporary container for the invoice
        const container = document.createElement('div');
        container.innerHTML = invoiceContent;
        document.body.appendChild(container);

        // Configure html2pdf options
        const opt = {
          margin: 0,
          filename: `invoice-${invoice.id}.pdf`,
          image: { type: 'jpeg', quality: 1 },
          html2canvas: { 
            scale: 2,
            useCORS: true,
            letterRendering: true
          },
          jsPDF: { 
            unit: 'px', 
            format: [794, 1123],
            orientation: 'portrait'
          }
        };

        // Generate PDF
        window.html2pdf().from(container).set(opt).save()
          .then(() => {
            document.body.removeChild(container);
            document.body.removeChild(script);

            // Add invoice to invoices list
            setInvoices(prev => [invoice, ...prev]);

            toast({
              title: "تم تحميل الفاتورة",
              description: "تم تحميل الفاتورة بصيغة PDF بنجاح وإضافتها إلى سجل الفواتير"
            });
          })
          .catch(error => {
            document.body.removeChild(container);
            document.body.removeChild(script);
            console.error('Error generating PDF:', error);
            toast({
              title: "خطأ في تحميل الفاتورة",
              description: "حدث خطأ أثناء إنشاء ملف PDF",
              variant: "destructive"
            });
          });
      };

      script.onerror = () => {
        toast({
          title: "خطأ في تحميل المكتبة",
          description: "حدث خطأ أثناء تحميل مكتبة إنشاء PDF",
          variant: "destructive"
        });
      };

      document.body.appendChild(script);
    } catch (error) {
      let errorMsg = 'حدث خطأ أثناء محاولة حفظ الرحلة';
      if (typeof error === 'object' && error !== null) {
        errorMsg = JSON.stringify(error, null, 2);
      } else {
        errorMsg = String(error);
      }
      console.error('خطأ في حفظ الرحلة (تفاصيل):', error);
      toast({
        title: "خطأ في حفظ الرحلة",
        description: errorMsg,
        variant: "destructive"
      });
    }
  };

  const handleSettlement = async (trip, skipDialog = false) => {
    if (skipDialog) {
      if (trip.status === "cancelled" && !trip.isSettled) {
        toast({
          title: "لا يمكن إلغاء تسوية الرحلات الملغاة",
          description: "الرحلات الملغاة يجب أن تكون مسواة دائمًا",
          variant: "destructive"
        });
        return;
      }
      try {
        await tripAPI.updateTrip(trip.id, { isSettled: trip.isSettled });
        toast({
          title: trip.isSettled ? "تم تسوية الرحلة بنجاح" : "تم إلغاء تسوية الرحلة",
        });
        if (refreshTrips) refreshTrips();
      } catch (error) {
        toast({
          title: "خطأ",
          description: "تعذر تحديث حالة التسوية",
          variant: "destructive"
        });
      }
    } else {
      setTripToSettle(trip);
      setIsSettlementDialogOpen(true);
    }
  };

  // Función para verificar si التاريخ الرحلة هو اليوم أو المستقبل
  const isTripTodayOrFuture = (tripDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Resetear a 00:00:00 para comparar solo fechas
    
    const tripDateObj = new Date(tripDate);
    tripDateObj.setHours(0, 0, 0, 0);
    
    return tripDateObj >= today;
  };

  // Función para تحديث حالات التلقائي بناءً على التواريخ
  const updateTripStatusesBasedOnDate = () => {
    const updatedAllTrips = displayTrips.map(trip => {
      // No cambiar viajes ملغاة
      if (trip.status === "cancelled") return trip;
      
      const isInFuture = isTripTodayOrFuture(trip.date);
      // If the trip is today or future → active status
      // If the trip is past → completed status
      const newStatus = isInFuture ? "active" : "completed";
      
      // Only update if the current status is different
      if (trip.status !== newStatus) {
        return { ...trip, status: newStatus };
      }
      return trip;
    });
    
    // Update only if there are changes
    if (JSON.stringify(updatedAllTrips) !== JSON.stringify(displayTrips)) {
      // setAllTrips(updatedAllTrips); // This line is removed as per the edit hint
      
      // Update displayed trips if needed
      const updatedDisplayTrips = displayTrips.map(trip => {
        if (trip.status === "cancelled") return trip;
        
        const isInFuture = isTripTodayOrFuture(trip.date);
        const newStatus = isInFuture ? "active" : "completed";
        
        if (trip.status !== newStatus) {
          return { ...trip, status: newStatus };
        }
        return trip;
      });
      
      // setDisplayTrips(updatedDisplayTrips); // This line is removed as per the edit hint
    }
  };
  
  // Efecto لتحديث الحالات عند تحميل أو عند تغيير التواريخ
  React.useEffect(() => {
    updateTripStatusesBasedOnDate();
    // Implement periodic update (every day at 00:00)
    const intervalId = setInterval(() => {
      const now = new Date();
      // Check if it's midnight (00:00)
      if (now.getHours() === 0 && now.getMinutes() === 0) {
        updateTripStatusesBasedOnDate();
      }
    }, 60000); // Check every minute
    
    return () => clearInterval(intervalId);
  }, []); // Run only once on mount

  // Send notification to admins and managers
  const notifyManagersAndAdmins = (notification) => {
    try {
      console.log('Starting to send notifications to managers and admins');

      // Get local users list
      const localUsers = JSON.parse(localStorage.getItem('localUsers') || '[]');
      
      // Get managers and admins usernames
      const managersAndAdmins = localUsers.filter(user => 
        user.role === "manager" || user.role === "admin"
      );

      if (!managersAndAdmins.length) {
        console.log('No managers or admins found');
        return;
      }

      // Get usernames of managers and admins
      const managerUsernames = managersAndAdmins.map(user => user.username);
      console.log('Manager and admin usernames:', managerUsernames);

      // Create notification data
      const notificationData = {
        ...notification,
        forRoles: ["manager", "admin"], // Send to all managers and admins by role
        timestamp: new Date().toISOString(),
        read: false
      };

      console.log('Notification data before sending:', notificationData);
      
      // Send notification
      // Assuming addNotification is available from NotificationsContext or similar
      // For now, we'll just log it to the console as per original code
      console.log('Notification sent successfully (simulated)');
    } catch (error) {
      console.error('Error sending notification to managers and admins:', error);
    }
  };

  const handleStatusChange = (trip, newStatus) => {
    const updatedTrip = { ...trip, status: newStatus };
    // const updatedTrips = allTrips.map(t => t.id === trip.id ? updatedTrip : t); // This line is removed as per the edit hint
    // setAllTrips(updatedTrips); // This line is removed as per the edit hint
    
    // If the trip is completed, send a notification
    if (newStatus === "completed") {
      // Find customer name for the trip
      const customerName = trip.customer ? customers.find(c => c.id === trip.customer)?.name : null;
      
      // Get employee name for the trip
      const employeeName = trip.employee;
      
      // Send notification only to the employee responsible for the trip
      if (employeeName) {
        notifyTripCompletion(trip.tripNumber || trip.id, customerName, employeeName);
      }
    }
    
    toast({
      title: "تم تغيير حالة الرحلة",
    });

    // إرسال إشعار للمدراء والمسؤولين
    const statusTranslations = {
      active: "قيد التنفيذ",
      completed: "مكتملة",
      cancelled: "ملغاة"
    };
    const translatedStatus = statusTranslations[newStatus] || newStatus;

    notifyManagersAndAdmins({
          type: 'trip-status-changed',
          title: `تم تغيير حالة رحلة إلى ${translatedStatus}`,
          message: `قام الموظف ${userData?.name || 'المسؤول'} بتغيير حالة الرحلة رقم ${trip.tripNumber} إلى ${translatedStatus}.`,
          path: `/trips?tripId=${trip.id}`,
          icon: newStatus === 'completed' ? 'CheckCircle2' : newStatus === 'cancelled' ? 'XCircle' : 'Clock',
          color: newStatus === 'completed' ? 'green' : newStatus === 'cancelled' ? 'red' : 'blue'
    });
  };

  const handleCopyBooking = (trip) => {
    // Get trip type name
    const tripTypeName = tripTypes.find(t => t.id === trip.type)?.name || trip.type;
    
    // Get vehicle type name
    const vehicleTypeName = vehicleTypes.find(v => v.id === trip.vehicleType)?.name || trip.vehicleType;
    
    // Calculate due amount (collection amount)
    const tripPrice = parseFloat(trip.tripPrice) || 0;
    const paidAmount = parseFloat(trip.paidAmount) || 0;
    const collection = parseFloat(trip.collection) || 0;
    
    // Create booking message in the format specified by the user
    let message = `*تم تأكيد حجز رقم ${trip.tripNumber}*\n`;
    message += `> *بيانات التواصل*\n`;
    message += `* *الأسم:* أ/${trip.customerName}\n`;
    message += `* *الهاتف:* ${trip.customerPhone}\n`;
            message += `* *واتساب:* ${trip.customerWhatsApp || trip.customerPhone}\n\n`;
    
    message += `> *تفاصيل الحجز:*\n`;
    message += `* *التاريخ:* ${trip.date}\n`;
    message += `* *البيان:* ${tripTypeName}\n`;
    message += `* *نوع السيارة:* ${vehicleTypeName}\n`;
    message += `* *الكمية:* ${trip.quantity || '1'}\n`;
    message += `* *التحرك* :\n1. الساعة ${trip.route}\n`;
    message += `*دفع مع السائق: ${collection}ج.م*\n\n`;
    
    
    // Copy to clipboard
    navigator.clipboard.writeText(message);
    toast({
      title: "تم نسخ الرسالة بنجاح",
      description: "تم نسخ رسالة الحجز للواتساب بنجاح",
    });
  };

  const handleCopyDriver = (trip) => {
    // Create driver details message in the format specified by the user
    let message = `*بيانات السائق*\n`;
    message += `الأسم: ${trip.driverName || 'غير محدد'}\n`;
    message += `الهاتف: ${trip.driverPhone || 'غير محدد'}`;

    // Copy to clipboard
    navigator.clipboard.writeText(message);
    toast({
      title: "تم نسخ البيانات بنجاح",
      description: "تم نسخ بيانات السائق بنجاح",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
    // Validation for trip details
    if (!formData.type || !formData.date || !formData.route || !formData.tripPrice) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى ملء جميع الحقول الأساسية للرحلة (النوع، التاريخ، المسار، سعر الرحلة)",
        variant: "destructive"
      });
      return;
    }
    // Additional validation for commercial price if it is not zero
    if (parseFloat(formData.commercialPrice) !== 0 && !formData.commercialPrice) {
          toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال السعر التجاري أو التأكد من أنه صفر",
        variant: "destructive"
      });
      return;
    }
    // Validate that paid amount does not exceed trip price
    if (parseFloat(formData.paidAmount) > parseFloat(formData.tripPrice)) {
            toast({
        title: "خطأ في المبلغ المدفوع",
        description: "لا يمكن أن يكون المبلغ المدفوع أكبر من سعر الرحلة",
        variant: "destructive"
            });
      return;
          }
      const isNewTrip = !currentTrip;
      if (isNewTrip) {
        // Prepare data for backend
        // Find the selected car type object by id
        const selectedCarType = vehicleTypes?.find(ct => ct.id === formData.vehicleType);
        const tripPayload = {
          customerName: formData.customerName,
          customerPhone: formData.customerPhone,
          customerWhatsApp: formData.customerWhatsApp,
          tripDate: formData.date,
          tripType: formData.type, // Fix: tripType field name
          supplier: formData.supplier,
          path: formData.route,
          carType: selectedCarType ? selectedCarType.name : formData.vehicleType,
          commercialPrice: formData.commercialPrice,
          tripPrice: parseFloat(formData.tripPrice) || 0,
          paidAmount: formData.paidAmount,
          collection: parseFloat(formData.collection) || 0,
          quantity: formData.quantity || 1,
          commission: formData.commission || 0,
          driverName: formData.driverName,
          driverPhone: formData.driverPhone,
          isSettled: formData.isSettled || false,
          paymentProof: formData.paymentProof,
        };
        
        console.log('🔄 Creating trip with payload:', tripPayload);
        console.log('🔄 Form data commercialPrice:', formData.commercialPrice);
        console.log('🔄 Form data tripPrice:', formData.tripPrice);
        try {
          const response = await tripAPI.createTrip(tripPayload);
          const newTrip = response?.data?.trip;
          if (newTrip) {
            setIsDialogOpen(false);
            setCurrentTrip(null);
            setFormData({
              tripNumber: "",
              type: "",
              date: "",
              customerName: "",
              customerPhone: "",
              customerWhatsApp: "",
              route: "",
              commercialPrice: "",
              tripPrice: "",
              paidAmount: "",
              collection: "",
              commission: "",
              supplier: "",
              vehicleType: "",
              driverName: "",
              driverPhone: "",
              paymentProof: "",
              quantity: 1,
              baseCommercialPrice: "",
              baseTripPrice: "",
              isSettled: false
            });
            toast({
              title: "تم إضافة الرحلة",
              description: `تم إضافة الرحلة رقم ${newTrip.tripNumber} بنجاح.`,
            });
            notifyManagersAndAdmins({
              type: 'trip-added',
              title: "تم إضافة رحلة جديدة",
              message: `قام الموظف ${userData?.name || 'المسؤول'} بإضافة رحلة جديدة برقم ${newTrip.tripNumber}`,
              path: `/trips?tripId=${newTrip.id}`,
              icon: 'PlusCircle',
              color: 'green',
            });
            // Refresh trips from backend
            if (onTripCreated) {
              onTripCreated();
            }
          }
        } catch (error) {
          let errorMsg = 'حدث خطأ أثناء محاولة حفظ الرحلة';
          if (error && error.message) {
            errorMsg = error.message;
            // Try to parse JSON if possible
            try {
              const parsed = JSON.parse(error.message);
              if (parsed.message) errorMsg = parsed.message;
              else errorMsg = JSON.stringify(parsed, null, 2);
            } catch (e) {
              // Not JSON, keep as is
            }
          } else if (typeof error === 'object' && error !== null) {
            errorMsg = JSON.stringify(error, null, 2);
          } else {
            errorMsg = String(error);
          }
          console.error('خطأ في حفظ الرحلة (تفاصيل):', error);
          toast({
            title: "خطأ في حفظ الرحلة",
            description: errorMsg,
            variant: "destructive"
          });
        }
      } else {
        // Update existing trip - call backend API
        try {
          // Prepare data for backend update
          const selectedCarType = vehicleTypes?.find(ct => ct.id === formData.vehicleType);
          const updatePayload = {
            customerName: formData.customerName,
            customerPhone: formData.customerPhone,
            customerWhatsApp: formData.customerWhatsApp,
            tripDate: new Date(formData.date).toISOString(),
            tripType: formData.type,
            supplier: formData.supplier,
            path: formData.route,
            carType: selectedCarType ? selectedCarType.name : formData.vehicleType,
            commercialPrice: parseFloat(formData.commercialPrice) || 0,
            tripPrice: parseFloat(formData.tripPrice) || 0,
            paidAmount: parseFloat(formData.paidAmount) || 0,
            collection: parseFloat(formData.collection) || 0,
            quantity: parseInt(formData.quantity) || 1,
            commission: parseFloat(formData.commission) || 0,
            driverName: formData.driverName,
            driverPhone: formData.driverPhone,
            isSettled: formData.isSettled || false,
            tripStatus: formData.status || (formData.status === "cancelled" ? "ملغاة" : "قيد التنفيذ"),
            paymentProof: formData.paymentProof,
          };

          console.log('🔄 Updating trip with payload:', updatePayload);
          const response = await tripAPI.updateTrip(currentTrip.id, updatePayload);
          const updatedTrip = response?.data?.trip;
          
          if (updatedTrip) {
            setIsDialogOpen(false);
            setCurrentTrip(null);
            setFormData({
              tripNumber: "",
              type: "",
              date: "",
              customerName: "",
              customerPhone: "",
              customerWhatsApp: "",
              route: "",
              commercialPrice: "",
              tripPrice: "",
              paidAmount: "",
              collection: "",
              commission: "",
              supplier: "",
              vehicleType: "",
              driverName: "",
              driverPhone: "",
              paymentProof: "",
              quantity: 1,
              baseCommercialPrice: "",
              baseTripPrice: "",
              isSettled: false
            });
            
            toast({
              title: "تم تحديث الرحلة",
              description: `تم تحديث الرحلة رقم ${updatedTrip.tripNumber} بنجاح.`,
            });
            
            notifyManagersAndAdmins({
              type: 'trip-updated',
              title: "تم تعديل رحلة",
              message: `قام الموظف ${userData?.name || 'المسؤول'} بتعديل بيانات الرحلة رقم ${updatedTrip.tripNumber}`,
              path: `/trips?tripId=${updatedTrip.id}`,
              icon: 'Edit',
              color: 'blue'
            });
            
            // Refresh trips from backend
            if (refreshTrips) {
              refreshTrips();
            }
          }
        } catch (error) {
          let errorMsg = 'حدث خطأ أثناء محاولة تحديث الرحلة';
          if (error && error.message) {
            errorMsg = error.message;
            try {
              const parsed = JSON.parse(error.message);
              if (parsed.message) errorMsg = parsed.message;
              else errorMsg = JSON.stringify(parsed, null, 2);
            } catch (e) {
              // Not JSON, keep as is
            }
          } else if (typeof error === 'object' && error !== null) {
            errorMsg = JSON.stringify(error, null, 2);
          } else {
            errorMsg = String(error);
          }
          console.error('خطأ في تحديث الرحلة (تفاصيل):', error);
          toast({
            title: "خطأ في تحديث الرحلة",
            description: errorMsg,
            variant: "destructive"
          });
        }
      }
    } catch (error) {
      let errorMsg = 'حدث خطأ أثناء محاولة حفظ الرحلة';
      if (typeof error === 'object' && error !== null) {
        errorMsg = JSON.stringify(error, null, 2);
      } else {
        errorMsg = String(error);
      }
      console.error('خطأ في حفظ الرحلة (تفاصيل):', error);
      toast({
        title: "خطأ في حفظ الرحلة",
        description: errorMsg,
        variant: "destructive"
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!tripToDelete) return;
    
    try {
      // Call the backend API to delete the trip
      await tripAPI.deleteTrip(tripToDelete.id);
      
      // Show success message
      toast({
        title: "تم حذف الرحلة",
        description: `تم حذف الرحلة رقم ${tripToDelete.tripNumber} بنجاح`,
      });
      
      // Notify managers and admins
      notifyManagersAndAdmins({
        type: 'trip-deleted',
        title: "تم حذف رحلة",
        message: `قام الموظف ${userData?.name || 'المسؤول'} بحذف الرحلة رقم ${tripToDelete.tripNumber}`,
        path: `/trips`,
        icon: 'Trash2',
        color: 'red',
      });
      
      // Close the delete dialog
      setIsDeleteDialogOpen(false);
      setTripToDelete(null);
      
      // Refresh the trips list from backend
      if (refreshTrips) {
        refreshTrips();
      }
    } catch (error) {
      console.error('Error deleting trip:', error);
      toast({
        title: "خطأ في حذف الرحلة",
        description: "تعذر حذف الرحلة. يرجى المحاولة مرة أخرى.",
        variant: "destructive"
      });
    }
  };
  
  const handleSettlementConfirm = () => {
    if (tripToSettle) {
      // Don't allow changing settlement status to false if trip is cancelled
      if (tripToSettle.status === "cancelled" && tripToSettle.isSettled) {
        toast({
          title: "لا يمكن إلغاء تسوية الرحلات الملغاة",
          description: "الرحلات الملغاة يجب أن تكون مسواة دائمًا",
          variant: "destructive"
        });
        setTripToSettle(null);
        setIsSettlementDialogOpen(false);
        return;
      }
      
      // const updatedTrips = allTrips.map(trip =>  // This line is removed as per the edit hint
      //   trip.id === tripToSettle.id ? { ...trip, isSettled: !trip.isSettled } : trip
      // );
      // setAllTrips(updatedTrips); // This line is removed as per the edit hint
      
      // Update displayed trips if needed
      if (displayTrips.some(trip => trip.id === tripToSettle.id)) {
        // const updatedDisplayTrips = displayTrips.map(trip =>  // This line is removed as per the edit hint
        //   trip.id === tripToSettle.id ? { ...trip, isSettled: !trip.isSettled } : trip
        // );
        // setDisplayTrips(updatedDisplayTrips); // This line is removed as per the edit hint
      }
      
      setTripToSettle(null);
      setIsSettlementDialogOpen(false);
      toast({
        title: tripToSettle.isSettled ? "تم إلغاء تسوية الرحلة" : "تم تسوية الرحلة بنجاح",
      });
    }
  };

  // Handle bulk selection for checkboxes
  const handleSelectAllTrips = (checked) => {
    if (checked) {
      setSelectedTrips(filteredTrips.map(trip => trip.id));
    } else {
      setSelectedTrips([]);
    }
  };

  const handleSelectTrip = (tripId, checked, e) => {
    e.stopPropagation(); // Prevent row click event
    
    if (checked) {
      setSelectedTrips(prev => [...prev, tripId]);
    } else {
      setSelectedTrips(prev => prev.filter(id => id !== tripId));
    }
  };

  // Bulk actions handlers
  const handleBulkDelete = () => {
    setIsBulkDeleteDialogOpen(true);
  };

  const confirmBulkDelete = async () => {
    try {
      // Delete each selected trip from the backend
      const deletePromises = selectedTrips.map(tripId => {
        return tripAPI.deleteTrip(tripId);
      });

      await Promise.all(deletePromises);
      
      setSelectedTrips([]);
      setIsBulkDeleteDialogOpen(false);
      
      toast({
        title: "تم حذف الرحلات المحددة",
        description: `تم حذف ${selectedTrips.length} رحلة بنجاح`,
      });

      // Notify managers and admins
      notifyManagersAndAdmins({
        type: 'bulk-trip-deleted',
        title: "تم حذف رحلات متعددة",
        message: `قام الموظف ${userData?.name || 'المسؤول'} بحذف ${selectedTrips.length} رحلة`,
        path: `/trips`,
        icon: 'Trash2',
        color: 'red',
      });

      // Refresh trips from backend
      if (refreshTrips) {
        refreshTrips();
      }
    } catch (error) {
      console.error('Error deleting bulk trips:', error);
      toast({
        title: "خطأ في حذف الرحلات",
        description: "تعذر حذف بعض الرحلات، يرجى المحاولة مرة أخرى",
        variant: "destructive"
      });
    }
  };

  const handleBulkSettlement = (action) => {
    setBulkSettlementAction(action);
    setIsBulkSettlementDialogOpen(true);
  };

  const confirmBulkSettlement = async () => {
    const isSettled = bulkSettlementAction === 'settled';
    
    try {
      // If trying to unsettled trips, check if any are cancelled and can't be unsettled
      if (!isSettled) {
        const cancelledTrips = displayTrips.filter(trip => 
          selectedTrips.includes(trip.id) && trip.status === "cancelled"
        );
        
        if (cancelledTrips.length > 0) {
          toast({
            title: "لا يمكن إلغاء تسوية الرحلات الملغاة",
            description: `${cancelledTrips.length} من الرحلات المحددة هي رحلات ملغاة ولا يمكن إلغاء تسويتها`,
            variant: "destructive"
          });
          return;
        }
      }
      
      // Update each selected trip in the backend
      const updatePromises = selectedTrips.map(tripId => {
        const trip = displayTrips.find(t => t.id === tripId);
        if (trip) {
          return tripAPI.updateTrip(tripId, { isSettled });
        }
        return Promise.resolve();
      });

      await Promise.all(updatePromises);
      
      setSelectedTrips([]);
      setIsBulkSettlementDialogOpen(false);
      
      toast({
        title: isSettled ? "تم تسوية الرحلات المحددة" : "تم إلغاء تسوية الرحلات المحددة",
        description: `تم تعديل حالة ${selectedTrips.length} رحلة بنجاح`,
      });

      // Refresh trips from backend
      if (refreshTrips) {
        refreshTrips();
      }
    } catch (error) {
      console.error('Error updating bulk settlement status:', error);
      toast({
        title: "خطأ في تحديث حالة التسوية",
        description: "تعذر تحديث بعض الرحلات، يرجى المحاولة مرة أخرى",
        variant: "destructive"
      });
    }
  };

  const handleBulkStatusChange = () => {
    setIsBulkStatusDialogOpen(true);
  };

  const confirmBulkStatusChange = async () => {
    try {
      // Update each selected trip in the backend
      const updatePromises = selectedTrips.map(tripId => {
        const trip = displayTrips.find(t => t.id === tripId);
        if (trip) {
          return tripAPI.updateTrip(tripId, { 
            tripStatus: "ملغاة",
            isSettled: true 
          });
        }
        return Promise.resolve();
      });

      await Promise.all(updatePromises);
      
      setSelectedTrips([]);
      setIsBulkStatusDialogOpen(false);
      
      toast({
        title: "تم تغيير حالة الرحلات المحددة",
        description: `تم تعديل حالة ${selectedTrips.length} رحلة إلى 'ملغاة' بنجاح وتعيينها كمسواة تلقائيًا`,
      });

      // Refresh trips from backend
      if (refreshTrips) {
        refreshTrips();
      }
    } catch (error) {
      console.error('Error updating bulk trip status:', error);
      toast({
        title: "خطأ في تحديث حالة الرحلات",
        description: "تعذر تحديث بعض الرحلات، يرجى المحاولة مرة أخرى",
        variant: "destructive"
      });
    }
  };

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
        'الصنف': suppliers.find(s => s.id === Number(trip.supplier))?.name || '',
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

  React.useEffect(() => {
    supplierAPI.getAllSuppliers().then((res) => {
      let supplierList = [];
      if (Array.isArray(res)) {
        supplierList = res;
      } else if (res?.data?.suppliers) {
        supplierList = res.data.suppliers;
      }
      // Normalize: map _id to id
      supplierList = supplierList.map(s => ({ ...s, id: s.id || s._id }));
      setSuppliers(supplierList);
    }).catch((err) => {
      console.error("فشل في جلب الأصناف:", err);
    });
  }, []);

  const safeRefreshTrips = refreshTrips || (() => {});

  return (
    <div className="space-y-6">
      {showTitle && (
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            {title} <span className="text-base font-normal text-gray-500 dark:text-gray-400">({filteredTrips.length})</span>
          </h2>
          <Button onClick={() => setIsDialogOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            إضافة رحلة جديدة
          </Button>
        </div>
      )}

      <TripFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        customDate={customDate}
        onCustomDateChange={setCustomDate}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        selectedSuppliers={selectedSuppliers}
        onSuppliersFilterChange={setSelectedSuppliers}
        suppliers={suppliers}
        selectedEmployees={selectedEmployees}
        onEmployeesFilterChange={setSelectedEmployees}
        employees={employees}
        settlementStatus={settlementStatus}
        onSettlementStatusChange={setSettlementStatus}
        sortField={sortField}
        sortDirection={sortDirection}
        onSortChange={(field, direction) => {
          setSortField(field);
          setSortDirection(direction);
        }}
      />

      {filteredTrips.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 dark:text-gray-400">{emptyMessage}</p>
        </div>
      ) : (
        <>
          {/* Bulk Actions Bar */}
          {selectedTrips.length > 0 && (
            <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-blue-700 dark:text-blue-400 font-medium">
                  تم تحديد {selectedTrips.length} رحلة
                </span>
                <Button variant="ghost" size="sm" onClick={() => setSelectedTrips([])}>
                  إلغاء التحديد
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1"
                  onClick={() => handleBulkSettlement('settled')}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  تسوية
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1"
                  onClick={() => handleBulkSettlement('unsettled')}
                >
                  <XCircle className="h-4 w-4" />
                  إلغاء التسوية
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1"
                  onClick={handleBulkStatusChange}
                >
                  <AlertTriangle className="h-4 w-4" />
                  تغيير إلى ملغاة
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="flex items-center gap-1"
                  onClick={handleBulkDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  حذف
                </Button>
              </div>
            </div>
          )}

          <TripTable
            filteredTrips={filteredTrips}
            suppliers={suppliers}
            selectedTrips={selectedTrips}
            onSelectTrip={handleSelectTrip}
            onSelectAll={handleSelectAllTrips}
            onViewDetails={handleViewDetails}
            onEdit={handleEdit}
            onCopyBooking={handleCopyBooking}
            onCopyDriver={handleCopyDriver}
            onSettlement={handleSettlement}
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            onGenerateInvoice={handleGenerateInvoice}
            refreshTrips={safeRefreshTrips}
          />
        </>
      )}

      <TripForm
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        formData={formData}
        setFormData={setFormData}
        currentTrip={currentTrip}
        suppliers={suppliers}
        selectedSupplierVehicles={selectedSupplierVehicles}
        setSelectedSupplierVehicles={setSelectedSupplierVehicles}
        onSubmit={handleSubmit}
      />

      <TripDetailsDialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
        selectedTrip={selectedTrip}
        suppliers={suppliers}
      />

      <DeleteTripDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
      />

      <SettlementDialog
        open={isSettlementDialogOpen}
        onOpenChange={setIsSettlementDialogOpen}
        tripToSettle={tripToSettle}
        onConfirm={handleSettlementConfirm}
      />
      
      {/* Status Change Dialog - especially for cancellation confirmation */}
      <AlertDialog open={isStatusChangeDialogOpen} onOpenChange={setIsStatusChangeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد تغيير حالة الرحلة</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من تغيير حالة الرحلة إلى 'ملغاة'؟
              <br />
              <span className="font-bold">ملاحظة:</span> سيتم تعيين حالة التسوية إلى 'نعم' تلقائيًا للرحلات الملغاة.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              // Update allTrips
              // const updatedAllTrips = allTrips.map(t =>  // This line is removed as per the edit hint
              //   t.id === tripStatusData.trip.id ? { ...t, status: "cancelled", isSettled: true } : t
              // );
              // setAllTrips(updatedAllTrips); // This line is removed as per the edit hint
              
              // Update displayTrips if needed
              if (displayTrips.some(t => t.id === tripStatusData.trip.id)) {
                // const updatedDisplayTrips = displayTrips.map(t =>  // This line is removed as per the edit hint
                //   t.id === tripStatusData.trip.id ? { ...t, status: "cancelled", isSettled: true } : t
                // );
                // setDisplayTrips(updatedDisplayTrips); // This line is removed as per the edit hint
              }
              
              setIsStatusChangeDialogOpen(false);
              toast({
                title: "تم تغيير حالة الرحلة إلى ملغاة",
                description: "تم تعيين حالة التسوية إلى 'نعم' تلقائيًا"
              });
            }} className="bg-red-600 hover:bg-red-700">
              تأكيد
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Delete Dialog */}
      <AlertDialog open={isBulkDeleteDialogOpen} onOpenChange={setIsBulkDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد حذف متعدد</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف {selectedTrips.length} رحلة؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmBulkDelete} className="bg-red-600 hover:bg-red-700">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Settlement Dialog */}
      <AlertDialog open={isBulkSettlementDialogOpen} onOpenChange={setIsBulkSettlementDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد تغيير حالة التسوية</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من {bulkSettlementAction === 'settled' ? 'تسوية' : 'إلغاء تسوية'} {selectedTrips.length} رحلة؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmBulkSettlement}>
              تأكيد
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Status Change Dialog */}
      <AlertDialog open={isBulkStatusDialogOpen} onOpenChange={setIsBulkStatusDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد تغيير حالة الرحلات</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من تغيير حالة {selectedTrips.length} رحلة إلى 'ملغاة'؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmBulkStatusChange} className="bg-yellow-600 hover:bg-yellow-700">
              تأكيد
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default TripsView;
