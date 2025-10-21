
import { format, startOfMonth, endOfMonth, isToday } from "date-fns";
import { ar } from "date-fns/locale";

export function calculateSupplierSettlement(trips, supplierId) {
  return trips
    .filter(trip => trip.supplier === supplierId && !trip.isSettled)
    .reduce((total, trip) => {
      const collection = Number(trip.collection) || 0;
      const commercialPrice = Number(trip.commercialPrice) || 0;
      return total + (collection - commercialPrice);
    }, 0);
}

export function formatCurrency(amount) {
  return `${Math.abs(amount).toLocaleString()} ج.م`;
}

export function filterTripsByPeriod(trips, period) {
  const today = new Date();
  
  switch (period) {
    case "today":
      return trips.filter(trip => isToday(new Date(trip.date)));
    case "currentMonth":
      const monthStart = startOfMonth(today);
      const monthEnd = endOfMonth(today);
      return trips.filter(trip => {
        const tripDate = new Date(trip.date);
        return tripDate >= monthStart && tripDate <= monthEnd;
      });
    default:
      return trips;
  }
}

export function getSupplierSettlements(trips, suppliers) {
  console.log('getSupplierSettlements - trips:', trips);
  console.log('getSupplierSettlements - suppliers:', suppliers);
  
  return suppliers.map(supplier => {
    const supplierId = supplier.id || supplier._id;
    console.log(`Processing supplier: ${supplier.name}, ID: ${supplierId}`);
    
    const supplierTrips = trips.filter(trip => {
      // Handle different trip supplier formats
      let tripSupplierId;
      if (trip.supplier && typeof trip.supplier === 'object') {
        tripSupplierId = trip.supplier.id || trip.supplier._id;
      } else {
        tripSupplierId = trip.supplier;
      }
      
      const matches = String(tripSupplierId) === String(supplierId) && !trip.isSettled;
      console.log(`Trip ${trip.tripNumber}: supplier=${tripSupplierId}, matches=${matches}, isSettled=${trip.isSettled}`);
      return matches;
    });
    
    console.log(`Supplier ${supplier.name}: found ${supplierTrips.length} unsettled trips`);
    
    const totalSettlement = supplierTrips.reduce((total, trip) => {
      const commercialPrice = Number(trip.commercialPrice) || 0;
      console.log(`Trip ${trip.tripNumber}: commercialPrice=${commercialPrice}`);
      return total + commercialPrice;
    }, 0);

    const todayTrips = filterTripsByPeriod(supplierTrips, "today");
    const monthTrips = filterTripsByPeriod(supplierTrips, "currentMonth");

    const todaySettlement = todayTrips.reduce((total, trip) => {
      const commercialPrice = Number(trip.commercialPrice) || 0;
      return total + commercialPrice;
    }, 0);

    const monthSettlement = monthTrips.reduce((total, trip) => {
      const commercialPrice = Number(trip.commercialPrice) || 0;
      return total + commercialPrice;
    }, 0);

    const result = {
      ...supplier,
      id: supplierId,
      totalSettlement,
      todaySettlement,
      monthSettlement,
      tripsCount: supplierTrips.length,
      todayTripsCount: todayTrips.length,
      monthTripsCount: monthTrips.length
    };
    
    console.log(`Supplier ${supplier.name} result:`, result);
    return result;
  });
}
