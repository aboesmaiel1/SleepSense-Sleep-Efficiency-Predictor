import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Calendar,
  ExternalLink,
  Loader2,
  Minus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { predictionsApi } from '../api/client'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import { formatDateShort, formatTime12h } from '../utils/sleepHelpers'

export default function HistoryPage() {
  const { isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await predictionsApi.history()
      setData(res)
    } catch (err) {
      setError(err.message || 'Unable to load saved predictions.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    fetchHistory()
  }, [authLoading, isAuthenticated, fetchHistory])

  const handleDelete = async (id) => {
    setDeletingId(id)
    setError('')
    try {
      await predictionsApi.deleteById(id)
      await fetchHistory()
    } catch (err) {
      setError(err.message || 'Could not delete prediction.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleOpenInDashboard = (pred) => {
    navigate('/', { state: { loadedPrediction: pred } })
  }

  const categoryBadge = (pct) => {
    if (pct >= 85) return 'bg-[#E6F4EE] text-[#247A5B]'
    if (pct >= 75) return 'bg-[#E6F1F1] text-[#1B5E63]'
    if (pct >= 65) return 'bg-[#FDF3E4] text-[#C07321]'
    return 'bg-[#FDECEB] text-[#B93E32]'
  }

  const summary = data?.summary
  const predictions = data?.predictions || []

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#B7D4D6] bg-[#E6F1F1] px-3 py-1 text-[12px] font-semibold text-[#1B5E63]">
              Saved Predictions
            </span>
            <h1 className="mt-2.5 text-[30px] font-bold tracking-tight text-[#1A2426]">
              My Sleep Efficiency History
            </h1>
            <p className="mt-1 text-[14px] text-[#556164]">
              Review past forecasts, monitor your efficiency trend, or reopen
              any entry to run what-if scenarios.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1B5E63] px-5 text-[14px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D]"
          >
            New Prediction
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {!authLoading && !isAuthenticated ? (
          <div className="mt-8 rounded-2xl border border-[#E2DFD7] bg-white p-10 text-center shadow-card">
            <h2 className="text-[20px] font-bold text-[#1A2426]">
              Sign in to view your prediction history
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[14px] text-[#556164]">
              Creating a free SleepSense account automatically saves every
              forecast and tracks your sleep efficiency improvements over time.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login"
                className="inline-flex h-11 items-center rounded-xl bg-[#1B5E63] px-6 text-[14px] font-semibold text-white shadow-cta hover:bg-[#14494D]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex h-11 items-center rounded-xl border border-[#D5D0C5] bg-white px-6 text-[14px] font-semibold text-[#1A2426] hover:border-[#1B5E63]"
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div className="mt-12 flex items-center justify-center gap-2.5 text-[14px] font-medium text-[#556164]">
            <Loader2 className="h-5 w-5 animate-spin text-[#1B5E63]" />
            Loading your sleep history...
          </div>
        ) : (
          <>
            {error && (
              <div className="mt-6 rounded-xl border border-[#B93E32]/25 bg-[#FDECEB] px-4 py-3 text-[13px] font-medium text-[#B93E32]">
                {error}
              </div>
            )}

            {/* Summary KPI Cards */}
            {summary && (
              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold uppercase tracking-wide text-[#6B7678]">
                      Total Predictions
                    </span>
                    <Calendar className="h-4 w-4 text-[#1B5E63]" />
                  </div>
                  <p className="mt-2.5 text-[28px] font-extrabold text-[#1A2426]">
                    {summary.total_predictions}
                  </p>
                  <p className="mt-1 text-[12px] text-[#6B7678]">
                    Saved sleep logs
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold uppercase tracking-wide text-[#6B7678]">
                      Average Efficiency
                    </span>
                    <BarChart3 className="h-4 w-4 text-[#1B5E63]" />
                  </div>
                  <p className="mt-2.5 text-[28px] font-extrabold text-[#1A2426]">
                    {summary.average_efficiency !== null
                      ? `${summary.average_efficiency}%`
                      : '—'}
                  </p>
                  <p className="mt-1 text-[12px] text-[#6B7678]">
                    Dataset average: 79%
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold uppercase tracking-wide text-[#6B7678]">
                      Best Score
                    </span>
                    <Trophy className="h-4 w-4 text-[#247A5B]" />
                  </div>
                  <p className="mt-2.5 text-[28px] font-extrabold text-[#247A5B]">
                    {summary.best_efficiency !== null
                      ? `${summary.best_efficiency}%`
                      : '—'}
                  </p>
                  <p className="mt-1 text-[12px] text-[#6B7678]">
                    Personal peak forecast
                  </p>
                </div>

                <div className="rounded-2xl bg-[#132226] p-5 text-[#F7F5EF] shadow-card">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold uppercase tracking-wide text-[#9BB2B8]">
                      Recent Trend
                    </span>
                    {summary.trend_direction === 'improving' ? (
                      <TrendingUp className="h-4 w-4 text-[#5EC9A2]" />
                    ) : summary.trend_direction === 'declining' ? (
                      <TrendingDown className="h-4 w-4 text-[#E6A756]" />
                    ) : (
                      <Minus className="h-4 w-4 text-[#9BB2B8]" />
                    )}
                  </div>
                  <p className="mt-2.5 text-[28px] font-extrabold text-[#F7F5EF]">
                    {summary.improvement_trend !== null
                      ? `${summary.improvement_trend > 0 ? '+' : ''}${summary.improvement_trend}%`
                      : '—'}
                  </p>
                  <p className="mt-1 text-[12px] capitalize text-[#9BB2B8]">
                    {summary.trend_direction === 'insufficient_data'
                      ? 'Log 2+ entries to track'
                      : `${summary.trend_direction} vs earlier avg`}
                  </p>
                </div>
              </div>
            )}

            {/* Empty or Table List */}
            {predictions.length === 0 ? (
              <div className="mt-7 rounded-2xl border border-[#E2DFD7] bg-white p-10 text-center shadow-card">
                <h3 className="text-[18px] font-bold text-[#1A2426]">
                  No saved predictions yet
                </h3>
                <p className="mt-1.5 text-[14px] text-[#556164]">
                  Run your first 3-step sleep efficiency forecast and it will
                  appear right here.
                </p>
                <Link
                  to="/"
                  className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#1B5E63] px-5 text-[14px] font-semibold text-white shadow-cta hover:bg-[#14494D]"
                >
                  Start First Prediction
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="mt-7 overflow-hidden rounded-2xl border border-[#E2DFD7] bg-white shadow-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#E2DFD7] bg-[#F5F3EE]/80 text-[11px] font-bold uppercase tracking-wider text-[#6B7678]">
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Efficiency</th>
                        <th className="px-5 py-3.5">Schedule</th>
                        <th className="px-5 py-3.5">Stages (D / R / L)</th>
                        <th className="px-5 py-3.5">Habits</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2DFD7] text-[13px]">
                      {predictions.map((p) => (
                        <tr
                          key={p.id}
                          className="transition-colors hover:bg-[#F5F3EE]/45"
                        >
                          <td className="px-5 py-4 text-[#4B5659]">
                            <p className="font-semibold text-[#1A2426]">
                              {formatDateShort(p.created_at)}
                            </p>
                            <p className="text-[11.5px] text-[#6B7678]">
                              Age {p.inputs.age} · {p.inputs.gender}
                            </p>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <span className="text-[18px] font-extrabold text-[#1A2426]">
                                {p.efficiency_percentage}%
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${categoryBadge(
                                  p.efficiency_percentage
                                )}`}
                              >
                                {p.sleep_category}
                              </span>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-[#4B5659]">
                            <p className="font-semibold text-[#1A2426]">
                              {p.inputs.sleep_duration} hrs · {p.inputs.awakenings}×
                              wake
                            </p>
                            <p className="text-[11.5px] text-[#6B7678]">
                              {formatTime12h(p.inputs.bedtime)} →{' '}
                              {formatTime12h(p.inputs.wakeup_time)}
                            </p>
                          </td>
                          <td className="px-5 py-4 font-medium text-[#1A2426]">
                            <span className="text-[#1B5E63]">
                              {p.inputs.deep_sleep_pct}%
                            </span>{' '}
                            /{' '}
                            <span className="text-[#C77B58]">
                              {p.inputs.rem_sleep_pct}%
                            </span>{' '}
                            /{' '}
                            <span className="text-[#6E9EB0]">
                              {p.inputs.light_sleep_pct}%
                            </span>
                          </td>
                          <td className="px-5 py-4 text-[12px] text-[#556164]">
                            {p.inputs.caffeine_intake}mg caf ·{' '}
                            {p.inputs.alcohol_consumption} alc ·{' '}
                            {p.inputs.exercise_frequency}d ex ·{' '}
                            {p.inputs.smoking_status}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenInDashboard(p)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#B7D4D6] bg-[#E6F1F1] px-3 text-[12px] font-semibold text-[#1B5E63] transition-colors hover:bg-[#1B5E63] hover:text-white"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Inspect
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === p.id}
                                onClick={() => handleDelete(p.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2DFD7] text-[#6B7678] transition-colors hover:border-[#B93E32]/40 hover:bg-[#FDECEB] hover:text-[#B93E32] disabled:opacity-50"
                                title="Delete prediction"
                              >
                                {deletingId === p.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <Footer maxWidthClass="max-w-[1120px]" />
    </div>
  )
}
