export default function CircularGauge({ percentage, score }) {
  const clamped = Math.max(0, Math.min(100, percentage || 0))
  const size = 180
  const strokeWidth = 13
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (clamped / 100) * circumference

  const ringColor =
    clamped >= 85
      ? '#5EC9A2'
      : clamped >= 75
        ? '#77B7BE'
        : clamped >= 65
          ? '#E6A756'
          : '#E07A6E'

  return (
    <div className="relative mx-auto flex h-[180px] w-[180px] items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#233A40"
          strokeWidth={strokeWidth}
        />
        {/* Active Arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[44px] font-extrabold leading-none tracking-tight text-[#F7F5EF]">
          {clamped}%
        </span>
        <span className="mt-1.5 text-[13px] font-medium text-[#AEC3C8]">
          {Number(score).toFixed(2)} / 1.00 score
        </span>
      </div>
    </div>
  )
}
