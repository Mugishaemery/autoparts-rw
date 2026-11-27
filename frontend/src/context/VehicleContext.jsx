// The vehicle the user selected. Kept in localStorage so FITS / DOES NOT FIT shows on EVERY page (FR5).
import { createContext, useContext, useState } from 'react';

const VehicleContext = createContext(null);
export const useVehicle = () => useContext(VehicleContext);

const read = () => {
  try { return JSON.parse(localStorage.getItem('vehicle')) || null; } catch { return null; }
};

export function VehicleProvider({ children }) {
  const [vehicle, setVehicleState] = useState(read); // { vehicleId, label }

  const setVehicle = (v) => {
    setVehicleState(v);
    try { v ? localStorage.setItem('vehicle', JSON.stringify(v)) : localStorage.removeItem('vehicle'); } catch { /* storage blocked: ignore */ }
  };

  return <VehicleContext.Provider value={{ vehicle, setVehicle }}>{children}</VehicleContext.Provider>;
}
