import { RouterProvider } from 'react-router-dom'
import { AdminProvider } from './features/admin/AdminContext'
import { router } from './routes/router'

function App() {
  return (
    <AdminProvider>
      <RouterProvider router={router} />
    </AdminProvider>
  )
}

export default App
