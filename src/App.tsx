import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from '@/components/AppLayout'
import HomePage from '@/features/home/HomePage'
import OrdersListPage from '@/features/orders/OrdersListPage'
import OrderFormPage from '@/features/orders/OrderFormPage'
import OrderDetailPage from '@/features/orders/OrderDetailPage'
import ProductsListPage from '@/features/products/ProductsListPage'
import ProductFormPage from '@/features/products/ProductFormPage'
import CategoriesPage from '@/features/categories/CategoriesPage'
import IncomingStockListPage from '@/features/incoming/IncomingStockListPage'
import IncomingStockFormPage from '@/features/incoming/IncomingStockFormPage'
import IncomingStockDetailPage from '@/features/incoming/IncomingStockDetailPage'
import CustomersListPage from '@/features/customers/CustomersListPage'
import CustomerFormPage from '@/features/customers/CustomerFormPage'
import SuppliersListPage from '@/features/suppliers/SuppliersListPage'
import SupplierFormPage from '@/features/suppliers/SupplierFormPage'
import InvoicesListPage from '@/features/invoices/InvoicesListPage'
import InvoiceDetailPage from '@/features/invoices/InvoiceDetailPage'
import TemplatesPage from '@/features/templates/TemplatesPage'
import TemplateEditPage from '@/features/templates/TemplateEditPage'
import PrintersPage from '@/features/printers/PrintersPage'
import BackupPage from '@/features/backup/BackupPage'
import DiagnosticsPage from '@/features/diagnostics/DiagnosticsPage'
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
          <Route path="sell/new" element={<OrderFormPage />} />
          <Route path="sell/:id" element={<OrderDetailPage />} />
          <Route path="stock" element={<ProductsListPage />} />
          <Route path="stock/categories" element={<CategoriesPage />} />
          <Route path="stock/products/new" element={<ProductFormPage />} />
          <Route path="stock/products/:id" element={<ProductFormPage />} />
          <Route path="stock/incoming" element={<IncomingStockListPage />} />
          <Route path="stock/incoming/new" element={<IncomingStockFormPage />} />
          <Route path="stock/incoming/:id" element={<IncomingStockDetailPage />} />
          <Route path="customers" element={<CustomersListPage />} />
          <Route path="customers/new" element={<CustomerFormPage />} />
          <Route path="customers/:id" element={<CustomerFormPage />} />
          <Route path="suppliers" element={<SuppliersListPage />} />
          <Route path="suppliers/new" element={<SupplierFormPage />} />
          <Route path="suppliers/:id" element={<SupplierFormPage />} />
          <Route path="invoices" element={<InvoicesListPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailPage />} />
          <Route path="templates" element={<TemplatesPage />} />
          <Route path="templates/:id" element={<TemplateEditPage />} />
          <Route path="printers" element={<PrintersPage />} />
          <Route path="backup" element={<BackupPage />} />
          <Route path="diagnostics" element={<DiagnosticsPage />} />
          <Route path="more" element={<MorePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
