import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '@/components/AppLayout'
import HomePage from '@/features/home/HomePage'
import OrdersListPage from '@/features/orders/OrdersListPage'
import StockPage from '@/features/stock/StockPage'
import InvoicesListPage from '@/features/invoices/InvoicesListPage'
import MorePage from '@/features/more/MorePage'
import SettingsPage from '@/features/settings/SettingsPage'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

export default function App() {
  return (
    <BrowserRouter basename={basename || '/'}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="sell" element={<OrdersListPage />} />
          <Route path="stock" element={<StockPage />} />
          <Route path="invoices" element={<InvoicesListPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
