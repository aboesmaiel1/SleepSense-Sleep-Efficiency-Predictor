export default function BenchmarkBar({ benchmark }) {
  if (!benchmark) return null

  const {
    dataset_min = 50,
    dataset_avg = 79,
    dataset_max = 99,
    user_percentage = 86,
    percentile_label = 'Top 25%',
    model_rmse_pct = 4.2,
  } = benchmark

  const span = Math.max(1, dataset_max - dataset_min)
  const avgPos = Math.max(
    4,
    Math.min(96, ((dataset_avg - dataset_min) / span) * 100)
  )
  const userPos = Math.max(
    3,
    Math.min(97, ((user_percentage - dataset_min) / span) * 100)
  )

  return (
    <div className="rounded-2xl bg-[#1D3238] p-4">
      <div className="flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#C5D6DA]">vs. Dataset Benchmark</span>
        <span className="font-bold text-[#5EC9A2]">{percentile_label}</span>
      </div>

      {/* Horizontal Scale Track */}
      <div className="relative mt-4 h-4">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[#2E4850]" />
        <div
          className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-[#2D7A63] to-[#5EC9A2] transition-all duration-500"
          style={{ width: `${userPos}%` }}
        />

        {/* Dataset Average Tick */}
        <div
          className="absolute top-1/2 h-3.5 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#AEC3C8]"
          style={{ left: `${avgPos}%` }}
          title={`Dataset Avg: ${dataset_avg}%`}
        />

        {/* User Score Marker */}
        <div
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#132226] bg-[#5EC9A2] shadow-md transition-all duration-500"
          style={{ left: `${userPos}%` }}
          title={`Your score: ${user_percentage}%`}
        />
      </div>

      {/* Axis Labels */}
      <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-[#9DB5BB]">
        <span>{dataset_min}% min</span>
        <span>Avg {dataset_avg}%</span>
        <span className="font-semibold text-[#F7F5EF]">You {user_percentage}%</span>
        <span>{dataset_max}% max</span>
      </div>

      <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-[#9DB5BB]">
        Random Forest (200 trees) · ±{model_rmse_pct}% RMSE
      </p>
    </div>
  )
}
