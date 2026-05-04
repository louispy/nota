import { db } from '@/db'
import PartyListPage from '@/features/parties/PartyListPage'

export default function SuppliersListPage() {
  return <PartyListPage title="Suppliers" basePath="/suppliers" table={db.suppliers} />
}
