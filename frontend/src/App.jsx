import { Navigate, Route, Routes } from 'react-router-dom'
import DatasetPage from './pages/DatasetPage'
import HistoryPage from './pages/HistoryPage'
import HowItWorksPage from './pages/HowItWorksPage'
import LoginPage from './pages/LoginPage'
import PredictorPage from './pages/PredictorPage'
import RegisterPage from './pages/RegisterPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<PredictorPage />} />
      <Route path="/predictor" element={<PredictorPage />} />
      <Route path="/history" element={<HistoryPage />} />
      <Route path="/how-it-works" element={<HowItWorksPage />} />
      <Route path="/dataset" element={<DatasetPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
