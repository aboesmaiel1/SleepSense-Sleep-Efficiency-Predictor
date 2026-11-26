import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'
import { predictionsApi } from '../api/client'
import BenchmarkBar from '../components/BenchmarkBar'
import CircularGauge from '../components/CircularGauge'
import Footer from '../components/Footer'
import ImpactDriversCard from '../components/ImpactDriversCard'
import Navbar from '../components/Navbar'
import ProgressStepper from '../components/ProgressStepper'
import RecommendationsCard from '../components/RecommendationsCard'
import { useAuth } from '../context/AuthContext'
import {
  buildApiPayload,
  calculateSleepDuration,
  EMPTY_FORM_DATA,
  extractHour,
  formFromPredictionInputs,
  getStageTotal,
  SAMPLE_FORM_DATA,
  TYPICAL_STAGES,
  validateStep1,
  validateStep2,
  validateStep3,
} from '../utils/sleepHelpers'

const AWAKENING_OPTIONS = [
  { label: '0', value: 0 },
  { label: '1', value: 1 },
  { label: '2', value: 2 },
  { label: '3', value: 3 },
  { label: '4+', value: 4 },
]

const CAFFEINE_OPTIONS = [
  { label: '0', value: 0 },
  { label: '25', value: 25 },
  { label: '50', value: 50 },
  { label: '75', value: 75 },
  { label: '100+', value: 100 },
]

const COUNT_0_TO_5 = [0, 1, 2, 3, 4, 5]

function PillOption({ selected, onClick, children, compact = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-1 items-center justify-center rounded-xl border text-[13px] font-semibold transition-all ${
        compact ? 'h-9 px-2' : 'h-10 px-3'
      } ${
        selected
          ? 'border-[#1B5E63] bg-[#E6F1F1] text-[#1B5E63] shadow-[0_0_0_1px_#1B5E63]'
          : 'border-[#E2DFD7] bg-white text-[#4B5659] hover:border-[#B7D4D6] hover:text-[#1A2426]'
      }`}
    >
      {children}
    </button>
  )
}

export default function PredictorPage() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  const [step, setStep] = useState(1)
  const [form, setForm] = useState(EMPTY_FORM_DATA)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [predicting, setPredicting] = useState(false)
  const [result, setResult] = useState(null)

  // Support opening a saved prediction from HistoryPage
  useEffect(() => {
    if (location.state?.loadedPrediction) {
      const saved = location.state.loadedPrediction
      setForm(formFromPredictionInputs(saved.inputs))
      setResult(saved)
      setErrors({})
      setApiError('')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [location.state])

  const updateField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (key === 'bedtime' || key === 'wakeup_time') {
        const autoDur = calculateSleepDuration(
          key === 'bedtime' ? value : prev.bedtime,
          key === 'wakeup_time' ? value : prev.wakeup_time
        )
        if (autoDur) next.sleep_duration = autoDur
      }
      return next
    })
    setErrors((prev) => {
      if (!prev[key] && !prev.stages) return prev
      const copy = { ...prev }
      delete copy[key]
      if (
        key === 'deep_sleep_pct' ||
        key === 'rem_sleep_pct' ||
        key === 'light_sleep_pct'
      ) {
        delete copy.stages
      }
      return copy
    })
  }

  const handleFillSample = () => {
    setForm({ ...SAMPLE_FORM_DATA })
    setErrors({})
    setApiError('')
  }

  const handleUseTypicalStages = () => {
    setForm((prev) => ({
      ...prev,
      deep_sleep_pct: String(TYPICAL_STAGES.deep_sleep_pct),
      rem_sleep_pct: String(TYPICAL_STAGES.rem_sleep_pct),
      light_sleep_pct: String(TYPICAL_STAGES.light_sleep_pct),
    }))
    setErrors((prev) => {
      const copy = { ...prev }
      delete copy.stages
      return copy
    })
  }

  const handleNextStep = (targetStep) => {
    setApiError('')
    if (step === 1) {
      const e = validateStep1(form)
      setErrors(e)
      if (Object.keys(e).length > 0) return
    } else if (step === 2 && targetStep > 2) {
      const e = validateStep2(form)
      setErrors(e)
      if (Object.keys(e).length > 0) return
    }
    setStep(targetStep)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const runPrediction = async () => {
    const e1 = validateStep1(form)
    const e2 = validateStep2(form)
    const e3 = validateStep3(form)
    const allErrors = { ...e1, ...e2, ...e3 }
    setErrors(allErrors)

    if (Object.keys(allErrors).length > 0) {
      if (!result) {
        if (Object.keys(e1).length > 0) setStep(1)
        else if (Object.keys(e2).length > 0) setStep(2)
        else setStep(3)
      }
      return
    }

    setApiError('')
    setPredicting(true)
    try {
      const payload = buildApiPayload(form)
      const data = await predictionsApi.predict(payload)
      setResult(data)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setApiError(err.message || 'Prediction failed. Please check your inputs.')
    } finally {
      setPredicting(false)
    }
  }

  const handleClearAndStartOver = () => {
    setForm(EMPTY_FORM_DATA)
    setResult(null)
    setStep(1)
    setErrors({})
    setApiError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Computed helper stats
  const step1DoneCount = (form.age !== '' ? 1 : 0) + (form.gender ? 1 : 0)
  const step2DoneCount =
    (form.bedtime ? 1 : 0) +
    (form.wakeup_time ? 1 : 0) +
    (form.sleep_duration !== '' ? 1 : 0) +
    (form.awakenings !== null ? 1 : 0) +
    (form.deep_sleep_pct !== '' ? 1 : 0) +
    (form.rem_sleep_pct !== '' ? 1 : 0) +
    (form.light_sleep_pct !== '' ? 1 : 0)
  const step3DoneCount =
    (form.caffeine_intake !== null ? 1 : 0) +
    (form.alcohol_consumption !== null ? 1 : 0) +
    (form.exercise_frequency !== null ? 1 : 0) +
    (form.smoking_status ? 1 : 0)

  const stageTotal = getStageTotal(form)
  const stageTotalValid = Math.abs(stageTotal - 100) <= 0.01
  const bedHr = extractHour(form.bedtime)
  const wakeHr = extractHour(form.wakeup_time)

  // Shared section cards (rendered in both Wizard steps and Split Output Dashboard!)
  const renderProfileCard = (compact = false) => (
    <section className="rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F1F1] text-[#1B5E63]">
            <UserIcon className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-[16px] font-bold text-[#1A2426]">
              1. Personal Profile
            </h2>
            {!compact && (
              <p className="text-[13px] text-[#6B7678]">
                Basic details the model uses to personalise your estimate.
              </p>
            )}
          </div>
        </div>
        {!compact && (
          <span className="shrink-0 rounded-full border border-[#E2DFD7] bg-[#EFECE6] px-2.5 py-1 text-[11px] font-semibold text-[#556164]">
            {step1DoneCount} / 2 done
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Age */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
            Age
          </label>
          <div
            className={`flex h-[46px] items-center rounded-xl border px-3.5 transition-colors focus-within:bg-white ${
              errors.age
                ? 'border-[#B93E32] bg-[#FDECEB]/40'
                : 'border-[#D5D0C5] bg-[#EFECE6] focus-within:border-[#1B5E63]'
            }`}
          >
            <input
              type="number"
              min={9}
              max={69}
              step={1}
              value={form.age}
              onChange={(e) => updateField('age', e.target.value)}
              placeholder="e.g. 32"
              className="w-full bg-transparent text-[15px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none"
            />
            <span className="ml-2 text-[13px] font-medium text-[#6B7678]">
              yrs
            </span>
          </div>
          {errors.age ? (
            <p className="mt-1 text-[12px] font-medium text-[#B93E32]">
              {errors.age}
            </p>
          ) : (
            <p className="mt-1 text-[12px] text-[#6B7678]">
              Valid range: 9–69 years
            </p>
          )}
        </div>

        {/* Gender */}
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
            Gender
          </label>
          <div
            className={`flex h-[46px] items-center gap-1.5 rounded-xl border p-1 ${
              errors.gender
                ? 'border-[#B93E32] bg-[#FDECEB]/40'
                : 'border-[#E2DFD7] bg-[#EFECE6]/75'
            }`}
          >
            {['Female', 'Male'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => updateField('gender', g)}
                className={`flex h-full flex-1 items-center justify-center rounded-lg text-[13px] font-semibold transition-all ${
                  form.gender === g
                    ? 'border border-[#1B5E63] bg-white text-[#1B5E63] shadow-xs'
                    : 'text-[#556164] hover:text-[#1A2426]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          {errors.gender ? (
            <p className="mt-1 text-[12px] font-medium text-[#B93E32]">
              {errors.gender}
            </p>
          ) : (
            <p className="mt-1 text-[12px] text-[#6B7678]">
              Encoded for model (Female / Male)
            </p>
          )}
        </div>
      </div>
    </section>
  )

  const renderSleepCard = (compact = false) => {
    const deepVal = Math.max(0, parseFloat(form.deep_sleep_pct) || 0)
    const remVal = Math.max(0, parseFloat(form.rem_sleep_pct) || 0)
    const lightVal = Math.max(0, parseFloat(form.light_sleep_pct) || 0)
    const barSum = deepVal + remVal + lightVal || 100

    return (
      <section className="rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F1F1] text-[#1B5E63]">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-[16px] font-bold text-[#1A2426]">
                2. Sleep Schedule &amp; Stages
              </h2>
              {!compact && (
                <p className="text-[13px] text-[#6B7678]">
                  When you slept last night and how your sleep was structured.
                </p>
              )}
            </div>
          </div>
          {!compact && (
            <span className="shrink-0 rounded-full border border-[#E2DFD7] bg-[#EFECE6] px-2.5 py-1 text-[11px] font-semibold text-[#556164]">
              {step2DoneCount} / 7 done
            </span>
          )}
        </div>

        {/* Bedtime / Wake-up / Duration */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
              Bedtime
            </label>
            <div
              className={`flex h-[46px] items-center rounded-xl border px-3 transition-colors focus-within:bg-white ${
                errors.bedtime
                  ? 'border-[#B93E32] bg-[#FDECEB]/40'
                  : 'border-[#D5D0C5] bg-[#EFECE6] focus-within:border-[#1B5E63]'
              }`}
            >
              <input
                type="time"
                value={form.bedtime}
                onChange={(e) => updateField('bedtime', e.target.value)}
                className="w-full bg-transparent text-[14px] font-medium text-[#1A2426] outline-none"
              />
              <span className="ml-1 shrink-0 text-[11px] font-semibold text-[#6B7678]">
                {bedHr !== null ? `Hr ${String(bedHr).padStart(2, '0')}` : '--'}
              </span>
            </div>
            {errors.bedtime ? (
              <p className="mt-1 text-[12px] font-medium text-[#B93E32]">
                {errors.bedtime}
              </p>
            ) : (
              <p className="mt-1 text-[12px] text-[#6B7678]">
                Extracts bed hour (0–23)
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
              Wake-up Time
            </label>
            <div
              className={`flex h-[46px] items-center rounded-xl border px-3 transition-colors focus-within:bg-white ${
                errors.wakeup_time
                  ? 'border-[#B93E32] bg-[#FDECEB]/40'
                  : 'border-[#D5D0C5] bg-[#EFECE6] focus-within:border-[#1B5E63]'
              }`}
            >
              <input
                type="time"
                value={form.wakeup_time}
                onChange={(e) => updateField('wakeup_time', e.target.value)}
                className="w-full bg-transparent text-[14px] font-medium text-[#1A2426] outline-none"
              />
              <span className="ml-1 shrink-0 text-[11px] font-semibold text-[#6B7678]">
                {wakeHr !== null ? `Hr ${String(wakeHr).padStart(2, '0')}` : '--'}
              </span>
            </div>
            {errors.wakeup_time ? (
              <p className="mt-1 text-[12px] font-medium text-[#B93E32]">
                {errors.wakeup_time}
              </p>
            ) : (
              <p className="mt-1 text-[12px] text-[#6B7678]">
                Extracts wake hour (0–23)
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-[#1A2426]">
              Sleep Duration
            </label>
            <div
              className={`flex h-[46px] items-center rounded-xl border px-3.5 transition-colors focus-within:bg-white ${
                errors.sleep_duration
                  ? 'border-[#B93E32] bg-[#FDECEB]/40'
                  : 'border-[#D5D0C5] bg-[#EFECE6] focus-within:border-[#1B5E63]'
              }`}
            >
              <input
                type="number"
                min={5}
                max={10}
                step={0.5}
                value={form.sleep_duration}
                onChange={(e) => updateField('sleep_duration', e.target.value)}
                placeholder="Auto"
                className="w-full bg-transparent text-[15px] font-medium text-[#1A2426] placeholder:font-normal placeholder:text-[#7B8587] outline-none"
              />
              <span className="ml-1.5 text-[13px] font-medium text-[#6B7678]">
                hrs
              </span>
            </div>
            {errors.sleep_duration ? (
              <p className="mt-1 text-[12px] font-medium text-[#B93E32]">
                {errors.sleep_duration}
              </p>
            ) : (
              <p className="mt-1 text-[12px] text-[#6B7678]">
                Range: 5.0–10.0 hrs · editable
              </p>
            )}
          </div>
        </div>

        {/* Nighttime Awakenings */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-[13px] font-semibold text-[#1A2426]">
              Nighttime Awakenings
            </label>
            <span className="text-[12px] text-[#6B7678]">
              Times woken during sleep (0–4)
            </span>
          </div>
          <div className="flex gap-2">
            {AWAKENING_OPTIONS.map((opt) => (
              <PillOption
                key={opt.label}
                selected={form.awakenings === opt.value}
                onClick={() => updateField('awakenings', opt.value)}
              >
                {opt.label}
              </PillOption>
            ))}
          </div>
          {errors.awakenings ? (
            <p className="mt-1.5 text-[12px] font-medium text-[#B93E32]">
              {errors.awakenings}
            </p>
          ) : (
            !compact && (
              <p className="mt-1.5 text-[12px] text-[#6B7678]">
                Count only the times you fully woke up and remember it.
              </p>
            )
          )}
        </div>

        {/* Sleep Stage Breakdown */}
        <div
          className={`mt-5 rounded-2xl border p-4 ${
            errors.stages
              ? 'border-[#B93E32]/50 bg-[#FDECEB]/25'
              : 'border-[#E2DFD7] bg-[#F5F3EE]/60'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-bold text-[#1A2426]">
              Sleep Stage Breakdown
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseTypicalStages}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#B7D4D6] bg-white px-3 py-1 text-[12px] font-semibold text-[#1B5E63] transition-colors hover:bg-[#E6F1F1]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {compact ? 'Auto-fill typical' : "Don't know? Use typical values"}
              </button>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  stageTotalValid
                    ? 'bg-[#E6F4EE] text-[#247A5B]'
                    : stageTotal > 0
                      ? 'bg-[#FDF3E4] text-[#C07321]'
                      : 'border border-[#E2DFD7] bg-white text-[#6B7678]'
                }`}
              >
                Total: {stageTotal}%
              </span>
            </div>
          </div>

          {/* Stacked visual bar when values exist */}
          {stageTotal > 0 ? (
            <div className="mt-3.5 flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-[#E2DFD7]">
              <div
                className="h-full rounded-full bg-[#1B5E63] transition-all duration-300"
                style={{ width: `${(deepVal / barSum) * 100}%` }}
              />
              <div
                className="h-full rounded-full bg-[#C77B58] transition-all duration-300"
                style={{ width: `${(remVal / barSum) * 100}%` }}
              />
              <div
                className="h-full rounded-full bg-[#6E9EB0] transition-all duration-300"
                style={{ width: `${(lightVal / barSum) * 100}%` }}
              />
            </div>
          ) : (
            !compact && (
              <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#B7D4D6] bg-[#E6F1F1]/75 p-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E63]" />
                <p className="text-[12px] leading-relaxed text-[#4B5659]">
                  Find these % values in your sleep tracker app (Apple Watch,
                  Fitbit, Oura, Samsung Health). No tracker? Click{' '}
                  <strong className="font-semibold text-[#1B5E63]">
                    Use typical values
                  </strong>{' '}
                  — we&apos;ll fill dataset averages (Deep 53%, REM 23%, Light 24%).
                </p>
              </div>
            )
          )}

          {/* 3 Stage Tiles */}
          <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                key: 'deep_sleep_pct',
                label: 'Deep Sleep',
                avg: 'Avg 53%',
                dot: 'bg-[#1B5E63]',
              },
              {
                key: 'rem_sleep_pct',
                label: 'REM Sleep',
                avg: 'Avg 23%',
                dot: 'bg-[#C77B58]',
              },
              {
                key: 'light_sleep_pct',
                label: 'Light Sleep',
                avg: 'Avg 24%',
                dot: 'bg-[#6E9EB0]',
              },
            ].map((stage) => (
              <div
                key={stage.key}
                className="rounded-xl border border-[#E2DFD7] bg-white p-3 transition-colors focus-within:border-[#1B5E63]"
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                  <span className="text-[12px] font-semibold text-[#4B5659]">
                    {stage.label}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={form[stage.key]}
                      onChange={(e) => updateField(stage.key, e.target.value)}
                      placeholder="--"
                      className="w-14 bg-transparent text-[20px] font-bold text-[#1A2426] placeholder:text-[#9AA3A5] outline-none"
                    />
                    <span className="text-[14px] font-bold text-[#6B7678]">
                      %
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[#7B8587]">
                    {stage.avg}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {errors.stages && (
            <p className="mt-2.5 text-[12px] font-medium text-[#B93E32]">
              {errors.stages}
            </p>
          )}
        </div>
      </section>
    )
  }

  const renderHabitsCard = (compact = false) => (
    <section className="rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F1F1] text-[#1B5E63]">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-[16px] font-bold text-[#1A2426]">
              3. Daily Lifestyle Habits
            </h2>
            {!compact && (
              <p className="text-[13px] text-[#6B7678]">
                Your habits from the last 24 hours that can affect sleep.
              </p>
            )}
          </div>
        </div>
        {!compact && (
          <span className="shrink-0 rounded-full border border-[#E2DFD7] bg-[#EFECE6] px-2.5 py-1 text-[11px] font-semibold text-[#556164]">
            {step3DoneCount} / 4 done
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Caffeine */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-[13px] font-semibold text-[#1A2426]">
              Caffeine Intake
            </label>
            <span className="text-[12px] text-[#6B7678]">mg/day (0–200)</span>
          </div>
          <div className="flex gap-1.5">
            {CAFFEINE_OPTIONS.map((opt) => (
              <PillOption
                key={opt.label}
                compact
                selected={form.caffeine_intake === opt.value}
                onClick={() => updateField('caffeine_intake', opt.value)}
              >
                {opt.label}
              </PillOption>
            ))}
          </div>
          {errors.caffeine_intake ? (
            <p className="mt-1.5 text-[12px] font-medium text-[#B93E32]">
              {errors.caffeine_intake}
            </p>
          ) : (
            !compact && (
              <p className="mt-1.5 text-[11.5px] text-[#6B7678]">
                1 cup of coffee ≈ 95 mg · 1 cup of tea ≈ 25–50 mg
              </p>
            )
          )}
        </div>

        {/* Alcohol */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-[13px] font-semibold text-[#1A2426]">
              Alcohol
            </label>
            <span className="text-[12px] text-[#6B7678]">drinks (0–5)</span>
          </div>
          <div className="flex gap-1.5">
            {COUNT_0_TO_5.map((n) => (
              <PillOption
                key={n}
                compact
                selected={form.alcohol_consumption === n}
                onClick={() => updateField('alcohol_consumption', n)}
              >
                {n}
              </PillOption>
            ))}
          </div>
          {errors.alcohol_consumption ? (
            <p className="mt-1.5 text-[12px] font-medium text-[#B93E32]">
              {errors.alcohol_consumption}
            </p>
          ) : (
            !compact && (
              <p className="mt-1.5 text-[11.5px] text-[#6B7678]">
                Standard drinks in the 24 hours before bed.
              </p>
            )
          )}
        </div>

        {/* Exercise */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-[13px] font-semibold text-[#1A2426]">
              Exercise
            </label>
            <span className="text-[12px] text-[#6B7678]">days/wk (0–5)</span>
          </div>
          <div className="flex gap-1.5">
            {COUNT_0_TO_5.map((n) => (
              <PillOption
                key={n}
                compact
                selected={form.exercise_frequency === n}
                onClick={() => updateField('exercise_frequency', n)}
              >
                {n}
              </PillOption>
            ))}
          </div>
          {errors.exercise_frequency ? (
            <p className="mt-1.5 text-[12px] font-medium text-[#B93E32]">
              {errors.exercise_frequency}
            </p>
          ) : (
            !compact && (
              <p className="mt-1.5 text-[11.5px] text-[#6B7678]">
                Days with 30+ minutes of activity this week.
              </p>
            )
          )}
        </div>

        {/* Smoking */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-[13px] font-semibold text-[#1A2426]">
              Smoking Status
            </label>
            <span className="text-[12px] text-[#6B7678]">Current habit</span>
          </div>
          <div
            className={`flex h-[42px] items-center gap-1.5 rounded-xl border p-1 ${
              errors.smoking_status
                ? 'border-[#B93E32] bg-[#FDECEB]/40'
                : 'border-[#E2DFD7] bg-[#EFECE6]/75'
            }`}
          >
            {['Non-Smoker', 'Smoker'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => updateField('smoking_status', st)}
                className={`flex h-full flex-1 items-center justify-center rounded-lg text-[13px] font-semibold transition-all ${
                  form.smoking_status === st
                    ? 'border border-[#1B5E63] bg-white text-[#1B5E63] shadow-xs'
                    : 'text-[#556164] hover:text-[#1A2426]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          {errors.smoking_status ? (
            <p className="mt-1.5 text-[12px] font-medium text-[#B93E32]">
              {errors.smoking_status}
            </p>
          ) : (
            !compact && (
              <p className="mt-1.5 text-[11.5px] text-[#6B7678]">
                Do you currently smoke or vape?
              </p>
            )
          )}
        </div>
      </div>
    </section>
  )

  // ================================================================
  // VIEW B: SPLIT 2-COLUMN PREDICTION OUTPUT DASHBOARD
  // ================================================================
  if (result) {
    const categoryBadgeStyle =
      result.efficiency_percentage >= 85
        ? 'bg-[#1D3238] text-[#5EC9A2]'
        : result.efficiency_percentage >= 75
          ? 'bg-[#1D3238] text-[#83CFD5]'
          : result.efficiency_percentage >= 65
            ? 'bg-[#2C281E] text-[#E6A756]'
            : 'bg-[#321F21] text-[#E58478]'

    const categoryDotStyle =
      result.efficiency_percentage >= 85
        ? 'bg-[#5EC9A2]'
        : result.efficiency_percentage >= 75
          ? 'bg-[#83CFD5]'
          : result.efficiency_percentage >= 65
            ? 'bg-[#E6A756]'
            : 'bg-[#E58478]'

    return (
      <div className="flex min-h-screen flex-col bg-[#F5F3EE]">
        <Navbar showResetButton onReset={handleClearAndStartOver} />

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {/* Header Row */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-[28px] font-bold tracking-tight text-[#1A2426]">
                Sleep Efficiency Predictor
              </h1>
              <p className="mt-1 text-[14px] text-[#556164]">
                Adjust any sleep schedule or lifestyle habit below and re-predict
                to see live efficiency changes.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-[#E2DFD7] bg-white px-4 py-2 text-[12.5px] font-semibold text-[#1A2426] shadow-xs sm:self-auto">
              <ShieldCheck className="h-4 w-4 text-[#247A5B]" />
              Model RMSE ±{result.benchmark?.model_rmse_pct ?? 4.2}% ·{' '}
              {result.benchmark?.cleaned_profiles ?? 370} Sleep Profiles
            </div>
          </div>

          {apiError && (
            <div className="mt-5 rounded-xl border border-[#B93E32]/25 bg-[#FDECEB] px-4 py-3 text-[13px] font-medium text-[#B93E32]">
              {apiError}
            </div>
          )}

          {!isAuthenticated && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B7D4D6] bg-[#E6F1F1]/70 px-4 py-3 text-[13px] text-[#1A2426]">
              <span>
                Browsing as guest — sign in or create an account to save
                predictions and track your sleep trend over time.
              </span>
              <Link
                to="/register"
                className="font-semibold text-[#1B5E63] underline-offset-2 hover:underline"
              >
                Save future predictions →
              </Link>
            </div>
          )}

          {/* 2-Column Dashboard Grid */}
          <div className="mt-6 grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
            {/* Left Column: Compact Editable Form Cards */}
            <div className="space-y-5 lg:col-span-7">
              {renderProfileCard(true)}
              {renderSleepCard(true)}
              {renderHabitsCard(true)}

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={runPrediction}
                  disabled={predicting}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B5E63] px-6 text-[15px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D] disabled:opacity-60"
                >
                  {predicting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Re-calculating...
                    </>
                  ) : (
                    <>
                      Re-Predict Sleep Efficiency
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClearAndStartOver}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#D5D0C5] bg-white px-5 text-[14px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:text-[#1B5E63]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Clear &amp; Start Over
                </button>
              </div>
            </div>

            {/* Right Column: Score Card + Drivers + Recommendations */}
            <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
              {/* Dark Score Card */}
              <div className="rounded-[20px] bg-[#132226] p-7 text-[#F7F5EF] shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9BB2B8]">
                    Predicted Efficiency
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${categoryBadgeStyle}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${categoryDotStyle}`} />
                    {result.sleep_category}
                  </span>
                </div>

                <div className="my-6">
                  <CircularGauge
                    percentage={result.efficiency_percentage}
                    score={result.predicted_efficiency}
                  />
                </div>

                <BenchmarkBar benchmark={result.benchmark} />

                {result.saved && (
                  <div className="mt-4 flex items-center justify-between text-[12px] text-[#9BB2B8]">
                    <span className="inline-flex items-center gap-1.5 text-[#5EC9A2]">
                      <Check className="h-3.5 w-3.5" />
                      Saved to My History
                    </span>
                    <Link
                      to="/history"
                      className="font-semibold text-[#F7F5EF] hover:text-[#5EC9A2]"
                    >
                      View History →
                    </Link>
                  </div>
                )}
              </div>

              <ImpactDriversCard drivers={result.impact_drivers} />

              <RecommendationsCard recommendations={result.recommendations} />
            </aside>
          </div>
        </main>

        <Footer maxWidthClass="max-w-[1200px]" />
      </div>
    )
  }

  // ================================================================
  // VIEW A: 3-STEP GUIDED WIZARD
  // ================================================================
  const stepMeta = {
    1: {
      pill: 'Step 1 of 3 · Personal Profile',
      heading: 'Tell Us About Yourself',
      subtitle:
        'Basic demographic details help our Random Forest model personalize your sleep efficiency baseline.',
      stepperText: 'Step 1 of 3 · 2 questions · ~20 sec',
    },
    2: {
      pill: 'Step 2 of 3 · Sleep Schedule & Stages',
      heading: 'Your Sleep Schedule & Stages',
      subtitle:
        'Share when you went to bed, how many times you woke up, and your sleep stage percentages.',
      stepperText: 'Step 2 of 3 · 7 questions · ~30 sec',
    },
    3: {
      pill: 'Step 3 of 3 · Final Step',
      heading: 'Daily Lifestyle Habits',
      subtitle:
        'Tell us about your caffeine, alcohol, exercise, and smoking habits — then calculate your efficiency.',
      stepperText: 'Step 3 of 3 · 4 questions · Final step',
    },
  }[step]

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE]">
      <Navbar />

      <main className="mx-auto w-full max-w-[780px] flex-1 px-4 py-10 sm:px-0">
        {/* Step Hero Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B7D4D6] bg-[#E6F1F1] px-3.5 py-1 text-[12px] font-semibold text-[#1B5E63]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1B5E63]" />
            {stepMeta.pill}
          </div>
          <h1 className="mt-3 text-[30px] font-bold tracking-tight text-[#1A2426] sm:text-[34px]">
            {stepMeta.heading}
          </h1>
          <p className="mx-auto mt-2 max-w-[600px] text-[15px] leading-relaxed text-[#556164]">
            {stepMeta.subtitle}
          </p>
        </div>

        {/* Progress Stepper */}
        <div className="mt-6">
          <ProgressStepper
            activeStep={step}
            metaText={stepMeta.stepperText}
            onSelectStep={(s) => setStep(s)}
          />
        </div>

        {apiError && (
          <div className="mt-5 rounded-xl border border-[#B93E32]/25 bg-[#FDECEB] px-4 py-3 text-[13px] font-medium text-[#B93E32]">
            {apiError}
          </div>
        )}

        {/* Active Step Card */}
        <div className="mt-6 space-y-5">
          {step === 1 && (
            <>
              {renderProfileCard(false)}

              <div className="flex items-start gap-3 rounded-xl border border-[#B7D4D6] bg-[#E6F1F1]/75 px-4 py-3.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E63]" />
                <p className="text-[13px] leading-relaxed text-[#4B5659]">
                  <strong className="font-semibold text-[#1A2426]">
                    Why we ask this:
                  </strong>{' '}
                  Age and biological sex calibrate your baseline deep and REM
                  sleep distribution across our 370-profile Random Forest
                  dataset.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleNextStep(2)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B5E63] px-6 text-[15px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D]"
                >
                  Continue to Sleep Schedule
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleFillSample}
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-[#D5D0C5] bg-white px-5 text-[14px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:text-[#1B5E63]"
                >
                  Fill Sample Data
                </button>
              </div>
              <p className="text-center text-[12px] text-[#6B7678]">
                Your answers are kept as you move between steps.
              </p>
            </>
          )}

          {step === 2 && (
            <>
              {renderSleepCard(false)}

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setErrors({})
                    setStep(1)
                  }}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#D5D0C5] bg-white px-5 text-[14px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:text-[#1B5E63]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Profile
                </button>
                <button
                  type="button"
                  onClick={() => handleNextStep(3)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B5E63] px-6 text-[15px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D]"
                >
                  Continue to Lifestyle Habits
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <p className="text-center text-[12px] text-[#6B7678]">
                Step 1 (Personal Profile) saved · You can go back to edit at any
                time.
              </p>
            </>
          )}

          {step === 3 && (
            <>
              {renderHabitsCard(false)}

              {/* Completed Steps Summary Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2DFD7] bg-[#E6F4EE] px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-semibold text-[#1A2426]">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-[#247A5B]" />
                    Profile completed (Age {form.age || '—'} · {form.gender || '—'})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-[#247A5B]" />
                    Sleep completed ({form.sleep_duration || '—'} hrs ·{' '}
                    {stageTotal}%)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setErrors({})
                    setStep(1)
                  }}
                  className="text-[12.5px] font-semibold text-[#1B5E63] hover:text-[#14494D]"
                >
                  Edit previous
                </button>
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setErrors({})
                    setStep(2)
                  }}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#D5D0C5] bg-white px-5 text-[14px] font-semibold text-[#1A2426] transition-colors hover:border-[#1B5E63] hover:text-[#1B5E63]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Sleep
                </button>
                <button
                  type="button"
                  onClick={runPrediction}
                  disabled={predicting}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1B5E63] px-6 text-[15px] font-semibold text-white shadow-cta transition-colors hover:bg-[#14494D] disabled:opacity-60"
                >
                  {predicting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Predicting Sleep Efficiency...
                    </>
                  ) : (
                    <>
                      Predict Sleep Efficiency
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
              <p className="text-center text-[12px] text-[#6B7678]">
                Missing answers will be highlighted when you click Predict ·
                Your answers are only used to calculate this estimate.
              </p>
            </>
          )}
        </div>
      </main>

      <Footer maxWidthClass="max-w-[780px]" />
    </div>
  )
}
