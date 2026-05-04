import PageHeader from '@/components/PageHeader'
import PlaceholderCard from '@/components/PlaceholderCard'

const sections = [
  { title: 'Customers & suppliers', description: 'Phase 3: address book.' },
  { title: 'Templates', description: 'Phase 7: pick + customize built-in receipt and A4 templates.' },
  { title: 'Printers', description: 'Phase 9-10: pair Bluetooth thermal printer, manage profiles, test print.' },
  { title: 'Settings', description: 'Phase 2: business info, currency, defaults.' },
  { title: 'Backup', description: 'Phase 11: export/import full database to/from JSON.' },
  { title: 'Diagnostics', description: 'Phase 11: SW status, IndexedDB size, log buffer.' },
]

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <div className="mx-auto max-w-2xl space-y-3 px-4 py-4">
        {sections.map((s) => (
          <PlaceholderCard key={s.title} title={s.title} description={s.description} />
        ))}
      </div>
    </>
  )
}
