import { Sparkles } from 'lucide-react'

export default function RecommendationsCard({ recommendations }) {
  if (!recommendations) return null

  const priorityColors = {
    high: 'bg-[#FDF3E4] text-[#C07321]',
    medium: 'bg-[#E6F1F1] text-[#1B5E63]',
    low: 'bg-[#E6F4EE] text-[#247A5B]',
  }

  return (
    <div className="rounded-2xl border border-[#B7D4D6] bg-[#E6F1F1]/65 p-5 shadow-card">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1B5E63] text-white">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-bold text-[#1A2426]">
            {recommendations.headline || 'How to Reach 90%+'}
          </h3>
          <p className="mt-1 text-[13px] leading-relaxed text-[#4B5659]">
            {recommendations.summary}
          </p>
        </div>
      </div>

      {Array.isArray(recommendations.tips) && recommendations.tips.length > 0 && (
        <div className="mt-4 space-y-2.5 border-t border-[#B7D4D6]/70 pt-3.5">
          {recommendations.tips.map((tip, idx) => (
            <div
              key={`${tip.title}-${idx}`}
              className="rounded-xl border border-[#E2DFD7] bg-white/90 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#1A2426]">
                  {tip.title}
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    priorityColors[tip.priority] || priorityColors.medium
                  }`}
                >
                  {tip.priority}
                </span>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#556164]">
                {tip.description}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
