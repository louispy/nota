import { db } from '@/db'
import PartyListPage from '@/features/parties/PartyListPage'

export default function CustomersListPage() {
  return <PartyListPage title="Customers" basePath="/customers" table={db.customers} />
}
