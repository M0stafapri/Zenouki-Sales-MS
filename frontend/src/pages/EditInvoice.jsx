import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Plus, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useNotifications } from "@/context/NotificationsContext";
import { invoiceAPI, customerAPI, supplierAPI, carTypeAPI } from "@/api";

function EditInvoice() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [invoices, setInvoices] = React.useState([]);
  const [customers, setCustomers] = React.useState([]);
  const [suppliers, setSuppliers] = React.useState([]);
  const [carTypes, setCarTypes] = React.useState([]);
  const [trips, setTrips] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isInvoiceLoading, setIsInvoiceLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const { addNotification } = useNotifications();
  const [formData, setFormData] = React.useState({
    id: "",
    customerName: "",
    customerCode: "",
    date: new Date().toISOString().split('T')[0],
    items: []
  });

  // Get user data
  const userData = React.useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('userData') || '{}');
    } catch (error) {
      console.error('Error parsing user data:', error);
      return {};
    }
  }, []);

  // Load invoices from localStorage
  React.useEffect(() => {
    const storedInvoices = localStorage.getItem('invoices');
    if (storedInvoices) {
      setInvoices(JSON.parse(storedInvoices));
    }
  }, []);

  // Load invoice data from database
  React.useEffect(() => {
    const loadInvoiceData = async () => {
      try {
        // Extract invoice ID from URL path first
        const urlPath = location.pathname; // e.g., "/invoices/edit/68eb5161463815f051e49f86"
        const pathParts = urlPath.split('/');
        const invoiceId = pathParts[pathParts.length - 1]; // Get last part of URL
        
        
        if (!invoiceId || invoiceId === 'edit') {
          console.error('No valid invoice ID found in URL');
      toast({
            title: "خطأ",
            description: "لم يتم العثور على معرف الفاتورة في الرابط",
        variant: "destructive"
      });
      navigate("/invoices");
          return;
        }

        // Fetch invoice data from database
        const apiResponse = await invoiceAPI.getInvoiceById(invoiceId);
        // Extract invoice data from API response
        const invoiceData = apiResponse?.data?.invoice || apiResponse?.invoice || apiResponse;
        
      console.log('🔄 EditInvoice - API Response:', apiResponse);
      console.log('🔄 EditInvoice - Invoice Data:', invoiceData);
      console.log('🔄 EditInvoice - Invoice ID from DB:', invoiceData?._id);
      console.log('🔄 EditInvoice - Items from DB:', invoiceData?.items);
        
        if (invoiceData) {
          // Process the invoice data properly
          const processedInvoiceData = {
            id: invoiceData.id || invoiceData._id || invoiceId,
            // No invoice-level invoiceNumber - each item has its own
            customerName: invoiceData.customerName || "",
            customerCode: invoiceData.customerCode || "",
            date: invoiceData.invoiceDate ? new Date(invoiceData.invoiceDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
            items: Array.isArray(invoiceData.items) && invoiceData.items.length > 0 ? invoiceData.items.map(item => ({
              ...item,
              // Preserve the database ID for existing items
              _id: item._id || item.id,
              id: item._id || item.id,
              // Ensure all required fields are present
              item: item.item || item.itemName || "",
              itemName: item.itemName || item.item || "",
              date: item.date || (invoiceData.invoiceDate ? new Date(invoiceData.invoiceDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]),
              customerCode: item.customerCode || invoiceData.customerCode || "",
              itemCode: item.itemCode || "",
              quantity: item.quantity || 1,
              customerName: item.customerName || invoiceData.customerName || "",
              carType: item.carType || invoiceData.carType || ""
            })) : [
              { 
                item: "", 
                itemName: "", 
                date: invoiceData.invoiceDate ? new Date(invoiceData.invoiceDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0], 
                customerCode: invoiceData.customerCode || "", 
                itemCode: "", 
                quantity: 1,
                customerName: invoiceData.customerName || "",
                carType: invoiceData.carType || ""
              }
            ],
            carType: invoiceData.carType || "",
            ...invoiceData // Include any other fields
          };
          
          setFormData(processedInvoiceData);
          
          console.log('🔄 EditInvoice - Processed Invoice Data:', processedInvoiceData);
          console.log('🔄 EditInvoice - Final Invoice ID:', processedInvoiceData.id);
          console.log('🔄 EditInvoice - Processed Items:', processedInvoiceData.items);
        } else {
          toast({
            title: "خطأ",
            description: "",
            variant: "destructive"
          });
        }
        setIsInvoiceLoading(false);
      } catch (error) {
        console.error('Error loading invoice data:', error);
        
        // Try to load from localStorage as fallback
        try {
          const storedInvoices = localStorage.getItem('invoices');
          if (storedInvoices) {
            const invoices = JSON.parse(storedInvoices);
            const urlPath = location.pathname;
            const pathParts = urlPath.split('/');
            const invoiceId = pathParts[pathParts.length - 1];
            
            const localInvoice = invoices.find(inv => 
              inv.id === invoiceId || 
              inv._id === invoiceId || 
              inv.invoiceNumber === invoiceId
            );
            
            if (localInvoice) {
              const processedLocalData = {
                id: localInvoice.id || localInvoice._id || invoiceId,
                // No invoice-level invoiceNumber
                customerName: localInvoice.customerName || "",
                customerCode: localInvoice.customerCode || "",
                date: localInvoice.date || localInvoice.invoiceDate || new Date().toISOString().split('T')[0],
                items: Array.isArray(localInvoice.items) && localInvoice.items.length > 0 ? localInvoice.items.map(item => ({
                  ...item,
                  // Preserve the database ID for existing items
                  _id: item._id || item.id,
                  id: item._id || item.id
                })) : [
                  { 
                    item: "", 
                    itemName: "", 
                    date: localInvoice.date || localInvoice.invoiceDate || new Date().toISOString().split('T')[0], 
                    customerCode: localInvoice.customerCode || "", 
                    itemCode: "", 
                    quantity: 1,
                    customerName: localInvoice.customerName || "",
                    carType: localInvoice.carType || ""
                  }
                ],
                carType: localInvoice.carType || "",
                ...localInvoice
              };
              
              setFormData(processedLocalData);
            }
          }
        } catch (localError) {
          console.error('Error loading from localStorage:', localError);
        }
        
        setIsInvoiceLoading(false);
        toast({
          title: "تحذير",
          description: "فشل في تحميل بيانات الفاتورة من الخادم. تم تحميل البيانات المحفوظة محلياً.",
          variant: "destructive"
        });
      }
    };

    loadInvoiceData();
  }, [navigate, toast, location.pathname]); // Changed dependency to location.pathname

  // Load dynamic data from API
  React.useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        const [customersResponse, suppliersResponse, carTypesResponse, tripsResponse] = await Promise.all([
          customerAPI.getAllCustomers(),
          supplierAPI.getAllSuppliers(),
          carTypeAPI.getAllCarTypes()
        ]);
        
        
        // Ensure data is always an array
        let customersData = Array.isArray(customersResponse) ? customersResponse : 
                             Array.isArray(customersResponse?.data?.customers) ? customersResponse.data.customers :
                             Array.isArray(customersResponse?.data) ? customersResponse.data : [];
        
        // Filter customers based on user role
        if (userData.role === 'مندوب') {
          // Employees can only see customers assigned to them
          customersData = customersData.filter(customer => 
            customer.assignedEmployee?.name === userData.name ||
            customer.assignedEmployee?._id === userData.id ||
            customer.assignedEmployee === userData.id
          );
        }
        // Managers can see all customers (no filtering needed)
        
        const suppliersData = Array.isArray(suppliersResponse) ? suppliersResponse : 
                             Array.isArray(suppliersResponse?.data?.suppliers) ? suppliersResponse.data.suppliers :
                             Array.isArray(suppliersResponse?.data) ? suppliersResponse.data : [];
        const carTypesData = Array.isArray(carTypesResponse) ? carTypesResponse : 
                            Array.isArray(carTypesResponse?.data?.carTypes) ? carTypesResponse.data.carTypes :
                            Array.isArray(carTypesResponse?.data) ? carTypesResponse.data : [];
        const tripsData = Array.isArray(tripsResponse) ? tripsResponse : 
                         Array.isArray(tripsResponse?.data) ? tripsResponse.data : [];
        
        
        
        // If API data is empty, try to load from localStorage
        const finalCustomersData = customersData.length > 0 ? customersData : 
          (() => {
            try {
              const stored = localStorage.getItem('customers');
              return stored ? JSON.parse(stored) : [];
            } catch {
              return [];
            }
          })();
          
        const finalSuppliersData = suppliersData.length > 0 ? suppliersData : 
          (() => {
            try {
              const stored = localStorage.getItem('suppliers');
              return stored ? JSON.parse(stored) : [];
            } catch {
              return [];
            }
          })();
          
        const finalCarTypesData = carTypesData.length > 0 ? carTypesData : 
          (() => {
            try {
              const stored = localStorage.getItem('carTypes');
              return stored ? JSON.parse(stored) : [];
            } catch {
              return [];
            }
          })();
          
        const finalTripsData = tripsData.length > 0 ? tripsData : 
          (() => {
            try {
              const stored = localStorage.getItem('trips');
              return stored ? JSON.parse(stored) : [];
            } catch {
              return [];
            }
          })();
        
        setCustomers(finalCustomersData);
        setSuppliers(finalSuppliersData);
        setCarTypes(finalCarTypesData);
        setTrips(finalTripsData);
        
        setIsLoading(false);
        setLoadError(false);
      } catch (error) {
        console.error('Error loading data:', error);
        setLoadError(true);
        
        // Try to load from localStorage as fallback
        try {
          const storedCustomers = localStorage.getItem('customers');
          const storedSuppliers = localStorage.getItem('suppliers');
          const storedCarTypes = localStorage.getItem('carTypes');
          const storedTrips = localStorage.getItem('trips');
          
          setCustomers(storedCustomers ? JSON.parse(storedCustomers) : []);
          setSuppliers(storedSuppliers ? JSON.parse(storedSuppliers) : []);
          setCarTypes(storedCarTypes ? JSON.parse(storedCarTypes) : []);
          setTrips(storedTrips ? JSON.parse(storedTrips) : []);
        } catch (localError) {
          console.error('Error loading from localStorage:', localError);
          setCustomers([]);
          setSuppliers([]);
          setCarTypes([]);
          setTrips([]);
        }
        
        setIsLoading(false);
        toast({
          title: "خطأ في تحميل البيانات",
          description: "فشل في تحميل بعض البيانات من الخادم. تم تحميل البيانات المحفوظة محلياً.",
          variant: "destructive"
        });
      }
    };

    loadData();
  }, [toast]);

  // Retry loading data
  const retryLoadData = () => {
    window.location.reload(); // Simple reload for now
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    
    try {
      // Update invoice in database
    const updatedInvoiceData = {
      ...formData,
      updatedAt: new Date().toISOString(),
      updatedBy: userData?.name || "System"
    };
    
    // Remove invoiceNumber from the data since each item has its own
    delete updatedInvoiceData.invoiceNumber;
      
      // Fix ObjectId fields - ensure they are strings, not objects
      if (updatedInvoiceData.assignedEmployee && typeof updatedInvoiceData.assignedEmployee === 'object') {
        updatedInvoiceData.assignedEmployee = updatedInvoiceData.assignedEmployee.id || updatedInvoiceData.assignedEmployee._id || updatedInvoiceData.assignedEmployee;
      }
      
      if (updatedInvoiceData.trip && typeof updatedInvoiceData.trip === 'object') {
        // Check if it's an empty object or has valid ID
        if (Object.keys(updatedInvoiceData.trip).length === 0) {
          // Empty object - set to null
          updatedInvoiceData.trip = null;
        } else {
          // Has content - extract ID
          updatedInvoiceData.trip = updatedInvoiceData.trip.id || updatedInvoiceData.trip._id || updatedInvoiceData.trip;
        }
      }
      
      // Validate required fields
      if (!formData.id) {
        throw new Error('معرف الفاتورة مطلوب');
      }
      
      // Validate that all items have required fields
      if (formData.items && formData.items.length > 0) {
        const invalidItems = formData.items.filter(item => 
          !item.customerName || 
          !item.itemName || 
          !item.carType
        );
        
        if (invalidItems.length > 0) {
          throw new Error('الرجاء اختيار اسم العميل واسم الصنف واسم المندوب لجميع البنود');
        }
      }
      
      // Clean the data - remove undefined, null, and empty objects
      const cleanData = Object.fromEntries(
        Object.entries(updatedInvoiceData).filter(([key, value]) => {
          // Remove undefined and null
          if (value === undefined || value === null) {
            return false;
          }
          
          // Remove empty objects
          if (typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0) {
            return false;
          }
          
          return true;
        })
      );
      
      // Ensure items array doesn't have ObjectId issues and preserve existing items
      if (cleanData.items && Array.isArray(cleanData.items)) {
        cleanData.items = cleanData.items.map((item, index) => {
          const cleanItem = { ...item };
          // Remove any object references that might cause issues
          if (cleanItem.assignedEmployee && typeof cleanItem.assignedEmployee === 'object') {
            delete cleanItem.assignedEmployee;
          }
          // Mark new items (items without _id or id) so backend can handle them properly
          if (!cleanItem._id && !cleanItem.id) {
            cleanItem.isNew = true;
            cleanItem.tempIndex = index;
          }
          return cleanItem;
        });
      }
      
      console.log('🔄 EditInvoice - Sending data to backend:', cleanData);
      console.log('🔄 EditInvoice - Items being sent:', cleanData.items);
      console.log('🔄 EditInvoice - Item IDs being sent:', cleanData.items?.map(item => ({ 
        _id: item._id, 
        id: item.id, 
        itemName: item.itemName,
        isNew: item.isNew 
      })));
      
      const response = await invoiceAPI.updateInvoice(formData.id, cleanData);
      
      // Update local storage
    const updatedInvoices = invoices.map(inv => 
      inv.id === formData.id ? updatedInvoiceData : inv
    );
    setInvoices(updatedInvoices);
      localStorage.setItem('invoices', JSON.stringify(updatedInvoices));
    
    toast({
      title: "تم تحديث الفاتورة",
        description: "تم حفظ التغييرات بنجاح في قاعدة البيانات"
    });
    
    setIsSaving(false);
    navigate("/invoices");
    } catch (error) {
      setIsSaving(false);
      console.error('❌ Error updating invoice:', error);
      console.error('❌ Error details:', {
        message: error.message,
        status: error.status,
        data: error.data
      });
      
      const errorMessage = error.data?.message || error.message || "فشل في حفظ التغييرات. حاول مرة أخرى.";
      
      toast({
        title: "خطأ في التحديث",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };


  // Add new item to invoice
  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [
        ...(prev.items || []),
        { 
          item: "", 
          itemName: "",
          date: new Date().toISOString().split('T')[0], // Set current date
          customerCode: "", 
          itemCode: "", 
          quantity: 1, 
          carType: "",
          // Each item has its own invoiceNumber
        }
      ]
    }));
  };

  // Remove item from invoice
  const removeItem = (index) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  // Handle customer selection
  const handleCustomerChange = (customerId) => {
    if (!Array.isArray(customers)) return;
    
    const selectedCustomer = customers.find(c => c.id === customerId || c._id === customerId);
    if (selectedCustomer) {
      setFormData(prev => ({
        ...prev,
        customerName: selectedCustomer.name,
        customerCode: selectedCustomer.customerCode || selectedCustomer.code || ""
      }));
    }
  };

  // Update item in invoice
  const updateItem = (index, field, value) => {
    setFormData(prev => {
      const newItems = [...(prev.items || [])];
      if (!newItems[index]) {
        newItems[index] = { item: "", itemName: "", date: "", customerCode: "", itemCode: "", quantity: 1 };
      }
      
      // Update the field
      newItems[index] = {
        ...newItems[index],
        [field]: value
      };

      // No special handling for invoiceNumber - each item has its own

      // If updating item, also update itemName
      if (field === 'item') {
        newItems[index].itemName = value;
      }
      
      // If updating itemName, also update item
      if (field === 'itemName') {
        newItems[index].item = value;
      }

      return {
        ...prev,
        items: newItems
      };
    });
  };




  // Show loading state while invoice data is being loaded
  if (isInvoiceLoading) {
    return (
      <div className="p-6">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <div className="text-gray-600">جاري تحميل بيانات الفاتورة...</div>
        </div>
      </div>
    );
  }

  if (!formData.id) {
    return (
      <div className="p-6">
        <div className="text-center text-red-600">
          لم يتم العثور على الفاتورة
        </div>
        <Button
          className="mt-4 mx-auto block"
          onClick={() => navigate("/invoices")}
        >
          <ArrowRight className="ml-2 h-4 w-4" />
          العودة للفواتير
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">

      {/* Error Display */}
      {loadError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <svg className="h-5 w-5 text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <span className="text-red-800 text-sm">
                فشل في تحميل البيانات من الخادم. تم تحميل البيانات المحفوظة محلياً.
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryLoadData}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              إعادة المحاولة
            </Button>
          </div>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Invoice Header - Matching Image Structure */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="flex justify-between items-start mb-8">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => navigate("/invoices")}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
            <div className="text-center flex-1">
              <h1 className="text-2xl font-bold text-gray-800 mb-2">تعديل الفاتورة</h1>
              <p className="text-sm text-gray-500 mb-6">عرض تفاصيل الفاتورة رقم #{formData.id ? formData.id.slice(-8) : "غير محدد"}</p>
                </div>
                </div>


          {/* Invoice Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full mb-6">
              <thead>
                <tr className="bg-blue-600 text-white">
                  <th className="p-4 text-right border">رقم الفاتورة</th>
                  <th className="p-4 text-right border">التاريخ</th>
                  <th className="p-4 text-right border">اسم العميل</th>
                  <th className="p-4 text-right border">كود العميل</th>
                  <th className="p-4 text-right border">كود الصنف</th>
                  <th className="p-4 text-right border">الكمية</th>
                  <th className="p-4 text-right border">اسم المندوب</th>
                  <th className="p-4 text-right border">اسم الصنف</th>
                  <th className="p-4 text-center border">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {formData.items?.map((item, index) => (
                  <tr key={index} className="border-b hover:bg-gray-50">
                    <td className="p-3 border">
                      <Input
                        value={item.invoiceNumber || ""}
                        onChange={(e) => updateItem(index, "invoiceNumber", e.target.value)}
                        className="text-center"
                        placeholder="رقم الفاتورة للبند"
                      />
                    </td>
                    <td className="p-3 border">
                      <Input
                        type="date"
                        value={item.date || formData.date}
                        onChange={(e) => updateItem(index, "date", e.target.value)}
                        className="text-center"
                      />
                    </td>
                    <td className="p-3 border">
                      <select
                        value={item.customerName || ""}
                        onChange={(e) => {
                          const selectedCustomer = customers.find(c => c.customerName === e.target.value);
                          if (selectedCustomer) {
                            // Update both item and form data
                            updateItem(index, "customerName", selectedCustomer.customerName);
                            updateItem(index, "customerCode", selectedCustomer.customerCode || selectedCustomer.code || "");
                            setFormData(prev => ({
                              ...prev,
                              customerName: selectedCustomer.customerName,
                              customerCode: selectedCustomer.customerCode || selectedCustomer.code || ""
                            }));
                          }
                        }}
                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                      >
                        <option value="" disabled>اختر اسم العميل</option>
                        {/* Show current customer if not in list */}
                        {item.customerName && !customers.find(c => c.customerName === item.customerName) && (
                          <option value={item.customerName} style={{backgroundColor: '#f0f9ff'}}>
                            {item.customerName} (موجود حالياً)
                          </option>
                        )}
                        {Array.isArray(customers) && customers.map((customer) => (
                          <option key={customer.id || customer._id} value={customer.customerName}>
                            {customer.customerName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 border">
                      <Input
                        value={item.customerCode || ""}
                        onChange={(e) => {
                          updateItem(index, "customerCode", e.target.value);
                          setFormData(prev => ({ ...prev, customerCode: e.target.value }));
                        }}
                        className="text-center"
                      />
                    </td>
                    <td className="p-3 border">
                      <Input
                        value={item.itemCode || ""}
                        onChange={(e) => {
                          const itemCodeValue = e.target.value;
                          updateItem(index, "itemCode", itemCodeValue);
                          
                          // Auto-fill item name when item code is manually entered
                          const selectedSupplier = suppliers.find(s => s.itemCode === parseInt(itemCodeValue));
                          if (selectedSupplier && selectedSupplier.name) {
                            updateItem(index, "itemName", selectedSupplier.name);
                            updateItem(index, "item", selectedSupplier.name);
                          }
                        }}
                        className="text-center"
                        placeholder="كود الصنف"
                      />
                    </td>
                    <td className="p-3 border">
                      <Input
                        type="number"
                        value={item.quantity || 1}
                        onChange={(e) => updateItem(index, "quantity", Number(e.target.value))}
                        min="1"
                        className="text-center"
                      />
                    </td>
                    <td className="p-3 border">
                      <select
                        value={item.carType || ""}
                        onChange={(e) => {
                          updateItem(index, "carType", e.target.value);
                          setFormData(prev => ({ ...prev, carType: e.target.value }));
                        }}
                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                      >
                        <option value="" disabled>اختر اسم المندوب</option>
                        {/* Show current car type if not in list */}
                        {item.carType && 
                         !carTypes.find(c => c.name === item.carType) && (
                          <option value={item.carType} style={{backgroundColor: '#f0f9ff'}}>
                            {item.carType} (موجود حالياً)
                          </option>
                        )}
                        {Array.isArray(carTypes) && carTypes.length > 0 ? (
                          carTypes.map((carType) => (
                            <option key={carType.id || carType._id} value={carType.name}>
                              {carType.name}
                            </option>
                          ))
                        ) : (
                          <option value="" disabled>
                            {isLoading ? "جاري تحميل أسماء المندوبين..." : "لا توجد أسماء مندوبين متاحة"}
                          </option>
                        )}
                      </select>
                    </td>
                    <td className="p-3 border">
                      <select
                        value={item.itemName || item.item || ""}
                        onChange={(e) => {
                          const selectedValue = e.target.value;
                          updateItem(index, "itemName", selectedValue);
                          updateItem(index, "item", selectedValue);
                          
                          // Auto-fill item code when item name is selected
                          const selectedSupplier = suppliers.find(s => s.name === selectedValue);
                          if (selectedSupplier && selectedSupplier.itemCode) {
                            updateItem(index, "itemCode", selectedSupplier.itemCode);
                          }
                        }}
                        className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                      >
                        <option value="" disabled>اختر الصنف</option>
                        {/* Show current item if not in list */}
                        {(item.itemName || item.item) && 
                         !suppliers.find(s => s.name === (item.itemName || item.item)) && (
                          <option value={item.itemName || item.item} style={{backgroundColor: '#f0f9ff'}}>
                            {item.itemName || item.item} (موجود حالياً)
                          </option>
                        )}
                        {Array.isArray(suppliers) && suppliers.map((supplier) => (
                          <option key={`supplier-${supplier.id || supplier._id}`} value={supplier.name}>
                            {supplier.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 border text-center">
                      <div className="flex gap-1 justify-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(index)}
                          disabled={formData.items?.length === 1}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Item Button */}
          <div className="flex justify-end mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={addItem}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              إضافة بند جديد
            </Button>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/invoices")}
            className="px-8"
          >
            إلغاء
          </Button>
          <Button type="submit" className="px-8" disabled={isSaving}>
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white ml-2"></div>
                جاري الحفظ...
              </>
            ) : (
              <>
            <Save className="ml-2 h-4 w-4" />
            حفظ التغييرات
              </>
            )}
          </Button>
        </div>
      </form>

    </div>
  );
}

export default EditInvoice; 