import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import ScrollToTop from "@/components/ScrollToTop/ScrollToTop";
import Navbar from "@/components/Navbar/Navbar";
import Footer from "@/components/Footer/Footer";
import CartDrawer from "@/components/CartDrawer/CartDrawer";
import { CartProvider } from "@/context/CartContext";
import { ClientProvider } from "@/context/ClientContext";
import About from "@/pages/About/About.jsx";
import Access from "@/pages/Access/Access";
import Catalog from "@/pages/Catalog/Catalog";
import ProductDetail from "@/pages/Catalog/ProductDetail";
import Checkout from "@/pages/Checkout/Checkout";
import Home from "@/pages/Home/Home.jsx";
import Contact from "@/pages/Contact/Contact";
import HelpCenter from "@/pages/HelpCenter/HelpCenter";
import Services from "@/pages/Services/Services.jsx";

function AppContent() {
  const location = useLocation();
  const esCentroAyuda = location.pathname === "/help-center";
  const esCheckout = location.pathname === "/checkout";

return (
  <>
    {!esCentroAyuda && <Navbar />}
      <CartDrawer />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/acceso" element={<Access />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/catalog/:productId" element={<ProductDetail />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/help-center" element={<HelpCenter />} />
        <Route path="/services" element={<Services />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!esCheckout && <Footer />}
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
