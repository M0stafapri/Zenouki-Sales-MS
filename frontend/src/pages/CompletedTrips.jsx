
import React, { useState, useEffect } from "react";
import { tripAPI } from "@/api";
import TripsView from "@/features/trips/components/TripsView";

function CompletedTrips() {
  const [trips, setTrips] = useState([]);
  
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
  
  useEffect(() => {
    async function loadTrips() {
      const backendTrips = await tripAPI.getTrips();
      const transformedTrips = transformTripData(backendTrips);
      setTrips(transformedTrips);
    }
    loadTrips();
  }, []);

  // Filtrar solo basado en el valor de status = "مكتملة"
  const completedTrips = trips.filter(trip => trip.status === "مكتملة");

  return (
    <TripsView
      title="الرحلات المكتملة"
      trips={completedTrips}
      emptyMessage="لا يوجد رحلات مكتملة"
      filterStatus="completed"
      refreshTrips={() => {}}
    />
  );
}

export default CompletedTrips;
