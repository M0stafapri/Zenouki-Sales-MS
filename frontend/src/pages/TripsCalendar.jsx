import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { tripAPI, supplierAPI } from "@/api";
import { Button } from "@/components/ui/button";
import { Calendar, Grid } from "lucide-react";
import TripsCalendarView from "@/features/trips/components/TripsCalendarView";

function TripsCalendar() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [userData, setUserData] = useState(null);
  const [filteredTrips, setFilteredTrips] = useState([]);

  // Function to transform backend trip data to frontend format
  const transformTripData = (backendTrips) => {
    return backendTrips.map(trip => ({
      id: trip.id || trip._id,
      tripNumber: trip.tripNumber,
      customerName: trip.customerName,
      customerPhone: trip.customerPhone,
      customerWhatsApp: trip.customerWhatsApp,
      date: trip.tripDate, // Backend: tripDate -> Frontend: date
      type: trip.tripType, // Backend: tripType -> Frontend: type
      route: trip.path, // Backend: path -> Frontend: route
      commercialPrice: trip.commercialPrice,
      tripPrice: trip.tripPrice, // Backend: tripPrice -> Frontend: tripPrice
      paidAmount: trip.paidAmount,
      collection: trip.collection,
      commission: trip.commission,
      supplier: trip.supplier?.id || trip.supplier, // Handle both object and string
      vehicleType: trip.carType, // Backend: carType -> Frontend: vehicleType
      driverName: trip.driverName,
      driverPhone: trip.driverPhone,
      employee: trip.assignedEmployee?.name || trip.assignedEmployee, // Backend: assignedEmployee -> Frontend: employee
      status: trip.tripStatus || 'قيد التنفيذ', // Backend: tripStatus -> Frontend: status
      isSettled: trip.isSettled,
      quantity: trip.quantity || 1,
      paymentProof: trip.paymentProof,
      createdAt: trip.createdAt,
      updatedAt: trip.updatedAt
    }));
  };

  // Load user data and filter trips
  useEffect(() => {
    async function loadTrips() {
      const backendTrips = await tripAPI.getTrips();
      const transformedTrips = transformTripData(backendTrips);
      setTrips(transformedTrips);
      setFilteredTrips(transformedTrips);
      // Debug log
      console.log('Fetched trips from backend (calendar):', backendTrips);
    }
    loadTrips();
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

  // Function to switch to table view
  const switchToTableView = () => {
    navigate('/trips');
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-0">التقويم الشهري للرحلات</h1>
        <div className="flex items-center gap-2 bg-white rounded-lg p-1 shadow-sm border">
          <Button 
            variant="ghost" 
            size="sm"
            className="flex items-center gap-1"
            onClick={switchToTableView}
          >
            <Grid className="h-4 w-4" />
            <span>جدول</span>
          </Button>
          <Button 
            variant="ghost" 
            size="sm"
            className="flex items-center gap-1 bg-primary text-white"
          >
            <Calendar className="h-4 w-4" />
            <span>تقويم</span>
          </Button>
        </div>
      </div>
      <TripsCalendarView trips={filteredTrips} suppliers={suppliers} />
    </div>
  );
}

export default TripsCalendar; 