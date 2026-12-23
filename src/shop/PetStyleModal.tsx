import React, { useState } from 'react';
import { Button } from '../components/common/Button';
import { GameIcon } from '../components/common/GameIcon';
import { PetActorSvg } from '../components/pen/PetActorSvg';
import {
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

interface PetStyleModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PetStyleModal: React.FC<PetStyleModalProps> = ({ isOpen, onClose }) => {
  const { state, setPetVariant } = useSanctuary();
  const profile = state.profile;
  const activePet = profile ? profile.pets[profile.activePetId] : null;

  const [previewVariant, setPreviewVariant] = useState<PetVariant>(
    activePet?.activeVariant ?? 'base'
  );
  const [previewPose, setPreviewPose] = useState<PetPose>('idle');

  if (!isOpen || !profile || !activePet) return null;

  const eggStage = getPetEggStage(activePet);
  const { unlocked, trophyPoints, nextVariant } = getUnlockedPetVariants({
    factStats: state.factStats,
    attempts: state.attempts,
    earnedRelics: profile.earnedRelics,
    pet: activePet,
  });

  const currentEquipped = activePet.activeVariant ?? 'base';
  const selectedMeta =
    PET_VARIANTS.find((v) => v.id === previewVariant) ?? PET_VARIANTS[0];
  const isPreviewUnlocked = unlocked[previewVariant];
  const isPreviewEquipped = currentEquipped === previewVariant;
  const ladderMax = 150;
  const progressPct = Math.min(100, Math.round((trophyPoints / ladderMax) * 100));

  return (
    <div
      className="!mt-0 fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Elemental Pet Styles"
      onClick={onClose}
    >
      <div
        className="!mt-0 fixed inset-y-0 right-0 z-50 w-full max-w-md bg-neutral-50 dark:bg-neutral-950 border-l-2 border-neutral-200 dark:border-neutral-800 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-5 py-4">
          <div>
            <h2 className="text-xl font-black text-neutral-900 dark:text-neutral-100">
              {activePet.customName}&apos;s Styles
            </h2>
            <p className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
              Earn Trophy Points &amp; build Bond with {activePet.customName} (Bond Lv.{activePet.bondLevel})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Styles"
            className="h-10 w-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-lg flex items-center justify-center shadow-sm transition-all"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Trophy Points Ladder Progress */}
          <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
                Trophy Points Ladder
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 px-2.5 py-0.5 text-[11px] font-black text-amber-800 dark:text-amber-200">
                <GameIcon name="star" className="w-3.5 h-3.5" />
                <span>{trophyPoints} / {ladderMax} pts</span>
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="text-[11px] font-bold text-neutral-600 dark:text-neutral-300">
              {nextVariant
                ? `Next: ${nextVariant.label} (${nextVariant.requiredPoints} pts · Bond Lv.${nextVariant.requiredBondLevel})`
                : `All Elemental Styles unlocked for ${activePet.customName}!`}
            </div>
            <p className="text-[10px] text-neutral-400 dark:text-neutral-500">
              Bronze 1pt · Silver 2pts · Gold 3pts · Platinum 4pts · Diamond 5pts
            </p>
          </div>

          {eggStage !== null && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 px-3.5 py-2.5 text-xs font-bold text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <GameIcon name="egg" className="w-4 h-4" />
              <span>Hatch {activePet.customName} (complete 3 quests) to equip elemental styles!</span>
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

            <PetActorSvg
              speciesId={activePet.speciesId}
              size={164}
              variant={previewVariant}
              pose={previewPose}
              isCelebrating={previewPose === 'happy'}
              isYawning={previewPose === 'sleep'}
            />

            <div className="flex flex-wrap justify-center gap-1.5">
              {POSES.map((p) => {
                const active = previewPose === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPreviewPose(p.id)}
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

            <div className="w-full pt-1">
              {eggStage !== null ? (
                <div className="min-h-[48px] px-4 py-2 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 flex items-center justify-center gap-2 text-sm font-extrabold text-neutral-500 dark:text-neutral-400">
                  <GameIcon name="egg" className="w-4 h-4" />
                  <span>Hatch {activePet.customName} First</span>
                </div>
              ) : isPreviewEquipped ? (
                <Button variant="secondary" className="w-full" disabled>
                  Currently Equipped
                </Button>
              ) : isPreviewUnlocked ? (
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => void setPetVariant(activePet.speciesId, previewVariant)}
                >
                  Equip {selectedMeta.label} Style
                </Button>
              ) : (
                <div className="min-h-[48px] px-4 py-2 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border-2 border-neutral-200 dark:border-neutral-700 flex items-center justify-center gap-2 text-sm font-extrabold text-neutral-600 dark:text-neutral-300 text-center">
                  <GameIcon name="lock" className="w-4 h-4" />
                  <span>
                    {trophyPoints >= selectedMeta.requiredPoints &&
                    activePet.bondLevel < selectedMeta.requiredBondLevel
                      ? `Reach Bond Lv.${selectedMeta.requiredBondLevel} with ${activePet.customName} (Now Lv.${activePet.bondLevel})`
                      : selectedMeta.unlockHint}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 2x3 Style Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {PET_VARIANTS.map((v) => {
              const isUnlocked = unlocked[v.id];
              const isSelected = previewVariant === v.id;
              const isEquipped = currentEquipped === v.id;

              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setPreviewVariant(v.id)}
                  className={`relative rounded-2xl border-2 p-2.5 flex flex-col items-center gap-1.5 text-center transition-all ${
                    isSelected
                      ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 shadow-sm'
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
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-200/80 dark:bg-neutral-800 px-2 py-0.5 text-[11px] font-extrabold text-neutral-700 dark:text-neutral-200">
                      <GameIcon name="lock" className="w-3.5 h-3.5" />
                      <span>
                        {v.requiredPoints} pts · Lv.{v.requiredBondLevel}
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
