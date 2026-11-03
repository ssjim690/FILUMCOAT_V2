import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import ScrollToTop from "@/components/ScrollToTop/ScrollToTop";
import Navbar from "@/components/Navbar/Navbar";
import Home from "@/pages/Home/Home.jsx";
import About from "@/pages/About/About.jsx";
import Catalog from "@/pages/Catalog/Catalog.jsx";
import ProductDetail from "@/pages/Catalog/ProductDetail.jsx";
import Services from "@/pages/Services/Services.jsx";
import Contact from "@/pages/Contact/Contact.jsx";
import HelpCenter from "@/pages/HelpCenter/HelpCenter.jsx";
import Footer from "@/components/Footer/Footer.jsx";

import AdminLogin from "@/admin/modules/Login/AdminLogin.jsx";
import AdminRouteGuard from "@/admin/auth/AdminRouteGuard.jsx";
import AdminDashboard from "@/admin/modules/Dashboard/AdminDashboard.jsx";

function AppContent() {
  const location = useLocation();
  const esCentroAyuda = location.pathname === "/help-center";
  const esRutaAdministrativa = location.pathname.startsWith("/admin");

  return (
    <>
      {!esCentroAyuda && !esRutaAdministrativa && <Navbar />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/catalog/:productId" element={<ProductDetail />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="/services" element={<Services />} />
        <Route path="/admin/login" element={<AdminLogin />} />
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

      {!esRutaAdministrativa && <Footer />}
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
