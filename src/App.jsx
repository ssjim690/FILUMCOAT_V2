import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import ScrollToTop from "@/components/ScrollToTop/ScrollToTop";
import Navbar from "@/components/Navbar/Navbar";
import Home from "@/pages/Home/Home.jsx";
import About from "@/pages/About/About.jsx";
import Catalog from "@/pages/Catalog/Catalog.jsx";
import ProductDetail from "@/pages/Catalog/ProductDetail.jsx";
import ClientAccessModal from "@/components/ClientAccessModal/ClientAccessModal";
import CartDrawer from "@/components/CartDrawer/CartDrawer";
import { CartProvider } from "@/context/CartContext";
import { ClientProvider } from "@/context/ClientContext";
import Checkout from "@/pages/Checkout/Checkout";
import Services from "@/pages/Services/Services.jsx";
import Contact from "@/pages/Contact/Contact.jsx";
import HelpCenter from "@/pages/HelpCenter/HelpCenter.jsx";
import Footer from "@/components/Footer/Footer.jsx";

import AdminLogin from "@/admin/modules/Login/AdminLogin.jsx";
import AdminRouteGuard from "@/admin/auth/AdminRouteGuard.jsx";
import AdminDashboard from "@/admin/modules/Dashboard/AdminDashboard.jsx";
import ForgotPassword from "@/admin/modules/Login/ForgotPassword.jsx";
import ResetPassword from "@/admin/modules/Login/ResetPassword.jsx";


function AppContent() {
  const location = useLocation();
  const esCentroAyuda = location.pathname === "/help-center";
  const esRutaAdministrativa = location.pathname.startsWith("/admin");
  const esCheckout = location.pathname === "/checkout";

  return (
    <>
      {!esCentroAyuda && !esRutaAdministrativa && <Navbar />}
      <CartDrawer />
      <ClientAccessModal />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/catalog/:productId" element={<ProductDetail />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="/services" element={<Services />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/recuperar-password" element={<ForgotPassword />} />
        <Route path="/admin/restablecer-password" element={<ResetPassword />} />
        <Route
          path="/admin/dashboard"
          element={
            <AdminRouteGuard>
              <AdminDashboard />
            </AdminRouteGuard>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!esCheckout && !esRutaAdministrativa && <Footer />}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ClientProvider>
        <CartProvider>
          <ScrollToTop />
          <AppContent />
        </CartProvider>
      </ClientProvider>
    </BrowserRouter>
  );
}

export default App;
