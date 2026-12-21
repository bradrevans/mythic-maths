import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Button } from '../components/common/Button';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import {
  CHOICE_ELEMENTAL_VARIANTS,
  getPetEggStage,
  getUnlockedPetVariants,
  PET_VARIANTS,
} from '../engine/petVariants';
import { PetPose, PetVariant } from '../engine/types';
import { useSanctuary } from '../state/SanctuaryContext';

const POSES: Array<{ id: PetPose; label: string }> = [
  { id: 'idle', label: 'Idle' },
  { id: 'happy', label: 'Happy' },
  { id: 'play', label: 'Play' },
  { id: 'sleep', label: 'Sleep' },
];

export const PetStylesPanel: React.FC = () => {
  const { state, setPetVariant, unlockPetVariant } = useSanctuary();
  const profile = state.profile;
  const activePet = profile ? profile.pets[profile.activePetId] : null;

  const [previewVariant, setPreviewVariant] = useState<PetVariant>(
    activePet?.activeVariant ?? 'base'
  );
  const [previewPose, setPreviewPose] = useState<PetPose>('idle');

  if (!profile || !activePet) return null;

  const eggStage = getPetEggStage(activePet);
  const { unlocked, diamondCount, availableVariantChoices } = getUnlockedPetVariants({
    factStats: state.factStats,
    attempts: state.attempts,
    earnedRelics: profile.earnedRelics,
    chosenVariants: profile.unlockedElementalVariants,
  });

  const currentEquipped = activePet.activeVariant ?? 'base';
  const selectedMeta =
    PET_VARIANTS.find((v) => v.id === previewVariant) ?? PET_VARIANTS[0];
  const isPreviewUnlocked = unlocked[previewVariant];
  const canUnlockPreview =
    eggStage === null &&
    !isPreviewUnlocked &&
    availableVariantChoices > 0 &&
    CHOICE_ELEMENTAL_VARIANTS.includes(previewVariant);
  const isPreviewEquipped = currentEquipped === previewVariant;

  return (
    <div className="space-y-4">
      {/* Clear Unlock Explanation */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
            How to Unlock Styles
          </span>
          <span className="rounded-full bg-sky-100 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-700 px-2.5 py-0.5 text-[11px] font-black text-sky-700 dark:text-sky-200">
            💎 {diamondCount} / 4 Diamond
          </span>
        </div>
        <ul className="text-xs text-neutral-600 dark:text-neutral-300 space-y-1">
          <li>
            • <strong>Solar, Frost, Storm &amp; Celestial:</strong> Earn a{' '}
            <strong>Diamond</strong> overall trophy in any category (+, −, ×, or ÷) to choose{' '}
            <strong>1</strong> style to unlock.
          </li>
          <li>
            • <strong>Prismatic:</strong> Awarded automatically when you reach{' '}
            <strong>Diamond</strong> in all 4 categories.
          </li>
        </ul>
      </div>

      {eggStage !== null && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 px-3.5 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-200">
          🥚 Hatch {activePet.customName} (complete 3 quests) to equip elemental styles!
        </div>
      )}

      {eggStage === null && availableVariantChoices > 0 && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-600 px-4 py-2.5 text-center text-xs font-extrabold text-amber-800 dark:text-amber-200">
          ✨ {availableVariantChoices} Diamond Unlock
          {availableVariantChoices > 1 ? 's' : ''} Ready! Pick any elemental style below.
        </div>
      )}

      {/* Animated Showcase Stage */}
      <div className="rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-800 p-4 flex flex-col items-center gap-3">
        <div className="flex items-center gap-2">
          <span
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: selectedMeta.dotColor }}
          />
          <span className="text-base font-black text-neutral-900 dark:text-neutral-100">
            {selectedMeta.label} {activePet.displayName}
          </span>
        </div>

        <div className="relative flex items-center justify-center py-1">
          <PetActorSvg
            speciesId={activePet.speciesId}
            size={160}
            variant={previewVariant}
            pose={previewPose}
            isCelebrating={previewPose === 'happy'}
            isYawning={previewPose === 'sleep'}
          />
        </div>

        {/* Pose / Animation Switcher */}
        <div className="flex flex-wrap justify-center gap-1.5">
          {POSES.map((p) => {
            const active = previewPose === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  setPreviewPose(p.id);
                }}
                className={`rounded-full px-3 py-1 text-xs font-extrabold border transition-all ${
                  active
                    ? 'bg-amber-500 border-amber-600 text-white shadow-xs'
                    : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-neutral-400'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Equip / Unlock Action (fixed min-h-[48px] so switching styles never shifts layout) */}
        <div className="w-full pt-1">
          {eggStage !== null ? (
            <div className="min-h-[48px] px-4 py-2 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 flex items-center justify-center text-sm font-extrabold text-neutral-500 dark:text-neutral-400">
              🥚 Hatch {activePet.customName} First
            </div>
          ) : isPreviewEquipped ? (
            <Button variant="secondary" className="w-full" disabled>
              Currently Equipped
            </Button>
          ) : isPreviewUnlocked ? (
            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                soundEngine.playTap();
                void setPetVariant(activePet.speciesId, previewVariant);
              }}
            >
              Equip {selectedMeta.label} Style
            </Button>
          ) : canUnlockPreview ? (
            <Button
              variant="amber"
              className="w-full"
              onClick={() => {
                soundEngine.playCelebration();
                void unlockPetVariant(activePet.speciesId, previewVariant);
              }}
            >
              Unlock &amp; Equip {selectedMeta.label}!
            </Button>
          ) : (
            <div className="min-h-[48px] px-4 py-2 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 flex items-center justify-center gap-2 text-base font-extrabold text-neutral-600 dark:text-neutral-300">
              <span aria-hidden="true">🔒</span>
              <span>{selectedMeta.unlockHint}</span>
            </div>
          )}
        </div>
      </div>

      {/* Style Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {PET_VARIANTS.map((v) => {
          const isUnlocked = unlocked[v.id];
          const canClaim =
            eggStage === null &&
            !isUnlocked &&
            availableVariantChoices > 0 &&
            CHOICE_ELEMENTAL_VARIANTS.includes(v.id);
          const isSelected = previewVariant === v.id;
          const isEquipped = currentEquipped === v.id;

          return (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setPreviewVariant(v.id);
              }}
              className={`relative rounded-2xl border-2 p-2.5 flex flex-col items-center gap-1.5 text-center transition-all ${
                isSelected
                  ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 shadow-sm'
                  : canClaim
                  ? 'border-amber-400 border-dashed bg-amber-50/30 dark:bg-amber-950/20 hover:border-amber-500'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-400'
              }`}
            >
              {isEquipped && (
                <span className="absolute top-1.5 right-1.5 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] font-black text-white">
                  Active
                </span>
              )}
              <PetActorSvg
                speciesId={activePet.speciesId}
                size={74}
                variant={v.id}
                pose="idle"
              />
              <div className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                {v.label}
              </div>
              {isUnlocked ? (
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  Unlocked
                </span>
              ) : canClaim ? (
                <span className="text-[11px] font-black text-amber-600 dark:text-amber-300">
                  ✨ Unlock!
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-200/80 dark:bg-neutral-800 px-2.5 py-0.5 text-xs font-extrabold text-neutral-700 dark:text-neutral-200">
                  <span className="text-sm leading-none" aria-hidden="true">
                    🔒
                  </span>
                  <span>Locked</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
