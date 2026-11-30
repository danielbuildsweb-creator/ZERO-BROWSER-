import React from 'react';
import { motion } from 'motion/react';
import { ZeroEmblem, ZeroWordmark } from './ZeroLogo';

interface SplashScreenProps {
  isInitializing: boolean;
  isExiting: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ isInitializing, isExiting }) => {
  return (
    <motion.div
      data-testid="splash-screen"
      initial={{ opacity: 1 }}
      animate={{ opacity: isExiting ? 0 : 1 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#08090B]/92 px-6 select-none pointer-events-none"
    >
      <div className="relative z-10 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.84 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="mb-5"
        >
          <ZeroEmblem size={76} variant="splash" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center gap-2"
        >
          <ZeroWordmark size="lg" />
          <p className="text-xs sm:text-sm text-[#858991] tracking-[0.14em] uppercase">
            Browse Beyond Limits
          </p>
        </motion.div>

        {/* Loading indicator appears only while actual IndexedDB initialization is active */}
        {isInitializing && (
          <div
            aria-label="Initializing workspace"
            className="mt-7 h-0.5 w-28 overflow-hidden rounded-full bg-white/[0.08]"
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 0.85, ease: 'easeInOut' }}
              className="h-full w-1/2 bg-[#D6A85C]"
            />
          </div>
        )}
      </div>
    </motion.div>
  );
};
