import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import ScrollToTop from "@/components/ScrollToTop/ScrollToTop";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer/Footer";
import About from "@/pages/About/About.jsx";
import Catalog from "@/pages/Catalog/Catalog";
import ProductDetail from "@/pages/Catalog/ProductDetail";
import Home from "@/pages/Home/Home.jsx";
import Contact from "@/pages/Contact/Contact";
import HelpCenter from "@/pages/HelpCenter/HelpCenter";
import Services from "@/pages/Services/Services.jsx";

import AdminLogin from "@/pages/AdminLogin/AdminLogin";
import AdminDashboard from "@/pages/AdminDashboard/AdminDashboard";

import AdminRouteGuard from "@/pages/AdminDashboard/AdminRouteGuard";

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
        <Route path="*" element={<Navigate to="/" replace />} />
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
