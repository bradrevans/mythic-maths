import React from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import { SpeciesId } from '../engine/types';

interface EggHatchTutorialProps {
  speciesId: SpeciesId;
  petName: string;
  questsCompleted: number;
  onClose: () => void;
  onStartPractice: () => void;
}

export const EggHatchTutorial: React.FC<EggHatchTutorialProps> = ({
  speciesId,
  petName,
  questsCompleted,
  onClose,
  onStartPractice,
}) => {
  return (
    <div
      className="!mt-0 fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="egg-hatch-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 shadow-2xl p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-amber-100 dark:bg-amber-900/50 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-200">
              Sanctuary Guide • {questsCompleted}/3 Quests
            </span>
            <h2
              id="egg-hatch-guide-title"
              className="mt-1 text-lg sm:text-xl font-black text-neutral-900 dark:text-neutral-100"
            >
              How to Hatch {petName}&apos;s Egg
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
            aria-label="Close guide"
            className="h-9 w-9 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 font-black text-sm flex items-center justify-center shrink-0"
          >
            ✕
          </button>
        </div>

        <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300 leading-snug">
          Your companion has arrived inside a magical egg! Complete{' '}
          <strong>3 maths quests</strong> to warm it up, crack the shell, and hatch{' '}
          <strong>{petName}</strong>.
        </p>

        {/* 3-Quest Visual Progression */}
        <div className="grid grid-cols-4 gap-2 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 p-3 text-center">
          <div className="flex flex-col items-center gap-1">
            <PetActorSvg speciesId={speciesId} size={56} eggStage={1} />
            <span className="text-[10px] font-extrabold text-neutral-600 dark:text-neutral-300">
              Start
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <PetActorSvg speciesId={speciesId} size={56} eggStage={2} eggShakeLevel={1} />
            <span className="text-[10px] font-extrabold text-neutral-600 dark:text-neutral-300">
              1 Quest
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <PetActorSvg speciesId={speciesId} size={56} eggStage={2} eggShakeLevel={2} />
            <span className="text-[10px] font-extrabold text-neutral-600 dark:text-neutral-300">
              2 Quests
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <PetActorSvg
              speciesId={speciesId}
              size={56}
              eggStage={3}
              className="!animate-[eggShake_0.35s_ease-in-out_infinite]"
            />
            <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
              3 Quests!
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
          >
            Got It
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => {
              soundEngine.playTap();
              onStartPractice();
            }}
          >
            Start a Quest →
          </Button>
        </div>
      </div>
    </div>
  );
};
