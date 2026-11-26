export default function Footer({ maxWidthClass = 'max-w-[780px]' }) {
  return (
    <footer className={`mx-auto w-full ${maxWidthClass} px-4 pb-10 pt-6 sm:px-0`}>
      <div className="h-px w-full bg-[#E2DFD7]" />
      <div className="mt-4 flex flex-col items-center justify-between gap-2 text-[12px] text-[#6B7678] sm:flex-row">
        <p>Forecasting Sleep Efficiency · Random Forest Regressor (max_depth=10, n_estimators=200)</p>
        <p>Wellness estimation tool only — not medical advice.</p>
      </div>
    </footer>
  )
}
