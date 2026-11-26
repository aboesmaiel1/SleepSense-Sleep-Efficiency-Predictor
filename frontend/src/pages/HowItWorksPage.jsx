import { Link } from 'react-router-dom'
import { ArrowRight, Cpu, Layers, SlidersHorizontal, Sparkles } from 'lucide-react'
import Footer from '../components/Footer'
import Navbar from '../components/Navbar'

const TOP_IMPORTANCES = [
  { name: 'Deep Sleep Percentage', pct: 62.0, bar: 'bg-[#1B5E63]' },
  { name: 'Nighttime Awakenings', pct: 13.5, bar: 'bg-[#C07321]' },
  { name: 'Light Sleep Percentage', pct: 11.9, bar: 'bg-[#6E9EB0]' },
  { name: 'Age', pct: 3.5, bar: 'bg-[#247A5B]' },
  { name: 'Smoking Status', pct: 2.0, bar: 'bg-[#C77B58]' },
  { name: 'Alcohol Consumption', pct: 1.5, bar: 'bg-[#C77B58]' },
  { name: 'Wake-up Hour', pct: 1.4, bar: 'bg-[#6E9EB0]' },
  { name: 'Exercise Frequency', pct: 1.2, bar: 'bg-[#247A5B]' },
  { name: 'REM Sleep Percentage', pct: 1.1, bar: 'bg-[#C77B58]' },
]

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE]">
      <Navbar />

      <main className="mx-auto w-full max-w-[1040px] flex-1 px-4 py-10 sm:px-6">
        <div className="text-center">
          <span className="inline-flex items-center rounded-full border border-[#B7D4D6] bg-[#E6F1F1] px-3.5 py-1 text-[12px] font-semibold text-[#1B5E63]">
            Machine Learning Architecture
          </span>
          <h1 className="mt-3 text-[32px] font-bold tracking-tight text-[#1A2426]">
            How SleepSense Predicts Sleep Efficiency
          </h1>
          <p className="mx-auto mt-2 max-w-[640px] text-[15px] leading-relaxed text-[#556164]">
            SleepSense combines a tuned Random Forest Regressor with Min-Max
            feature normalization and explainable driver analysis across 13
            sleep and lifestyle signals.
          </p>
        </div>

        {/* Model Spec Dark Banner */}
        <div className="mt-8 grid grid-cols-2 gap-4 rounded-[20px] bg-[#132226] p-6 text-[#F7F5EF] shadow-card sm:grid-cols-4 sm:p-8">
          {[
            { label: 'Algorithm', value: 'Random Forest', sub: '200 decision trees' },
            { label: 'Max Tree Depth', value: '10', sub: 'GridSearchCV tuned' },
            { label: 'Test RMSE', value: '±4.2%', sub: 'MAE 3.37%' },
            { label: 'Variance Explained', value: '90.2%', sub: 'R² = 0.9022' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-[#1D3238] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9BB2B8]">
                {stat.label}
              </p>
              <p className="mt-1.5 text-[24px] font-extrabold text-[#5EC9A2]">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[12px] text-[#B2C5CA]">{stat.sub}</p>
            </div>
          ))}
        </div>

        {/* 4-Stage Pipeline Cards */}
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {[
            {
              icon: Layers,
              step: '01',
              title: 'Feature Extraction & Encoding',
              desc: 'Biological sex and smoking status are binary-encoded, while 24-hour bedtime and wake-up timestamps are parsed into Bedhour and Wakehour (0–23) alongside all sleep stages and habits.',
            },
            {
              icon: SlidersHorizontal,
              step: '02',
              title: 'MinMaxScaler Normalization',
              desc: 'All 13 numerical features are scaled to [0, 1] using the exact MinMaxScaler fitted on the 296-profile training split (preserving strict 13-column ordering at inference).',
            },
            {
              icon: Cpu,
              step: '03',
              title: '200-Tree Random Forest Ensemble',
              desc: 'Evaluated against Linear Regression, LightGBM, and AdaBoosted LightGBM — RandomForestRegressor (n_estimators=200, max_depth=10) achieved the lowest MSE (0.00176) and ±4.2% RMSE.',
            },
            {
              icon: Sparkles,
              step: '04',
              title: 'Explainable Drivers & Actionable Tips',
              desc: 'Predictions are benchmarked against the 370 cleaned profiles (50%–99% range, 79% avg) and paired with feature-importance drivers and personalized steps to reach 90%+.',
            },
          ].map((card) => {
            const Icon = card.icon
            return (
              <div
                key={card.step}
                className="rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F1F1] text-[#1B5E63]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-[12px] font-bold text-[#9AA3A5]">
                    STEP {card.step}
                  </span>
                </div>
                <h2 className="mt-4 text-[17px] font-bold text-[#1A2426]">
                  {card.title}
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#556164]">
                  {card.desc}
                </p>
              </div>
            )
          })}
        </div>

        {/* Real Trained Feature Importance Chart */}
        <section className="mt-8 rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[19px] font-bold text-[#1A2426]">
                Trained Model Feature Importances
              </h2>
              <p className="mt-1 text-[13px] text-[#6B7678]">
                Exact Gini importance weights learned by our exported
                RandomForestRegressor
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1B5E63] px-4 text-[13px] font-semibold text-white hover:bg-[#14494D]"
            >
              Try Predictor
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 space-y-3.5">
            {TOP_IMPORTANCES.map((item) => (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-[#1A2426]">
                    {item.name}
                  </span>
                  <span className="font-bold text-[#4B5659]">{item.pct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                  <div
                    className={`h-full rounded-full ${item.bar}`}
                    style={{ width: `${Math.max(3, (item.pct / 65) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer maxWidthClass="max-w-[1040px]" />
    </div>
  )
}
