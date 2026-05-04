import PageHeader from '@/components/PageHeader'
import PlaceholderCard from '@/components/PlaceholderCard'

export default function StockPage() {
  return (
    <>
      <PageHeader title="Stock" subtitle="Products & inventory" />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        <PlaceholderCard
          title="Catalog coming next"
          description="Phase 3: products, categories, suppliers. Phase 4: incoming stock + movement history."
        />
      </div>
    </>
  )
}
