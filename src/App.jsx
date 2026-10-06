import {Routes, Route} from 'react-router-dom'

import Navbar from '@/components/Navbar/Navbar'
import About from '@/pages/About/About.jsx'

function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/nosotros" element={<About />} />
      </Routes>
    </>
  )
}

export default App