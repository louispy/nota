import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '@/components/AppLayout'
import HomePage from '@/features/home/HomePage'
import OrdersListPage from '@/features/orders/OrdersListPage'
import ProductsListPage from '@/features/products/ProductsListPage'
import ProductFormPage from '@/features/products/ProductFormPage'
import CategoriesPage from '@/features/categories/CategoriesPage'
import CustomersListPage from '@/features/customers/CustomersListPage'
import CustomerFormPage from '@/features/customers/CustomerFormPage'
import SuppliersListPage from '@/features/suppliers/SuppliersListPage'
import SupplierFormPage from '@/features/suppliers/SupplierFormPage'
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
          <Route path="stock" element={<ProductsListPage />} />
          <Route path="stock/categories" element={<CategoriesPage />} />
          <Route path="stock/products/new" element={<ProductFormPage />} />
          <Route path="stock/products/:id" element={<ProductFormPage />} />
          <Route path="customers" element={<CustomersListPage />} />
          <Route path="customers/new" element={<CustomerFormPage />} />
          <Route path="customers/:id" element={<CustomerFormPage />} />
          <Route path="suppliers" element={<SuppliersListPage />} />
          <Route path="suppliers/new" element={<SupplierFormPage />} />
          <Route path="suppliers/:id" element={<SupplierFormPage />} />
          <Route path="invoices" element={<InvoicesListPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
