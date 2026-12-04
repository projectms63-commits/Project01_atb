import { motion } from 'framer-motion';
import { floatingJasmine } from '../../animations/variants';

export function JasmineFlowerSVG({ className = 'w-12 h-12', opacity = 0.35 }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      style={{ opacity }}
      aria-hidden="true"
    >
      {/* 6 delicate South Indian Mallige (Jasmine) petals */}
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <ellipse
          key={angle}
          cx="40"
          cy="19"
          rx="8"
          ry="17"
          fill="#FFFEFC"
          stroke="#B89A65"
          strokeWidth="1.2"
          transform={`rotate(${angle} 40 40)`}
        />
      ))}
      <circle cx="40" cy="40" r="7" fill="#B89A65" fillOpacity="0.4" stroke="#9277B7" strokeWidth="1.2" />
      <circle cx="40" cy="40" r="2.8" fill="#B89A65" />
    </svg>
  );
}

export function FloatingJasmine({ className = '' }) {
  return (
    <motion.div
      variants={floatingJasmine}
      animate="animate"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <JasmineFlowerSVG className="w-full h-full" opacity={0.55} />
    </motion.div>
  );
}

export function TempleDivider({ label = '', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#B89A65]/70" />
      <svg viewBox="0 0 36 16" className="w-8 h-4 text-[#B89A65] shrink-0" fill="none">
        <path
          d="M2 8L10 2L18 8L26 2L34 8L26 14L18 8L10 14L2 8Z"
          stroke="currentColor"
          strokeWidth="1.2"
          fill="#B9A3D6"
          fillOpacity="0.25"
        />
        <circle cx="18" cy="8" r="2.2" fill="#B89A65" />
      </svg>
      {label && (
        <span className="text-[11px] uppercase tracking-[0.26em] text-[#9277B7] font-medium">
          {label}
        </span>
      )}
      <span className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#B89A65]/70" />
    </div>
  );
}

export function SilkSpinner({ label = 'Crafting your view...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative w-14 h-14">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
          className="w-14 h-14 rounded-full border-[3px] border-[#E7D8C5] border-t-[#9277B7] border-r-[#B89A65]"
        />
        <div className="absolute inset-2.5 rounded-full border border-[#B9A3D6]/50" />
      </div>
      {label && <p className="text-xs tracking-[0.2em] uppercase text-[#887F8E]">{label}</p>}
    </div>
  );
}

export function ArchithaLogo({ compact = false, light = false }) {
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 select-none">
      <svg viewBox="0 0 40 40" className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" fill="none" aria-hidden="true">
        <circle
          cx="20"
          cy="20"
          r="16.5"
          stroke={light ? '#F8F3EA' : '#9277B7'}
          strokeWidth="2.4"
        />
        <circle
          cx="20"
          cy="20"
          r="12.5"
          stroke="#B89A65"
          strokeWidth="1.3"
          strokeDasharray="3 2"
        />
        <path
          d="M20 10L25.5 26H22.8L21.5 22H18.5L17.2 26H14.5L20 10ZM20 14.5L19 19.6H21L20 14.5Z"
          fill={light ? '#FFFEFC' : '#332C38'}
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-lg sm:text-2xl tracking-[0.14em] sm:tracking-[0.22em] font-semibold ${
            light ? 'text-[#FFFEFC]' : 'text-[#332C38]'
          }`}
        >
          ARCHITHA
        </span>
        {!compact && (
          <span
            className={`hidden sm:block text-[9px] tracking-[0.26em] uppercase mt-0.5 ${
              light ? 'text-[#E7D8C5]' : 'text-[#887F8E]'
            }`}
          >
            Thread Bangles • Bengaluru
          </span>
        )}
      </span>
    </span>
  );
}
