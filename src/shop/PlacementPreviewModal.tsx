import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../components/common/Button';
import { SHOP_ITEMS_BY_ID } from '../data/shopCatalog';
import { EquippedSlots, HotspotId, PenId, ShopItem } from '../engine/types';
import { HOTSPOT_COORDS } from '../pen/HabitatDiorama';
import { LayeredSkyBackdrop } from '../pen/LayeredSkyBackdrop';

interface PlacementPreviewModalProps {
  open: boolean;
  item: ShopItem | null;
  penId: PenId;
  equippedSlots: EquippedSlots;
  onCancel: () => void;
  onConfirm: (
    nextHotspots: Partial<Record<HotspotId, string>>,
    nextFlipped: Partial<Record<HotspotId, boolean>>
  ) => void;
}

const HOTSPOT_ORDER: HotspotId[] = ['left_front', 'left_mid', 'right_mid', 'right_front'];

export const PlacementPreviewModal: React.FC<PlacementPreviewModalProps> = ({
  open,
  item,
  penId,
  equippedSlots,
  onCancel,
  onConfirm,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draft, setDraft] = useState<Partial<Record<HotspotId, string>>>({});
  const [flipped, setFlipped] = useState<Partial<Record<HotspotId, boolean>>>({});
  const [dragging, setDragging] = useState<{
    fromSpot: HotspotId;
    itemId: string;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const [hoverSpot, setHoverSpot] = useState<HotspotId | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraft({ ...(equippedSlots.placedHotspots ?? {}) });
    setFlipped({ ...(equippedSlots.placedHotspotsFlipped ?? {}) });
    setDragging(null);
    setHoverSpot(null);
  }, [open, equippedSlots.placedHotspots, equippedSlots.placedHotspotsFlipped, item?.id]);

  if (!open || !item) return null;

  const clientToSvg = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 600, y: 360 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1200,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  };

  const findNearestSpot = (svgX: number, svgY: number): HotspotId | null => {
    let best: HotspotId | null = null;
    let bestDist = 120;
    for (const id of HOTSPOT_ORDER) {
      const c = HOTSPOT_COORDS[id];
      const cx = c.x + 52;
      const cy = c.y + 52;
      const dist = Math.hypot(svgX - cx, svgY - cy);
      if (dist < bestDist) {
        bestDist = dist;
        best = id;
      }
    }
    return best;
  };

  const placeItemAtSpot = (spotId: HotspotId) => {
    const existingSpotForThisItem = HOTSPOT_ORDER.find((s) => draft[s] === item.id);
    if (existingSpotForThisItem === spotId) return;

    const occupantAtTarget = draft[spotId];
    setDraft((prev) => {
      const next = { ...prev };
      if (existingSpotForThisItem && occupantAtTarget) {
        next[existingSpotForThisItem] = occupantAtTarget;
        next[spotId] = item.id;
      } else {
        if (existingSpotForThisItem) delete next[existingSpotForThisItem];
        next[spotId] = item.id;
      }
      return next;
    });

    if (existingSpotForThisItem) {
      setFlipped((prev) => {
        const next = { ...prev };
        const srcFlip = Boolean(next[existingSpotForThisItem]);
        const dstFlip = Boolean(next[spotId]);
        if (occupantAtTarget) {
          next[existingSpotForThisItem] = dstFlip;
          next[spotId] = srcFlip;
        } else {
          delete next[existingSpotForThisItem];
          next[spotId] = srcFlip;
        }
        return next;
      });
    } else {
      setFlipped((prev) => {
        const next = { ...prev };
        delete next[spotId];
        return next;
      });
    }
  };

  const removeSpotItem = (spotId: HotspotId) => {
    setDraft((prev) => {
      const next = { ...prev };
      delete next[spotId];
      return next;
    });
    setFlipped((prev) => {
      const next = { ...prev };
      delete next[spotId];
      return next;
    });
  };

  const toggleFlipSpot = (spotId: HotspotId) => {
    setFlipped((prev) => ({
      ...prev,
      [spotId]: !prev[spotId],
    }));
  };

  const handlePointerDownSpot = (e: React.PointerEvent, spotId: HotspotId) => {
    const occupant = draft[spotId];
    if (!occupant) {
      placeItemAtSpot(spotId);
      return;
    }
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const pt = clientToSvg(e.clientX, e.clientY);
    setDragging({
      fromSpot: spotId,
      itemId: occupant,
      x: pt.x,
      y: pt.y,
      startX: pt.x,
      startY: pt.y,
      moved: false,
    });
    setHoverSpot(spotId);
  };

  const handlePointerMoveSvg = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const pt = clientToSvg(e.clientX, e.clientY);
    const moved =
      dragging.moved || Math.hypot(pt.x - dragging.startX, pt.y - dragging.startY) > 12;
    setDragging((prev) => (prev ? { ...prev, x: pt.x, y: pt.y, moved } : null));
    setHoverSpot(findNearestSpot(pt.x, pt.y));
  };

  const handlePointerUpSvg = () => {
    if (!dragging) return;
    if (!dragging.moved) {
      placeItemAtSpot(dragging.fromSpot);
    } else if (hoverSpot && hoverSpot !== dragging.fromSpot) {
      const targetOccupant = draft[hoverSpot];
      setDraft((prev) => {
        const next = { ...prev };
        next[hoverSpot] = dragging.itemId;
        if (targetOccupant) {
          next[dragging.fromSpot] = targetOccupant;
        } else {
          delete next[dragging.fromSpot];
        }
        return next;
      });
      setFlipped((prev) => {
        const next = { ...prev };
        const srcFlip = Boolean(next[dragging.fromSpot]);
        const dstFlip = Boolean(next[hoverSpot]);
        next[hoverSpot] = srcFlip;
        if (targetOccupant) {
          next[dragging.fromSpot] = dstFlip;
        } else {
          delete next[dragging.fromSpot];
        }
        return next;
      });
    }
    setDragging(null);
    setHoverSpot(null);
  };

  return (
    <div
      className="!mt-0 fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Place ${item.displayName}`}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-5xl rounded-3xl bg-white dark:bg-neutral-900 border-2 border-neutral-200 dark:border-neutral-700 shadow-2xl p-4 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {item.imageUrl && (
              <div className="h-12 w-12 rounded-2xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center p-1.5 shrink-0">
                <img
                  src={item.imageUrl}
                  alt={item.displayName}
                  className="h-full w-full object-contain"
                />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-black text-neutral-900 dark:text-neutral-100 truncate">
                Place {item.displayName}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
                Tap any spot to place it, or drag toys between spots to swap.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close placement preview"
            className="h-10 w-10 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-lg flex items-center justify-center shadow-sm transition-all shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Interactive Sanctuary Preview */}
        <div className="relative w-full overflow-hidden rounded-2xl border-2 border-amber-200 dark:border-neutral-700 bg-neutral-900 shadow-inner select-none touch-none">
          <svg
            ref={svgRef}
            viewBox="0 0 1200 720"
            className="block w-full h-auto"
            onPointerMove={handlePointerMoveSvg}
            onPointerUp={handlePointerUpSvg}
            onPointerCancel={handlePointerUpSvg}
          >
            <defs>
              <radialGradient id="previewSoftShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#000000" stopOpacity="0.62" />
                <stop offset="52%" stopColor="#000000" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <LayeredSkyBackdrop penId={penId} itemId={equippedSlots.sky_backdrop} />

            {/* 4 Symmetrical Interactive Hotspot Targets */}
            {HOTSPOT_ORDER.map((spotId) => {
              const coord = HOTSPOT_COORDS[spotId];
              const occupantId = draft[spotId];
              const occupantItem = occupantId ? SHOP_ITEMS_BY_ID[occupantId] : null;
              const isSelectedItemHere = occupantId === item.id;
              const isHoverTarget = hoverSpot === spotId && dragging !== null;
              const isBeingDragged = dragging?.moved && dragging.fromSpot === spotId;

              return (
                <g
                  key={spotId}
                  transform={`translate(${coord.x}, ${coord.y})`}
                >
                  <g
                    transform={isHoverTarget ? 'translate(52, 52) scale(1.06) translate(-52, -52)' : undefined}
                    onPointerDown={(e) => handlePointerDownSpot(e, spotId)}
                    style={{ cursor: occupantId ? 'grab' : 'pointer' }}
                    className="outline-none"
                  >
                    <circle
                      cx="52"
                      cy="52"
                      r="60"
                      fill={
                        isHoverTarget
                          ? 'rgba(245, 158, 11, 0.36)'
                          : isSelectedItemHere
                          ? 'rgba(16, 185, 129, 0.3)'
                          : occupantId
                          ? 'rgba(23, 23, 23, 0.25)'
                          : 'rgba(255, 255, 255, 0.16)'
                      }
                      stroke={
                        isHoverTarget
                          ? '#F59E0B'
                          : isSelectedItemHere
                          ? '#10B981'
                          : '#FDE68A'
                      }
                      strokeWidth={isHoverTarget || isSelectedItemHere ? 5 : 3.5}
                      strokeDasharray={occupantId && !isHoverTarget ? undefined : '10 8'}
                    />

                    {occupantItem?.imageUrl && !isBeingDragged ? (
                      <>
                        <ellipse cx="52" cy="87" rx="48" ry="15" fill="url(#previewSoftShadow)" />
                        <g transform={flipped[spotId] ? 'translate(104, 0) scale(-1, 1)' : undefined}>
                          <image
                            href={occupantItem.imageUrl}
                            x="0"
                            y="0"
                            width="104"
                            height="104"
                            preserveAspectRatio="xMidYMid meet"
                            style={{
                              filter:
                                'drop-shadow(0px 2px 6px rgba(0,0,0,0.72)) drop-shadow(0px 8px 14px rgba(0,0,0,0.55))',
                            }}
                          />
                        </g>
                      </>
                    ) : !isBeingDragged ? (
                      <g style={{ pointerEvents: 'none' }}>
                        <text
                          x="52"
                          y="48"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="30"
                          fontWeight="900"
                        >
                          +
                        </text>
                        <text
                          x="52"
                          y="76"
                          textAnchor="middle"
                          fill="#FEF3C7"
                          fontSize="14"
                          fontWeight="800"
                        >
                          {coord.label}
                        </text>
                      </g>
                    ) : null}
                  </g>

                  {/* Spot label pill below */}
                  <g transform="translate(52, 126)" style={{ pointerEvents: 'none' }}>
                    <rect
                      x="-46"
                      y="-13"
                      width="92"
                      height="24"
                      rx="12"
                      fill={isSelectedItemHere ? '#059669' : '#171717'}
                      fillOpacity="0.86"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="12"
                      fontWeight="800"
                    >
                      {isSelectedItemHere ? `✓ ${coord.label}` : coord.label}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Floating dragged item */}
            {dragging?.moved && SHOP_ITEMS_BY_ID[dragging.itemId]?.imageUrl && (
              <g
                transform={`translate(${dragging.x - 52}, ${dragging.y - 52})`}
                style={{ pointerEvents: 'none', opacity: 0.92 }}
              >
                <image
                  href={SHOP_ITEMS_BY_ID[dragging.itemId].imageUrl}
                  x="0"
                  y="0"
                  width="104"
                  height="104"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
            )}
          </svg>

          {/* Touch-friendly HTML Flip & Delete overlay buttons for occupied spots */}
          {HOTSPOT_ORDER.map((spotId) => {
            const occupantId = draft[spotId];
            if (!occupantId || (dragging?.moved && dragging.fromSpot === spotId)) {
              return null;
            }
            const coord = HOTSPOT_COORDS[spotId];
            const occupantItem = SHOP_ITEMS_BY_ID[occupantId];
            const centerLeftPct = ((coord.x + 52) / 1200) * 100;
            const bottomAnchorTopPct = ((coord.y - 8) / 720) * 100;
            return (
              <div
                key={`controls-${spotId}`}
                style={{ left: `${centerLeftPct}%`, top: `${bottomAnchorTopPct}%` }}
                className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center gap-1 z-10"
              >
                <button
                  type="button"
                  onClick={() => removeSpotItem(spotId)}
                  aria-label={`Remove ${occupantItem?.displayName ?? 'item'} from ${coord.label}`}
                  title="Remove from spot"
                  className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-rose-500 hover:bg-rose-600 text-white border-b-4 border-rose-700 active:border-b-2 active:translate-y-[1px] font-black text-sm flex items-center justify-center shadow-md transition-all"
                >
                  ✕
                </button>
                <button
                  type="button"
                  onClick={() => toggleFlipSpot(spotId)}
                  aria-label={`Flip ${occupantItem?.displayName ?? 'item'} direction`}
                  title="Flip direction"
                  className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-sky-500 hover:bg-sky-600 text-white border-b-4 border-sky-700 active:border-b-2 active:translate-y-[1px] font-black text-sm flex items-center justify-center shadow-md transition-all"
                >
                  ⇄
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button size="md" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="md" variant="primary" onClick={() => onConfirm(draft, flipped)}>
            Confirm Placement
          </Button>
        </div>
      </div>
    </div>
  );
};
