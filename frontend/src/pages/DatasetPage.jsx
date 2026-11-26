import { Link } from 'react-router-dom'
import { ArrowRight, Database, Filter, Table2 } from 'lucide-react'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'

const FEATURES_TABLE = [
  { idx: 1, name: 'Age', type: 'Integer', range: '9 – 69 yrs', mean: '40.8 yrs', group: 'Profile' },
  { idx: 2, name: 'Sleep duration', type: 'Float', range: '5.0 – 10.0 hrs', mean: '7.46 hrs', group: 'Sleep' },
  { idx: 3, name: 'REM sleep percentage', type: 'Float', range: '0 – 100%', mean: '22.6%', group: 'Sleep' },
  { idx: 4, name: 'Deep sleep percentage', type: 'Float', range: '0 – 100%', mean: '52.8%', group: 'Sleep' },
  { idx: 5, name: 'Light sleep percentage', type: 'Float', range: '0 – 100%', mean: '24.6%', group: 'Sleep' },
  { idx: 6, name: 'Awakenings', type: 'Float', range: '0 – 4 times', mean: '1.63×', group: 'Sleep' },
  { idx: 7, name: 'Caffeine consumption', type: 'Float', range: '0 – 200 mg', mean: '21.0 mg', group: 'Habits' },
  { idx: 8, name: 'Alcohol consumption', type: 'Float', range: '0 – 5 drinks', mean: '1.17 drinks', group: 'Habits' },
  { idx: 9, name: 'Exercise frequency', type: 'Float', range: '0 – 5 days/wk', mean: '1.76 days', group: 'Habits' },
  { idx: 10, name: 'sex (Gender)', type: 'Binary (0/1)', range: 'Female=0, Male=1', mean: '49.7% Male', group: 'Profile' },
  { idx: 11, name: 'smoking (Smoking status)', type: 'Binary (0/1)', range: 'No=0, Yes=1', mean: '33.5% Smoker', group: 'Habits' },
  { idx: 12, name: 'Bedhour', type: 'Integer', range: '0 – 23 hr', mean: 'Extracted from HH:MM', group: 'Sleep' },
  { idx: 13, name: 'Wakehour', type: 'Integer', range: '0 – 23 hr', mean: '6.9 (≈ 06:53)', group: 'Sleep' },
]

export default function DatasetPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#B7D4D6] bg-[#E6F1F1] px-3.5 py-1 text-[12px] font-semibold text-[#1B5E63]">
              Sleep Efficiency Dataset
            </span>
            <h1 className="mt-3 text-[32px] font-bold tracking-tight text-[#1A2426]">
              370 Cleaned Sleep Profiles &amp; 13 Features
            </h1>
            <p className="mt-1.5 max-w-[650px] text-[14.5px] leading-relaxed text-[#556164]">
              Every prediction is grounded in cleaned real-world sleep profiles
              processed through null removal and Interquartile Range (IQR)
              outlier filtering.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#1B5E63] px-5 text-[14px] font-semibold text-white shadow-cta hover:bg-[#14494D]"
          >
            Run Predictor
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 shadow-card">
            <div className="flex items-center gap-2.5 text-[#1B5E63]">
              <Database className="h-5 w-5" />
              <span className="text-[12px] font-bold uppercase tracking-wider">
                Cleaned Profiles
              </span>
            </div>
            <p className="mt-3 text-[30px] font-extrabold text-[#1A2426]">370</p>
            <p className="mt-1 text-[12.5px] text-[#6B7678]">
              296 training (80%) · 74 test holdout (20%)
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 shadow-card">
            <div className="flex items-center gap-2.5 text-[#247A5B]">
              <Table2 className="h-5 w-5" />
              <span className="text-[12px] font-bold uppercase tracking-wider">
                Efficiency Range
              </span>
            </div>
            <p className="mt-3 text-[30px] font-extrabold text-[#1A2426]">
              50% – 99%
            </p>
            <p className="mt-1 text-[12.5px] text-[#6B7678]">
              Dataset mean efficiency: <strong>79%</strong> (0.79)
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2DFD7] bg-white p-5 shadow-card">
            <div className="flex items-center gap-2.5 text-[#C07321]">
              <Filter className="h-5 w-5" />
              <span className="text-[12px] font-bold uppercase tracking-wider">
                Outlier Cleaning
              </span>
            </div>
            <p className="mt-3 text-[30px] font-extrabold text-[#1A2426]">
              IQR 0.2–0.8
            </p>
            <p className="mt-1 text-[12.5px] text-[#6B7678]">
              Missing rows dropped + 1.5× IQR filter applied
            </p>
          </div>
        </div>

        {/* 13 Features Table */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-[#E2DFD7] bg-white shadow-card">
          <div className="border-b border-[#E2DFD7] px-6 py-4">
            <h2 className="text-[17px] font-bold text-[#1A2426]">
              Exact 13-Feature Model Input Schema
            </h2>
            <p className="text-[13px] text-[#6B7678]">
              Ordered identically to the trained MinMaxScaler and
              RandomForestRegressor pipeline
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2DFD7] bg-[#F5F3EE]/80 text-[11px] font-bold uppercase tracking-wider text-[#6B7678]">
                  <th className="px-5 py-3">#</th>
                  <th className="px-5 py-3">Feature Name</th>
                  <th className="px-5 py-3">Step</th>
                  <th className="px-5 py-3">Data Type</th>
                  <th className="px-5 py-3">Valid Range / Encoding</th>
                  <th className="px-5 py-3">Dataset Average</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7] text-[13px]">
                {FEATURES_TABLE.map((f) => (
                  <tr key={f.idx} className="hover:bg-[#F5F3EE]/45">
                    <td className="px-5 py-3 font-bold text-[#6B7678]">
                      {String(f.idx).padStart(2, '0')}
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#1A2426]">
                      <code className="rounded bg-[#EFECE6] px-1.5 py-0.5 text-[12.5px] text-[#1B5E63]">
                        {f.name}
                      </code>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-[#E6F1F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B5E63]">
                        {f.group}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[#556164]">{f.type}</td>
                    <td className="px-5 py-3 font-medium text-[#1A2426]">
                      {f.range}
                    </td>
                    <td className="px-5 py-3 text-[#556164]">{f.mean}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <Footer maxWidthClass="max-w-[1040px]" />
    </div>
  )
}
