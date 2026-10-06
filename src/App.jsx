import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Navbar from '@/components/Navbar/Navbar'
import Catalog from '@/pages/Catalog/Catalog'
import ProductDetail from '@/pages/Catalog/ProductDetail'
import Home from '@/pages/Home/Home.jsx'

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Home />
      <Routes>
        <Route path="/" element={<Navigate to="/catalog" replace />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/catalog/:productId" element={<ProductDetail />} />
        <Route path="*" element={<Navigate to="/catalog" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App