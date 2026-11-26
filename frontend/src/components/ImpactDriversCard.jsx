export default function ImpactDriversCard({ drivers = [] }) {
  const badgeClasses = {
    positive: 'bg-[#E6F4EE] text-[#247A5B]',
    warning: 'bg-[#FDF3E4] text-[#C07321]',
    negative: 'bg-[#FDECEB] text-[#B93E32]',
  }

  const barClasses = {
    positive: 'bg-[#247A5B]',
    warning: 'bg-[#D6892E]',
    negative: 'bg-[#C94C40]',
  }

  return (
    <div className="rounded-2xl border border-[#E2DFD7] bg-white p-6 shadow-card">
      <div>
        <h3 className="text-[16px] font-bold text-[#1A2426]">
          Key Impact Drivers
        </h3>
        <p className="mt-0.5 text-[13px] text-[#6B7678]">
          Top factors influencing this prediction
        </p>
      </div>

      <div className="mt-5 space-y-4">
        {drivers.map((driver) => (
          <div key={driver.key} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#1A2426]">
                {driver.title}
              </span>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  badgeClasses[driver.sentiment] || badgeClasses.positive
                }`}
              >
                {driver.status_tag}
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE6]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  barClasses[driver.sentiment] || barClasses.positive
                }`}
                style={{ width: `${Math.max(12, Math.min(100, driver.impact_score))}%` }}
              />
            </div>

            {driver.detail && (
              <p className="text-[11px] leading-relaxed text-[#6B7678]">
                {driver.detail}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
