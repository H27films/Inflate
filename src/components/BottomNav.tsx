import { Home, MapPinPlus } from 'lucide-react';
import { motion } from 'motion/react';

export type ActiveTab = 'garage' | 'purchases' | 'repairs';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenLog: () => void;
  lightSurface?: boolean;
  showBackdrop?: boolean;
}

export function WheelIcon({
  className = 'w-[27px] h-[27px]',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* Left tyre tread body silhouette */}
      <path
        d="M15.8 2.6 L9.3 2.6 C5.1 2.6 2.6 6.8 2.6 12 C2.6 17.2 5.1 21.4 9.3 21.4 L15.8 21.4"
        strokeWidth={1.35}
      />

      {/* Curved center tread rib */}
      <path
        d="M11.1 2.6 C7.6 4.1 5.7 7.7 5.7 12 C5.7 16.3 7.6 19.9 11.1 21.4"
        strokeWidth={1.0}
      />

      {/* Left tread shoulder grooves */}
      <path d="M4.6 6.4 L6.7 7.2" strokeWidth={0.95} />
      <path d="M3.2 9.5 L5.8 10.1" strokeWidth={0.95} />
      <path d="M2.9 12.6 L5.7 12.6" strokeWidth={0.95} />
      <path d="M3.5 15.7 L6.1 15.1" strokeWidth={0.95} />
      <path d="M5.1 18.6 L7.5 17.9" strokeWidth={0.95} />

      {/* Inner tread grooves */}
      <path d="M7.5 5.4 Q9.1 5.2 10.7 6.0" strokeWidth={0.95} />
      <path d="M6.2 8.7 Q7.9 8.4 9.7 9.0" strokeWidth={0.95} />
      <path d="M5.9 12.0 Q7.6 11.7 9.4 12.1" strokeWidth={0.95} />
      <path d="M6.3 15.3 Q8.0 15.1 9.8 15.6" strokeWidth={0.95} />
      <path d="M7.6 18.5 Q9.2 18.3 10.9 18.7" strokeWidth={0.95} />

      {/* Angled elliptical sidewall & rim */}
      <ellipse cx="15.8" cy="12" rx="5.6" ry="9.4" strokeWidth={1.35} />
      <ellipse cx="15.8" cy="12" rx="3.7" ry="6.3" strokeWidth={1.1} />
      <ellipse cx="15.4" cy="12" rx="1.05" ry="1.55" strokeWidth={1.0} />

      {/* 5-spoke alloy rim lines */}
      <line x1="15.4" y1="10.45" x2="15.8" y2="5.7" strokeWidth={1.05} />
      <line x1="16.4" y1="11.52" x2="19.32" y2="10.05" strokeWidth={1.05} />
      <line x1="16.02" y1="13.25" x2="17.97" y2="17.1" strokeWidth={1.05} />
      <line x1="14.78" y1="13.25" x2="13.63" y2="17.1" strokeWidth={1.05} />
      <line x1="14.4" y1="11.52" x2="12.28" y2="10.05" strokeWidth={1.05} />
    </svg>
  );
}

function CarRepairIcon({
  className = 'w-[21px] h-[21px]',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Front car silhouette arched cleanly over the horizontal wrench */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.4 2.4 C6.9 2.1 7.6 2.0 8.4 2.0 H15.6 C16.4 2.0 17.1 2.1 17.6 2.4 C18.2 2.8 18.7 3.7 19.3 6.2 L19.6 7.0 C20.3 6.9 20.9 7.0 21.3 7.2 C21.8 7.4 21.9 8.1 21.5 8.5 C21.2 8.8 20.7 8.9 20.3 8.9 C21.2 9.9 21.8 11.4 21.8 13.0 V13.7 C20.4 12.5 18.6 12.5 17.1 13.6 C16.2 14.3 15.4 14.7 14.4 14.7 H9.6 C8.6 14.7 7.8 14.3 6.9 13.6 C5.4 12.5 3.6 12.5 2.2 13.7 V13.0 C2.2 11.4 2.8 9.9 3.7 8.9 C3.3 8.9 2.8 8.8 2.5 8.5 C2.1 8.1 2.2 7.4 2.7 7.2 C3.1 7.0 3.7 6.9 4.4 7.0 L4.7 6.2 C5.3 3.7 5.8 2.8 6.4 2.4 Z M7.5 3.3 C7.0 3.3 6.7 3.7 6.4 4.7 L5.5 7.7 H18.5 L17.6 4.7 C17.3 3.7 17.0 3.3 16.5 3.3 H7.5 Z M4.6 10.2 C4.3 10.1 4.1 10.4 4.2 10.7 L4.6 11.5 C4.7 11.8 5.0 12.0 5.4 12.0 H7.4 C7.8 12.0 8.0 11.7 7.9 11.3 C7.8 11.0 7.5 10.8 7.1 10.7 L4.6 10.2 Z M19.4 10.2 L16.9 10.7 C16.5 10.8 16.2 11.0 16.1 11.3 C16.0 11.7 16.2 12.0 16.6 12.0 H18.6 C19.0 12.0 19.3 11.8 19.4 11.5 L19.8 10.7 C19.9 10.4 19.7 10.1 19.4 10.2 Z"
      />
      {/* Double-ended wrench nested below the front bumper */}
      <path d="M5.0 14.4 C6.9 14.4 8.1 15.8 9.2 16.7 H14.8 C15.9 15.8 17.1 14.4 19.0 14.4 C20.4 14.4 21.8 15.0 22.5 15.7 Q19.2 16.3 19.2 18.1 Q19.2 19.9 22.5 20.5 C21.8 21.2 20.4 21.8 19.0 21.8 C17.1 21.8 15.9 20.4 14.8 19.5 H9.2 C8.1 20.4 6.9 21.8 5.0 21.8 C3.6 21.8 2.2 21.2 1.5 20.5 Q4.8 19.9 4.8 18.1 Q4.8 16.3 1.5 15.7 C2.2 15.0 3.6 14.4 5.0 14.4 Z" />
    </svg>
  );
}

export function BottomNav({
  activeTab,
  onSelectTab,
  onOpenLog,
  lightSurface = false,
  showBackdrop,
}: BottomNavProps) {
  const isGarage = activeTab === 'garage';
  const isPurchases = activeTab === 'purchases';
  const isRepairs = activeTab === 'repairs';
  const renderBackdrop = showBackdrop ?? (lightSurface || isPurchases);

  return (
    <div
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 pointer-events-none pb-[calc(0.65rem+env(safe-area-inset-bottom))] flex justify-center"
    >
      {/* Frosted blur layer: preserved on expanded sheets/drawers; seamless when all collapsed */}
      {renderBackdrop && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 backdrop-blur-xl transition-all duration-200 ${
            lightSurface
              ? 'lg:max-w-[540px] lg:mx-auto bg-gradient-to-b from-white/70 via-white/92 to-[#EAECE8]/95'
              : 'bg-gradient-to-t from-[#F3F4F2]/96 via-[#F3F4F2]/80 to-transparent [mask-image:linear-gradient(to_top,black_65%,transparent_100%)]'
          }`}
        />
      )}

      <nav className="relative z-10 pointer-events-auto inline-flex items-center gap-1.5 p-1.5 rounded-full bg-[#E5E7E3]/92 backdrop-blur-md border border-black/8 shadow-[0_8px_24px_rgba(17,19,21,0.10)]">
        <motion.button
          layout
          type="button"
          onClick={() => onSelectTab('garage')}
          aria-label="Home"
          aria-current={isGarage ? 'page' : undefined}
          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
          className={`h-11 rounded-full flex items-center cursor-pointer transition-colors ${
            isGarage
              ? 'bg-[#111315] text-white p-1 pr-4 gap-2.5 shadow-[0_2px_8px_rgba(17,19,21,0.16)]'
              : 'w-11 justify-center bg-white text-[#111315] hover:bg-white/90 shadow-[0_1px_3px_rgba(17,19,21,0.06)]'
          }`}
        >
          <span
            className={`rounded-full flex items-center justify-center shrink-0 transition-colors ${
              isGarage ? 'w-9 h-9 bg-white text-[#111315]' : 'w-full h-full'
            }`}
          >
            <Home
              className="w-[18px] h-[18px]"
              strokeWidth={isGarage ? 2 : 1.75}
            />
          </span>
          {isGarage && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16 }}
              className="text-[13px] font-medium tracking-tight text-white whitespace-nowrap"
            >
              Home
            </motion.span>
          )}
        </motion.button>

        <motion.button
          layout
          type="button"
          onClick={() => onSelectTab('purchases')}
          aria-label="Past"
          aria-current={isPurchases ? 'page' : undefined}
          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
          className={`h-11 rounded-full flex items-center cursor-pointer transition-colors ${
            isPurchases
              ? 'bg-[#111315] text-white p-1 pr-4 gap-2.5 shadow-[0_2px_8px_rgba(17,19,21,0.16)]'
              : 'w-11 justify-center bg-white text-[#111315] hover:bg-white/90 shadow-[0_1px_3px_rgba(17,19,21,0.06)]'
          }`}
        >
          <span
            className={`rounded-full flex items-center justify-center shrink-0 transition-colors ${
              isPurchases ? 'w-9 h-9 bg-white text-[#111315]' : 'w-full h-full'
            }`}
          >
            <WheelIcon className="w-[23px] h-[23px]" />
          </span>
          {isPurchases && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16 }}
              className="text-[13px] font-medium tracking-tight text-white whitespace-nowrap"
            >
              Past
            </motion.span>
          )}
        </motion.button>

        <motion.button
          layout
          type="button"
          onClick={() => onSelectTab('repairs')}
          aria-label="Repairs"
          aria-current={isRepairs ? 'page' : undefined}
          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
          className={`h-11 rounded-full flex items-center cursor-pointer transition-colors ${
            isRepairs
              ? 'bg-[#111315] text-white p-1 pr-4 gap-2.5 shadow-[0_2px_8px_rgba(17,19,21,0.16)]'
              : 'w-11 justify-center bg-white text-[#111315] hover:bg-white/90 shadow-[0_1px_3px_rgba(17,19,21,0.06)]'
          }`}
        >
          <span
            className={`rounded-full flex items-center justify-center shrink-0 transition-colors ${
              isRepairs ? 'w-9 h-9 bg-white text-[#111315]' : 'w-full h-full'
            }`}
          >
            <CarRepairIcon className="w-[20px] h-[20px]" />
          </span>
          {isRepairs && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.16 }}
              className="text-[13px] font-medium tracking-tight text-white whitespace-nowrap"
            >
              Repairs
            </motion.span>
          )}
        </motion.button>

        <button
          type="button"
          onClick={onOpenLog}
          aria-label="Log"
          className="w-11 h-11 rounded-full bg-white text-[#FF5A1F] hover:bg-white/90 active:scale-[0.94] shadow-[0_1px_3px_rgba(17,19,21,0.06)] transition-all flex items-center justify-center shrink-0 cursor-pointer"
        >
          <MapPinPlus className="w-[18px] h-[18px]" strokeWidth={1.9} />
        </button>
      </nav>
    </div>
  );
}
