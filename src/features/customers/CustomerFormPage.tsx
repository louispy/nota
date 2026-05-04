import { db } from '@/db'
import PartyFormPage from '@/features/parties/PartyFormPage'

export default function CustomerFormPage() {
  return <PartyFormPage kind="Customer" basePath="/customers" table={db.customers} />
}
