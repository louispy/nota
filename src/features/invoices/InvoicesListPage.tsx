import PageHeader from '@/components/PageHeader'
import PlaceholderCard from '@/components/PlaceholderCard'

export default function InvoicesListPage() {
  return (
    <>
      <PageHeader title="Invoices" subtitle="Billing & payments" />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <PlaceholderCard
          title="Invoicing coming next"
          description="Phase 6: generate from order, partial payments, status flow. Phases 7-10: receipt + A4 templates and printing."
        />
      </div>
    </>
  )
}
