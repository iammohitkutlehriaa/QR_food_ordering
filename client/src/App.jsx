import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/admin/Login.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Dashboard from "./pages/admin/Dashboard.jsx";
import Menu from "./pages/customer/Menu.jsx";
import Cart from "./pages/customer/Cart.jsx";
import OrderTracking from "./pages/customer/OrderTracking.jsx";
import KitchenDashBoard from "./pages/kitchen/KitchenDashBoard.jsx";
import { ToastProvider } from "./components/ToastProvider.jsx";

function App() {
  return (
    <ToastProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<h1 className="text-black"> Home</h1>} />
        <Route path="/login" element={<Login />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/order/:id" element={<OrderTracking />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/kitchen"
          element={
            <ProtectedRoute allowedRoles={["kitchen"]}>
              <KitchenDashBoard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
