import PageHeader from '@/components/PageHeader'
import PlaceholderCard from '@/components/PlaceholderCard'

export default function OrdersListPage() {
  return (
    <>
      <PageHeader title="Sell" subtitle="Orders" />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <PlaceholderCard
          title="Order builder coming next"
          description="Phase 5: scan-to-add with @zxing/browser, line items, discounts, tax. Confirms a sale and decrements stock."
        />
      </div>
    </>
  )
}
