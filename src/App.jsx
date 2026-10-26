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

function AppContent() {
  const location = useLocation();
  const esCentroAyuda = location.pathname === "/help-center";

  return (
    <>
      {!esCentroAyuda && <Navbar />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/catalog/:productId" element={<ProductDetail />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/services" element={<Services />}/>
      </Routes>

      <Footer />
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
