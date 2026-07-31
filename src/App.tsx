import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './Layout'
import DashboardPage from './features/dashboard/DashboardPage'
import ReceiptCapturePage from './features/receipt-capture/ReceiptCapturePage'
import ManualEntryPage from './features/manual-entry/ManualEntryPage'
import TransactionsPage from './features/transactions/TransactionsPage'
import SettingsPage from './features/settings/SettingsPage'
import './App.css'

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="capture" element={<ReceiptCapturePage />} />
          <Route path="entry" element={<ManualEntryPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
