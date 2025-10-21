import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Edit, Trash2, CheckCircle2, List, Grid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PermissionButton, withPermissionCheck } from "@/components/auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { useLocalStorage } from "@/lib/hooks/useLocalStorage";
import { supplierAPI } from "@/api";

// Phone validation removed - not needed anymore

function Suppliers() {
  const [currentUser, setCurrentUser] = useState(null);
  const [suppliers, setSuppliers] = useState([]);
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = React.useState(false);
  const [supplierToDelete, setSupplierToDelete] = React.useState(null);
  const [supplierToUpdate, setSupplierToUpdate] = React.useState(null);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [displayMode, setDisplayMode] = React.useState("list");
  const [currentSupplier, setCurrentSupplier] = React.useState(null);
  const [formData, setFormData] = React.useState({
    name: "",
    itemCode: "",
  });
  
  // Load user data from localStorage
  useEffect(() => {
    const userDataString = localStorage.getItem('userData');
    if (userDataString) {
      const userData = JSON.parse(userDataString);
      setCurrentUser(userData);
    }
  }, []);

  // Car types functionality removed - not needed anymore

  // Fetch suppliers from backend on mount
  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        const data = await supplierAPI.getAllSuppliers();
        // If backend returns { data: { suppliers: [...] } }
        setSuppliers(data?.data?.suppliers || []);
      } catch (error) {
        toast({
          title: "خطأ في تحميل الأصناف",
          description: error.message || "تعذر تحميل بيانات الأصناف من الخادم.",
          variant: "destructive",
        });
      }
    };
    fetchSuppliers();
  }, []);

  const filteredSuppliers = React.useMemo(() => {
    // Filter by search term (name and itemCode)
    return suppliers.filter((supplier) =>
      supplier.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(supplier.itemCode || '').includes(searchTerm)
    );
  }, [suppliers, searchTerm]);

  // Función original para añadir proveedores
  const _handleAdd = () => {
    setCurrentSupplier(null);
    setFormData({
      name: "",
      itemCode: "",
    });
    setIsDialogOpen(true);
  };
  
  // Función protegida con verificación de permisos
  const handleAdd = withPermissionCheck(_handleAdd, "suppliers", "add");

  // Función original para editar proveedores
  const _handleEdit = (supplier) => {
    setCurrentSupplier(supplier);
    setFormData({
      name: supplier.name,
      itemCode: supplier.itemCode,
    });
    setIsDialogOpen(true);
  };
  
  // Función protegida con verificación de permisos
  const handleEdit = withPermissionCheck(_handleEdit, "suppliers", "edit");

  // Función original para eliminar proveedores
  const _handleDelete = (supplier) => {
    setSupplierToDelete(supplier);
    setIsDeleteDialogOpen(true);
  };
  
  // Función protegida con verificación de permisos
  const handleDelete = withPermissionCheck(_handleDelete, "suppliers", "delete");

  // Update confirmDelete logic
  const confirmDelete = async () => {
    try {
      await supplierAPI.deleteSupplier(supplierToDelete._id || supplierToDelete.id);
      setSuppliers((prev) => prev.filter((sup) => (sup._id || sup.id) !== (supplierToDelete._id || supplierToDelete.id)));
      setIsDeleteDialogOpen(false);
      toast({
        title: (
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="h-5 w-5" />
            <span>تم حذف الصنف</span>
          </div>
        ),
        description: `تم حذف الصنف ${supplierToDelete.name} بنجاح`,
        className: "bg-green-50 border-green-200 dark:bg-green-900 dark:border-green-800",
        duration: 3000,
      });
    } catch (error) {
      toast({
        title: "خطأ في حذف الصنف",
        description: error.message || "تعذر حذف الصنف.",
        variant: "destructive",
      });
    }
  };

  // Vehicle toggle function removed - not needed anymore

  // Update add supplier logic
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate item code
    if (!String(formData.itemCode || '').trim()) {
      toast({
        title: "خطأ في البيانات",
        description: "يرجى إدخال كود الصنف",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    // Check for duplicate item code
    const duplicateCode = suppliers.find(supplier => 
      String(supplier.itemCode) === String(formData.itemCode) && 
      (!currentSupplier || supplier._id !== currentSupplier._id)
    );
    
    if (duplicateCode) {
      toast({
        title: "خطأ في البيانات",
        description: "كود الصنف موجود بالفعل",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }
    
    if (currentSupplier) {
      setSupplierToUpdate({ ...currentSupplier, ...formData });
      setIsUpdateDialogOpen(true);
    } else {
      // Add supplier via API
      try {
        const newSupplier = await supplierAPI.createSupplier({
          name: formData.name,
          itemCode: formData.itemCode,
        });
        // If backend returns { data: { supplier: {...} } }
        setSuppliers((prev) => [...prev, newSupplier?.data?.supplier || newSupplier]);
        toast({
          title: (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle2 className="h-5 w-5" />
              <span>تم إضافة الصنف</span>
            </div>
          ),
          description: `تم إضافة الصنف ${formData.name} بنجاح`,
          className: "bg-green-50 border-green-200 dark:bg-green-900 dark:border-green-800",
          duration: 3000,
        });
        setIsDialogOpen(false);
      } catch (error) {
        toast({
          title: "خطأ في إضافة الصنف",
          description: error.message || "تعذر إضافة الصنف.",
          variant: "destructive",
        });
      }
    }
  };

  // Update confirmUpdate logic
  const confirmUpdate = async () => {
    try {
      const updated = await supplierAPI.updateSupplier(supplierToUpdate._id || supplierToUpdate.id, {
        name: supplierToUpdate.name,
        itemCode: supplierToUpdate.itemCode,
      });
      // If backend returns { data: { supplier: {...} } }
      const updatedSupplier = updated?.data?.supplier || updated;
      setSuppliers((prev) => prev.map((sup) => (sup._id === updatedSupplier._id || sup.id === updatedSupplier._id) ? updatedSupplier : sup));
      setIsUpdateDialogOpen(false);
      setIsDialogOpen(false);
      toast({
        title: (
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="h-5 w-5" />
            <span>تم تحديث الصنف</span>
          </div>
        ),
        description: `تم تحديث بيانات الصنف ${supplierToUpdate.name} بنجاح`,
        className: "bg-green-50 border-green-200 dark:bg-green-900 dark:border-green-800",
        duration: 3000,
      });
    } catch (error) {
      toast({
        title: "خطأ في تحديث الصنف",
        description: error.message || "تعذر تحديث بيانات الصنف.",
        variant: "destructive",
      });
    }
  };

  const getEmptyStateMessage = () => {
    if (searchTerm) {
      return {
        title: 'لا توجد نتائج بحث',
        subtitle: 'حاول تغيير كلمات البحث'
      };
    }

    return {
      title: 'لا يوجد أصناف',
      subtitle: 'قم بإضافة صنف جديد'
    };
  };

  // Car type management functions removed - not needed anymore

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="container mx-auto p-4 sm:p-6 md:p-8"
    >
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
          إدارة الأصناف ({filteredSuppliers.length})
        </h1>
        {currentUser?.role !== 'مندوب' && (
          <PermissionButton
            action="add"
            resource="suppliers"
            onClick={handleAdd}
            className="bg-blue-600 hover:bg-blue-700 text-white shadow-md"
          >
            <Plus className="mr-2 h-5 w-5" /> إضافة صنف جديد
          </PermissionButton>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-6 items-center">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="بحث عن مورد أو كود الصنف..."
              className="w-full pr-10 pl-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 min-w-[100px] justify-center">
            <button
              onClick={() => setDisplayMode("list")}
              className={`p-2 rounded-lg ${displayMode === "list" ? "bg-primary/10 text-primary" : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"}`}
              title="عرض القائمة"
            >
              <List className="h-5 w-5" />
            </button>
            <button
              onClick={() => setDisplayMode("thumbnails")}
              className={`p-2 rounded-lg ${displayMode === "thumbnails" ? "bg-primary/10 text-primary" : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"}`}
              title="عرض المصغرات"
            >
              <Grid className="h-5 w-5" />
            </button>
          </div>
        </div>

        {displayMode === "list" ? (
          <div className="overflow-x-auto">
            <table className="w-full">
            <thead>
              <tr className="border-b dark:border-gray-700">
                <th className="text-right py-3 px-4">اسم الصنف</th>
                <th className="text-right py-3 px-4">كود الصنف</th>
                {currentUser?.role !== 'مندوب' && (
                  <th className="text-right py-3 px-4">الإجراءات</th>
                )}
              </tr>
            </thead>
            <tbody>
                {filteredSuppliers.length === 0 ? (
                  <tr>
                    <td colSpan={currentUser?.role === 'مندوب' ? "2" : "3"} className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <span className="text-lg">{getEmptyStateMessage().title}</span>
                        <span className="text-sm">{getEmptyStateMessage().subtitle}</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredSuppliers.map((supplier) => (
                <motion.tr
                  key={supplier._id || supplier.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border-b dark:border-gray-700"
                >
                  <td className="py-3 px-4">{supplier.name}</td>
                  <td className="py-3 px-4">{supplier.itemCode}</td>
                  {currentUser?.role !== 'مندوب' && (
                    <td className="py-3 px-4">
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(supplier)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(supplier)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  )}
                </motion.tr>
                  ))
                )}
            </tbody>
          </table>
        </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredSuppliers.length === 0 ? (
              <div className="col-span-full text-center py-8 text-gray-500 dark:text-gray-400">
                <div className="flex flex-col items-center justify-center gap-2">
                  <span className="text-lg">{getEmptyStateMessage().title}</span>
                  <span className="text-sm">{getEmptyStateMessage().subtitle}</span>
                </div>
              </div>
            ) : (
              filteredSuppliers.map((supplier) => (
              <motion.div
                key={supplier._id || supplier.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow hover:shadow-md transition-shadow"
              >
                <div className="flex flex-col items-center">
                  <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                    <span className="text-xl font-bold text-primary">{supplier.name?.substring(0, 2)}</span>
                  </div>
                  <h3 className="font-bold text-lg">{supplier.name}</h3>
                  <p className="text-sm text-gray-500 mb-3">كود الصنف: {supplier.itemCode}</p>
                  {currentUser?.role !== 'مندوب' && (
                    <div className="flex justify-center gap-2 mt-3 pt-3 border-t">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(supplier)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(supplier)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </motion.div>
              ))
            )}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {currentSupplier ? "تعديل مورد" : "إضافة صنف جديد"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">اسم الصنف</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="itemCode">كود الصنف</Label>
                <Input
                  id="itemCode"
                  value={formData.itemCode}
                  onChange={(e) =>
                    setFormData({ ...formData, itemCode: e.target.value })
                  }
                  placeholder="ادخل كود الصنف (أرقام وحروف)"
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">
                {currentSupplier ? "تحديث" : "إضافة"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف مورد</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف الصنف {supplierToDelete?.name}؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد تحديث الصنف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من تحديث بيانات الصنف {supplierToUpdate?.name}؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={confirmUpdate}>
              تأكيد التحديث
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Car type management dialog removed - not needed anymore */}
    </motion.div>
  );
}

export default Suppliers;
