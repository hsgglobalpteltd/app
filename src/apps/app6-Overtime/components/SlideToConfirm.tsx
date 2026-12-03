import React, { useState, useRef, useEffect } from 'react';
import { ChevronsRight, Lock, Loader2 } from 'lucide-react';

interface SlideToConfirmProps {
  onConfirm: () => void;
  disabled?: boolean;
  disabledText?: string;
  activeText?: string;
  loadingText?: string;
  isLoading?: boolean;
}

export const SlideToConfirm: React.FC<SlideToConfirmProps> = ({
  onConfirm,
  disabled = false,
  disabledText = "Snap Exit Photo to Unlock",
  activeText = "Slide to Clock Out",
  loadingText = "Clocking Out...",
  isLoading = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragX, setDragX] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [maxSlide, setMaxSlide] = useState<number>(0);
  const startXRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);

  useEffect(() => {
    const updateMax = () => {
      if (containerRef.current) {
        // 48px handle width + 4px padding on each side = 56px
        const containerWidth = containerRef.current.clientWidth;
        setMaxSlide(Math.max(0, containerWidth - 48 - 8));
      }
    };
    updateMax();
    window.addEventListener('resize', updateMax);
    return () => window.removeEventListener('resize', updateMax);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || isLoading) return;
    isDraggingRef.current = true;
    setIsDragging(true);
    startXRef.current = e.clientX;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || disabled || isLoading) return;
    const delta = e.clientX - startXRef.current;
    if (delta < 0) {
      setDragX(0);
    } else if (delta > maxSlide) {
      setDragX(maxSlide);
    } else {
      setDragX(delta);
    }
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    if (dragX >= maxSlide * 0.85 && !disabled && !isLoading) {
      // Reached completion threshold (> 85%)
      setDragX(maxSlide);
      onConfirm();
    } else {
      // Snap back smoothly
      setDragX(0);
    }
  };

  const ratio = maxSlide > 0 ? dragX / maxSlide : 0;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-[54px] rounded-xl overflow-hidden flex items-center justify-center select-none border transition-colors ${
        disabled
          ? 'bg-slate-100 border-slate-200 cursor-not-allowed opacity-75'
          : 'bg-red-50/70 border-red-200'
      }`}
    >
      {/* Sliding Fill Behind Handle */}
      {!disabled && (
        <div
          style={{ width: `${dragX + 28}px` }}
          className="absolute left-0 top-0 bottom-0 bg-red-500/15 pointer-events-none rounded-l-xl"
        />
      )}

      {/* Center Track Label */}
      <div
        style={{ opacity: disabled ? 1 : Math.max(0, 1 - ratio * 1.5) }}
        className="font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 pointer-events-none z-10 transition-opacity"
      >
        {isLoading ? (
          <span className="flex items-center gap-2 text-red-600">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{loadingText}</span>
          </span>
        ) : disabled ? (
          <span className="flex items-center gap-1.5 text-slate-400">
            <Lock className="w-3.5 h-3.5" />
            <span>{disabledText}</span>
          </span>
        ) : (
          <span className="text-red-700 flex items-center gap-1">
            <span>{activeText}</span>
            <span className="animate-pulse">❯❯</span>
          </span>
        )}
      </div>

      {/* Slider Draggable Handle */}
      {!disabled && !isLoading && (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            transform: `translateX(${dragX}px)`,
            transition: isDragging ? 'none' : 'transform 0.2s ease-out',
          }}
          className="absolute left-1 top-1 bottom-1 w-[46px] bg-red-600 active:bg-red-700 text-white rounded-lg flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md z-20 touch-none"
        >
          <ChevronsRight className="w-5 h-5 stroke-[2.5]" />
        </div>
      )}
    </div>
  );
};
