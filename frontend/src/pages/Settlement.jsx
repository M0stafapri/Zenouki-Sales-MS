
import React, { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SettlementCard } from "@/features/settlement/components/SettlementCard";
import { SupplierSettlementCard } from "@/features/settlement/components/SupplierSettlementCard";
import { getSupplierSettlements } from "@/features/settlement/utils";
import { tripAPI, supplierAPI } from "@/api";
import { useToast } from "@/components/ui/use-toast";

function Settlement() {
  const [trips, setTrips] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  
  // Load user data from localStorage
  useEffect(() => {
    try {
      const storedUserData = localStorage.getItem('userData');
      if (storedUserData) {
        setUserData(JSON.parse(storedUserData));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }, []);

  // Function to transform backend trip data to frontend format
  const transformTripData = (backendTrips) => {
    return backendTrips.map(trip => {
      console.log('Transforming trip:', trip);
      
      // Handle different supplier formats from backend
      let supplierId;
      if (trip.supplier && typeof trip.supplier === 'object') {
        supplierId = trip.supplier.id || trip.supplier._id;
      } else {
        supplierId = trip.supplier;
      }
      
      console.log(`Trip ${trip.tripNumber}: supplierId=${supplierId}`);
      
      return {
        id: trip.id || trip._id,
        tripNumber: trip.tripNumber,
        customerName: trip.customerName,
        customerPhone: trip.customerPhone,
        customerWhatsApp: trip.customerWhatsApp,
        date: trip.tripDate ? new Date(trip.tripDate).toISOString().split('T')[0] : '',
        type: trip.tripType,
        route: trip.path,
        commercialPrice: trip.commercialPrice,
        tripPrice: trip.tripPrice || trip.commercialPrice,
        paidAmount: trip.paidAmount,
        collection: trip.collection,
        commission: trip.commission,
        supplier: supplierId,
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
      };
    });
  };

  // Load trips and suppliers from backend
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Load trips
        const tripsResponse = await tripAPI.getTrips();
        const tripsRaw = tripsResponse?.data?.trips || tripsResponse || [];
        console.log('Settlement - Raw trips from backend:', tripsRaw);
        
        const transformedTrips = transformTripData(tripsRaw);
        setTrips(transformedTrips);
        
        // Load suppliers
        const suppliersResponse = await supplierAPI.getAllSuppliers();
        const suppliersData = suppliersResponse?.data?.suppliers || suppliersResponse || [];
        console.log('Settlement - Raw suppliers from backend:', suppliersData);
        setSuppliers(suppliersData);
        
        console.log('Settlement - Transformed trips:', transformedTrips);
        console.log('Settlement - Suppliers:', suppliersData);
      } catch (error) {
        console.error('Error loading settlement data:', error);
        toast({
          title: "خطأ في تحميل البيانات",
          description: "تعذر تحميل بيانات التسويات",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);
  
  // Filter trips based on user role
  const filteredTrips = React.useMemo(() => {
    if (!userData) return trips;
    
    // If user is an employee, only show their trips
    if (userData.role === 'موظف') {
      return trips.filter(trip => trip.employee === userData.name);
    }
    
    // For admin and other roles, show all trips
    return trips;
  }, [trips, userData]);

  const supplierSettlements = React.useMemo(() => {
    return getSupplierSettlements(filteredTrips, suppliers);
  }, [filteredTrips, suppliers]);

  const totalSettlement = React.useMemo(() => {
    return supplierSettlements.reduce((total, supplier) => total + supplier.totalSettlement, 0);
  }, [supplierSettlements]);

  const todaySettlement = React.useMemo(() => {
    return supplierSettlements.reduce((total, supplier) => total + supplier.todaySettlement, 0);
  }, [supplierSettlements]);

  const monthSettlement = React.useMemo(() => {
    return supplierSettlements.reduce((total, supplier) => total + supplier.monthSettlement, 0);
  }, [supplierSettlements]);

  const filteredSuppliers = React.useMemo(() => {
    if (!searchTerm) return supplierSettlements;
    
    return supplierSettlements.filter(supplier =>
      supplier.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [supplierSettlements, searchTerm]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
          التسويات المالية
        </h1>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-gray-600">جاري تحميل بيانات التسويات...</p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <SettlementCard 
              title="إجمالي التسويات" 
              amount={totalSettlement} 
            />
            <SettlementCard 
              title="تسويات اليوم" 
              amount={todaySettlement}
              delay={0.1}
            />
            <SettlementCard 
              title="تسويات الشهر" 
              amount={monthSettlement}
              delay={0.2}
            />
          </div>

          <div className="relative">
            <Search className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
            <Input
              placeholder="البحث عن مورد..."
              className="pl-4 pr-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSuppliers.map((supplier, index) => (
              <SupplierSettlementCard
                key={supplier.id}
                supplier={supplier}
                index={index}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default Settlement;
