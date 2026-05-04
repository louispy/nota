import { db } from '@/db'
import PartyFormPage from '@/features/parties/PartyFormPage'

export default function SupplierFormPage() {
  return <PartyFormPage kind="Supplier" basePath="/suppliers" table={db.suppliers} />
}
