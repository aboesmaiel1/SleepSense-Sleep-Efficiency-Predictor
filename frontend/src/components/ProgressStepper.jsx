import { Check } from 'lucide-react'

const STEPS = [
  { id: 1, label: 'Profile' },
  { id: 2, label: 'Sleep' },
  { id: 3, label: 'Habits' },
]

export default function ProgressStepper({
  activeStep,
  metaText,
  onSelectStep,
}) {
  const progressPct = activeStep === 1 ? 33 : activeStep === 2 ? 66 : 100

  return (
    <div className="w-full rounded-2xl border border-[#E2DFD7] bg-white px-5 py-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3">
          {STEPS.map((step, idx) => {
            const isCompleted = step.id < activeStep
            const isActive = step.id === activeStep
            const canClick = isCompleted && typeof onSelectStep === 'function'

            return (
              <div key={step.id} className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  disabled={!canClick}
                  onClick={() => canClick && onSelectStep(step.id)}
                  className={`flex items-center gap-2 ${
                    canClick ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
                  }`}
                >
                  {isCompleted ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#247A5B] text-white">
                      <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                    </span>
                  ) : isActive ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1B5E63] text-[12px] font-bold text-white">
                      {step.id}
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E2DFD7] bg-[#EFECE6] text-[12px] font-semibold text-[#6B7678]">
                      {step.id}
                    </span>
                  )}

                  <span
                    className={`text-[13px] ${
                      isCompleted
                        ? 'font-semibold text-[#247A5B]'
                        : isActive
                          ? 'font-semibold text-[#1A2426]'
                          : 'font-medium text-[#6B7678]'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>

                {idx < STEPS.length - 1 && (
                  <div
                    className={`h-[2px] w-6 rounded-full transition-colors sm:w-9 ${
                      step.id < activeStep ? 'bg-[#247A5B]' : 'bg-[#E2DFD7]'
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>

        <span className="text-[12px] font-medium text-[#6B7678]">{metaText}</span>
      </div>

      {/* Progress Track */}
      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2DFD7]">
        <div
          className="h-full rounded-full bg-[#1B5E63] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  )
}
