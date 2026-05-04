import { Outlet } from 'react-router-dom'
import BottomNav from './BottomNav'
import UpdatePrompt from './UpdatePrompt'

export default function AppLayout() {
  return (
    <div className="flex min-h-full flex-col">
      <UpdatePrompt />
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
