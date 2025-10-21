import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Download } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useNotifications } from "@/context/NotificationsContext";
import { invoiceAPI, customerAPI, supplierAPI, carTypeAPI } from "@/api";

function CreateInvoice() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addNotification } = useNotifications();
  const [userData, setUserData] = React.useState(null);
  const [customers, setCustomers] = React.useState([]);
  const [suppliers, setSuppliers] = React.useState([]);
  const [carTypes, setCarTypes] = React.useState([]);
  const [filteredSuppliers, setFilteredSuppliers] = React.useState([]);
  const [filteredSuppliersByName, setFilteredSuppliersByName] = React.useState([]);
  const [isItemCodeDropdownOpen, setIsItemCodeDropdownOpen] = React.useState(false);
  const [isItemNameDropdownOpen, setIsItemNameDropdownOpen] = React.useState(false);

  // Load user data and fetch dropdown data
  React.useEffect(() => {
    const storedUserData = localStorage.getItem('userData');
    if (storedUserData) {
      setUserData(JSON.parse(storedUserData));
    }

    // Fetch customers
    const fetchCustomers = async () => {
      try {
        const data = await customerAPI.getAllCustomers();
        const allCustomers = data?.data?.customers || [];
        
        // Filter customers based on user role
        if (storedUserData) {
          const parsedUserData = JSON.parse(storedUserData);
          if (parsedUserData.role === 'مندوب') {
            // Employees can only see customers assigned to them
            const filteredCustomers = allCustomers.filter(customer => 
              customer.assignedEmployee?.name === parsedUserData.name ||
              customer.assignedEmployee?._id === parsedUserData.id ||
              customer.assignedEmployee === parsedUserData.id
            );
            setCustomers(filteredCustomers);
          } else {
            // Managers can see all customers
            setCustomers(allCustomers);
          }
        } else {
          setCustomers(allCustomers);
        }
      } catch (error) {
        console.error('Error fetching customers:', error);
      }
    };

    // Fetch suppliers (items)
    const fetchSuppliers = async () => {
      try {
        const data = await supplierAPI.getAllSuppliers();
        setSuppliers(data?.data?.suppliers || []);
      } catch (error) {
        console.error('Error fetching suppliers:', error);
      }
    };

    // Fetch employees
    const fetchCarTypes = async () => {
      try {
        const data = await carTypeAPI.getAllCarTypes();
        setCarTypes(data?.data?.carTypes || []);
      } catch (error) {
        console.error('Error fetching car types:', error);
      }
    };

    fetchCustomers();
    fetchSuppliers();
    fetchCarTypes();
  }, []);

  // Auto-fill employee name for مندوب role
  React.useEffect(() => {
    if (userData && userData.role === 'مندوب' && carTypes.length > 0) {
      // Find the carType that matches the current user's name
      const matchingCarType = carTypes.find(carType => carType.name === userData.name);
      if (matchingCarType) {
        setFormData(prev => ({
          ...prev,
          carType: matchingCarType.name
        }));
      }
    }
  }, [userData, carTypes]);

  // Close dropdowns when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.dropdown-container')) {
        setIsItemCodeDropdownOpen(false);
        setIsItemNameDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const [formData, setFormData] = React.useState({
    date: new Date().toISOString().split("T")[0],
    customerName: "",
    customerCode: "",
    carType: ""
  });

  // Current item being entered (this will be shown in the table)
  const [currentItem, setCurrentItem] = React.useState({
    itemCode: "",
    itemName: "",
    quantity: 1,
    unitPrice: 0,
    total: 0,
    invoiceNumber: "" // Each item can have its own invoice number
  });

  const [invoiceItems, setInvoiceItems] = React.useState([]);

  // Calculate total when quantity or unit price changes for current item
  React.useEffect(() => {
    const newTotal = currentItem.quantity * currentItem.unitPrice;
    setCurrentItem(prev => ({ ...prev, total: newTotal }));
  }, [currentItem.quantity, currentItem.unitPrice]);

  const addNewItem = () => {
    // Validate required form fields
    if (!formData.customerName || !formData.carType) {
      toast({
        title: "خطأ في البيانات",
        description: "الرجاء اختيار اسم العميل واسم المندوب",
        variant: "destructive"
      });
      return;
    }
    
    // Validate current item
    if (!currentItem.itemCode || !currentItem.itemName || currentItem.quantity <= 0 || !currentItem.invoiceNumber.trim()) {
      toast({
        title: "خطأ في البيانات",
        description: "الرجاء إدخال كود الصنف واسم الصنف والكمية ورقم الفاتورة",
        variant: "destructive"
      });
      return;
    }

    // Check for duplicate item code - REMOVED to allow same item multiple times
    // if (invoiceItems.some(item => item.itemCode === currentItem.itemCode)) {
    //   toast({
    //     title: "خطأ في البيانات",
    //     description: `الصنف بكود ${currentItem.itemCode} موجود بالفعل في الفاتورة`,
    //     variant: "destructive"
    //   });
    //   return;
    // }

    // Add current item to invoice items with snapshot of current form data
    setInvoiceItems([
      ...invoiceItems,
      {
        ...currentItem,
        id: Date.now(), // Add unique ID
        // Store snapshot of form data at the time of adding (excluding invoice number)
        date: formData.date,
        customerName: formData.customerName,
        customerCode: formData.customerCode,
        carType: formData.carType
      }
    ]);

    // Clear current item form
    setCurrentItem({
      itemCode: "",
      itemName: "",
      quantity: 1,
      unitPrice: 0,
      total: 0
    });

    toast({
      title: "تم إضافة البند",
      description: "تم إضافة البند إلى الفاتورة بنجاح"
    });
  };

  const removeItem = (id) => {
    setInvoiceItems(invoiceItems.filter(item => item.id !== id));
  };

  const updateCurrentItem = (field, value) => {
    setCurrentItem(prev => {
      const updatedItem = { ...prev, [field]: value };
      
      // If itemCode is being changed, try to auto-fill other fields
      if (field === 'itemCode') {
        const supplier = suppliers.find(s => s.itemCode === value);
        if (supplier) {
          updatedItem.itemName = supplier.name;
          updatedItem.unitPrice = supplier.unitPrice || 0;
          updatedItem.quantity = supplier.defaultQuantity || 1;
          updatedItem.total = (supplier.unitPrice || 0) * (supplier.defaultQuantity || 1);
        }
      }
      
      // If itemName is being changed, try to auto-fill other fields
      if (field === 'itemName') {
        const supplier = suppliers.find(s => s.name === value);
        if (supplier) {
          updatedItem.itemCode = supplier.itemCode;
          updatedItem.unitPrice = supplier.unitPrice || 0;
          updatedItem.quantity = supplier.defaultQuantity || 1;
          updatedItem.total = (supplier.unitPrice || 0) * (supplier.defaultQuantity || 1);
        }
      }
      
      return updatedItem;
    });
  };

  const handleCustomerChange = (customerId) => {
    const customer = customers.find(c => c._id === customerId);
    if (customer) {
      setFormData(prev => ({
        ...prev,
        customerName: customer.customerName,
        customerCode: customer.customerCode
      }));
    }
  };

  const handleSupplierChange = (supplierId) => {
    const supplier = suppliers.find(s => s._id === supplierId);
    if (supplier) {
      setCurrentItem(prev => ({
        ...prev,
        itemCode: supplier.itemCode,
        itemName: supplier.name,
        unitPrice: supplier.unitPrice || 0,
        quantity: supplier.defaultQuantity || 1,
        total: (supplier.unitPrice || 0) * (supplier.defaultQuantity || 1)
      }));
    }
  };

  // Searchable dropdown handlers
  const handleItemCodeSearch = (value) => {
    setCurrentItem(prev => ({ ...prev, itemCode: value }));
    
    if (value) {
      const filtered = suppliers.filter(supplier => 
        supplier.itemCode.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredSuppliers(filtered);
      setIsItemCodeDropdownOpen(true);
    } else {
      setFilteredSuppliers(suppliers);
      setIsItemCodeDropdownOpen(false);
    }
  };

  const handleItemNameSearch = (value) => {
    setCurrentItem(prev => ({ ...prev, itemName: value }));
    
    if (value) {
      const filtered = suppliers.filter(supplier => 
        supplier.name.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredSuppliersByName(filtered);
      setIsItemNameDropdownOpen(true);
    } else {
      setFilteredSuppliersByName(suppliers);
      setIsItemNameDropdownOpen(false);
    }
  };

  const handleSupplierSelect = (supplier) => {
    setCurrentItem(prev => ({
      ...prev,
      itemCode: supplier.itemCode,
      itemName: supplier.name,
      unitPrice: supplier.unitPrice || 0,
      quantity: supplier.defaultQuantity || 1,
      total: (supplier.unitPrice || 0) * (supplier.defaultQuantity || 1)
    }));
    
    // Close dropdowns
    setIsItemCodeDropdownOpen(false);
    setIsItemNameDropdownOpen(false);
  };

  const handleExcelExport = async () => {
    try {
      // Check if there are items to export
      if (invoiceItems.length === 0) {
        toast({
          title: "خطأ في التصدير",
          description: "يجب إضافة بند واحد على الأقل قبل التصدير",
          variant: "destructive"
        });
        return;
      }

      // For now, we'll show a message that export will be available after saving
      toast({
        title: "تصدير Excel",
        description: "سيتم إضافة وظيفة التصدير بعد حفظ الفاتورة",
        variant: "default"
      });
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      toast({
        title: "خطأ في التصدير",
        description: "تعذر تصدير الفاتورة إلى Excel",
        variant: "destructive"
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Validate required fields
      if (!formData.customerName || !formData.customerName.trim()) {
        toast({
          title: "خطأ في البيانات",
          description: "اسم العميل مطلوب",
          variant: "destructive"
        });
        return;
      }

      if (invoiceItems.length === 0) {
        toast({
          title: "خطأ في البيانات",
          description: "يجب إضافة بند واحد على الأقل للفاتورة",
          variant: "destructive"
        });
        return;
      }

      // Format all invoice items into a single invoice
      const formattedItems = invoiceItems.map(item => ({
        itemCode: item.itemCode || "",
        itemName: item.itemName || "",
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        total: Number(item.total) || 0,
        // Keep invoice-level data for proper display
        invoiceNumber: item.invoiceNumber,
        date: item.date || formData.date,
        customerName: item.customerName || formData.customerName,
        customerCode: item.customerCode || formData.customerCode,
        carType: item.carType || formData.carType
      }));

      // Calculate total amount from all invoice items
      const invoiceItemsTotal = formattedItems.reduce((sum, item) => sum + item.total, 0);

      const invoiceData = {
        // No invoice-level invoiceNumber - each item has its own
        customerName: formData.customerName.trim(),
        customerCode: formData.customerCode,
        carType: formData.carType || "",
        invoiceDate: formData.date,
        items: formattedItems,
        totalAmount: invoiceItemsTotal,
        paidAmount: 0,
        notes: ""
      };

      console.log('🔄 Creating single invoice with all items:', invoiceData);
      
      const response = await invoiceAPI.createInvoice(invoiceData);
      console.log('✅ Invoice created successfully:', response);
      
      if (response?.data?.invoice) {
        toast({
          title: "تم إنشاء الفاتورة",
          description: "تم إنشاء الفاتورة بنجاح"
        });

        // Send notification
        addNotification({
          type: 'invoice-created',
          title: "تم إنشاء فاتورة جديدة",
          message: `قام الموظف ${userData?.name || 'المسؤول'} بإنشاء فاتورة جديدة للعميل ${formData.customerName}.`,
          path: `/invoices?invoiceId=${response.data.invoice.id}`,
          icon: 'FileText',
          color: 'purple'
        });

        navigate("/invoices");
      }
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast({
        title: "خطأ في إنشاء الفاتورة",
        description: error.message || "تعذر إنشاء الفاتورة",
        variant: "destructive"
      });
    }
  };

  return (
        <div className="container mx-auto p-6 max-w-7xl">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Invoice Header */}
            <div className="bg-white rounded-lg shadow p-6">
              <h1 className="text-3xl font-bold mb-6 text-center">إنشاء فاتورة جديدة</h1>

              {/* Horizontal Invoice Details Bar */}
              <div className="bg-blue-600 text-white p-4 rounded-lg mb-6">
                <div className="flex flex-wrap gap-4 items-center justify-between">
                <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">رقم الفاتورة:</Label>
                    <Input
                      value={currentItem.invoiceNumber}
                      onChange={(e) => setCurrentItem({ ...currentItem, invoiceNumber: e.target.value })}
                      placeholder="أدخل رقم الفاتورة للبند"
                      className="w-32 bg-white text-black"
                    />
                  </div>
                  {/* التاريخ */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">التاريخ:</Label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                      max={new Date().toISOString().split("T")[0]}
                      className="w-32 bg-white text-black"
                    />
                  </div>

                  {/* اسم العميل */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">اسم العميل:</Label>
                    <select
                      value={customers.find(c => c.customerName === formData.customerName)?._id || ""}
                      onChange={(e) => handleCustomerChange(e.target.value)}
                      className="w-40 px-3 py-2 bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                    >
                      <option value="" disabled>اختر اسم العميل</option>
                      {customers.map(customer => (
                        <option key={customer._id} value={customer._id}>
                          {customer.customerName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* كود العميل */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">كود العميل:</Label>
                    <Input
                      value={formData.customerCode}
                      readOnly
                      className="w-24 bg-gray-100 text-black"
                    />
                  </div>

                  {/* اسم المندوب */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">اسم المندوب:</Label>
                    {userData?.role === 'مندوب' ? (
                      <input
                        type="text"
                        value={formData.carType}
                        readOnly
                        className="w-32 px-3 py-2 bg-gray-100 text-gray-600 rounded-lg border border-gray-300"
                        placeholder="سيتم ملؤه تلقائياً"
                      />
                    ) : (
                      <select
                        value={carTypes.find(c => c.name === formData.carType)?._id || ""}
                        onChange={(e) => {
                          const carType = carTypes.find(ct => ct._id === e.target.value);
                          setFormData({ ...formData, carType: carType?.name || "" });
                        }}
                        className="w-32 px-3 py-2 bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                      >
                        <option value="" disabled>اختر اسم المندوب</option>
                        {carTypes.map(carType => (
                          <option key={carType._id} value={carType._id}>
                            {carType.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {/* رقم الفاتورة للبند */}


                  {/* كود الصنف */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">كود الصنف:</Label>
                    <div className="relative dropdown-container">
                      <Input
                        value={currentItem.itemCode}
                        onChange={(e) => handleItemCodeSearch(e.target.value)}
                        onFocus={() => {
                          setFilteredSuppliers(suppliers);
                          setIsItemCodeDropdownOpen(true);
                        }}
                        placeholder="ابحث أو اكتب كود الصنف"
                        className="w-32 px-3 py-2 bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                      />
                      {isItemCodeDropdownOpen && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-40 overflow-y-auto">
                          {filteredSuppliers.slice(0, 10).map(supplier => (
                            <div
                              key={supplier._id}
                              className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm border-b border-gray-100 last:border-b-0"
                              onClick={() => handleSupplierSelect(supplier)}
                            >
                              <div className="font-medium text-blue-600">{supplier.itemCode}</div>
                              <div className="text-gray-600 text-xs">{supplier.name}</div>
                            </div>
                          ))}
                          {filteredSuppliers.length === 0 && (
                            <div className="px-3 py-2 text-gray-500 text-sm">
                              لا توجد نتائج
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* اسم الصنف */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">اسم الصنف:</Label>
                    <div className="relative dropdown-container">
                      <Input
                        value={currentItem.itemName}
                        onChange={(e) => handleItemNameSearch(e.target.value)}
                        onFocus={() => {
                          setFilteredSuppliersByName(suppliers);
                          setIsItemNameDropdownOpen(true);
                        }}
                        placeholder="ابحث أو اكتب اسم الصنف"
                        className="w-32 px-3 py-2 bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                      />
                      {isItemNameDropdownOpen && (
                        <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-40 overflow-y-auto">
                          {filteredSuppliersByName.slice(0, 10).map(supplier => (
                            <div
                              key={supplier._id}
                              className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm border-b border-gray-100 last:border-b-0"
                              onClick={() => handleSupplierSelect(supplier)}
                            >
                              <div className="font-medium text-blue-600">{supplier.name}</div>
                              <div className="text-gray-600 text-xs">{supplier.itemCode}</div>
                            </div>
                          ))}
                          {filteredSuppliersByName.length === 0 && (
                            <div className="px-3 py-2 text-gray-500 text-sm">
                              لا توجد نتائج
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* الكمية */}
                  <div className="flex items-center gap-2">
                    <Label className="text-white font-semibold">الكمية:</Label>
                    <Input
                      type="number"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: Number(e.target.value) })}
                      min="1"
                      className="w-20 bg-white text-black"
                    />
                  </div>
                </div>
              </div>


          {/* Invoice Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full mb-6">
              <thead>
                <tr className="bg-gray-50">
                  <th className="p-3 text-right border">رقم الفاتورة</th>
                  <th className="p-3 text-right border">التاريخ</th>
                  <th className="p-3 text-right border">اسم العميل</th>
                  <th className="p-3 text-right border">كود العميل</th>
                  <th className="p-3 text-right border">كود الصنف</th>
                  <th className="p-3 text-right border">الكمية</th>
                  <th className="p-3 text-right border">اسم المندوب</th>
                  <th className="p-3 text-right border">اسم الصنف</th>
                  <th className="p-3 text-center border">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {/* Show current item if it has data */}
                {currentItem.itemCode && (
                  <tr className="border-b bg-blue-50">
                    <td className="p-3 border">{currentItem.invoiceNumber}</td>
                    <td className="p-3 border">{formData.date}</td>
                    <td className="p-3 border">{formData.customerName}</td>
                    <td className="p-3 border">{formData.customerCode}</td>
                    <td className="p-3 border">{currentItem.itemCode}</td>
                    <td className="p-3 border">{currentItem.quantity}</td>
                    <td className="p-3 border">{formData.carType}</td>
                    <td className="p-3 border">{currentItem.itemName}</td>
                    <td className="p-3 border text-center">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addNewItem}
                        className="flex items-center gap-1"
                      >
                        <Plus className="h-4 w-4" />
                        إضافة
                      </Button>
                    </td>
                  </tr>
                )}
                
                {/* Show added items */}
                {invoiceItems.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3 border">{item.invoiceNumber || "غير محدد"}</td>
                    <td className="p-3 border">{item.date}</td>
                    <td className="p-3 border">{item.customerName}</td>
                    <td className="p-3 border">{item.customerCode}</td>
                    <td className="p-3 border">{item.itemCode}</td>
                    <td className="p-3 border">{item.quantity}</td>
                    <td className="p-3 border">{item.carType}</td>
                    <td className="p-3 border">{item.itemName}</td>
                    <td className="p-3 border text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                
                {/* Show empty state if no items */}
                {!currentItem.itemCode && invoiceItems.length === 0 && (
                  <tr>
                    <td colSpan="9" className="p-8 text-center text-gray-500">
                      لا توجد أصناف مضافة بعد. ابدأ بإدخال كود الصنف أعلاه.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </div>

            {/* Form Actions */}
            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleExcelExport}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                تصدير Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/invoices")}
              >
                إلغاء
              </Button>
              <Button type="submit">
                حفظ الفاتورة
              </Button>
            </div>
      </form>
    </div>
  );
}

export default CreateInvoice; 