import React from 'react';
import {motion} from 'motion/react';
import {BrandLogo} from './BrandLogo';
import {APP_TAGLINE} from '../constants/marketplace';

export const SplashScreen: React.FC<{onFinish?: () => void}> = ({onFinish}) => {
  return (
    <motion.div
      initial={{opacity: 1}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.25}}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0F1E3C] text-white px-6"
    >
      <motion.div
        initial={{scale: 0.92, opacity: 0}}
        animate={{scale: 1, opacity: 1}}
        transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
        className="flex flex-col items-center text-center"
      >
        <BrandLogo size="lg" showWordmark={false} />
        <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight text-white">
          Indian <span className="text-[#F59E0B]">Bazaar</span>
        </h1>
        <p className="mt-2 text-sm font-medium text-slate-300">{APP_TAGLINE}</p>
        <p className="mt-1 text-xs text-slate-400">भारत का अपना बाज़ार · Buy & Sell Locally</p>

        <div className="mt-8 h-1 w-36 overflow-hidden rounded-full bg-white/15">
          <motion.div
            initial={{x: '-100%'}}
            animate={{x: '100%'}}
            transition={{repeat: Infinity, duration: 1.1, ease: 'easeInOut'}}
            className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#D92B2B]"
          />
        </div>
      </motion.div>

      {onFinish && (
        <button
          type="button"
          onClick={onFinish}
          className="mt-10 text-xs font-medium text-slate-400 hover:text-white transition-colors"
        >
          Continue
        </button>
      )}
    </motion.div>
  );
};
