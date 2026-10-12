import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "@/components/Navbar/Navbar";
import About from "@/pages/About/About.jsx";
import Catalog from "@/pages/Catalog/Catalog";
import ProductDetail from "@/pages/Catalog/ProductDetail";
import Home from "@/pages/Home/Home.jsx";
import Contact from "@/pages/Contact/Contact";

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/nosotros" element={<About />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/catalog/:productId" element={<ProductDetail />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
