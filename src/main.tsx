import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import PublicMenu from './pages/PublicMenu'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import TableOrder from './pages/TableOrder'
import OrderStatus from './pages/OrderStatus'
import Kitchen from './pages/Kitchen'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><BrowserRouter><Routes>
    <Route path="/menu/:slug" element={<PublicMenu />} />
    <Route path="/t/:token" element={<TableOrder />} />
    <Route path="/t/:token/order/:id" element={<OrderStatus />} />
    <Route path="/admin/login" element={<Login />} />
    <Route path="/admin" element={<Dashboard />} />
    <Route path="/kitchen" element={<Kitchen />} />
    <Route path="*" element={<p className="p-8 text-mute text-center">Scan a restaurant's QR code to view its menu.</p>} />
  </Routes></BrowserRouter></React.StrictMode>)
// end
