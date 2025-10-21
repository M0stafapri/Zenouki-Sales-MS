
import React, { useState, useEffect } from "react";
import { tripAPI } from "@/api";
import TripsView from "@/features/trips/components/TripsView";

function CancelledTrips() {
  const [trips, setTrips] = useState([]);
  
  useEffect(() => {
    async function loadTrips() {
      const backendTrips = await tripAPI.getTrips();
      setTrips(backendTrips);
    }
    loadTrips();
  }, []);

  const cancelledTrips = trips.filter(trip => trip.status === "cancelled");

  return (
    <TripsView
      title="الرحلات الملغاة"
      trips={cancelledTrips}
      emptyMessage="لا يوجد رحلات ملغاة"
      filterStatus="cancelled"
      refreshTrips={() => {}}
    />
  );
}

export default CancelledTrips;
