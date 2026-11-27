import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './i18n';
import './index.css';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { VehicleProvider } from './context/VehicleContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { CategoriesProvider } from './context/CategoriesContext.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <VehicleProvider>
        <CartProvider>
          <CategoriesProvider>
            <App />
          </CategoriesProvider>
        </CartProvider>
      </VehicleProvider>
    </AuthProvider>
  </BrowserRouter>
);
