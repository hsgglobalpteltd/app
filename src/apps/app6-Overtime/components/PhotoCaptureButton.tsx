import React, { useRef, useState } from 'react';
import { Camera, RefreshCw, CheckCircle2, Eye, X } from 'lucide-react';
import { stampWatermarkOnPhoto } from '../utils/watermark';

interface PhotoCaptureButtonProps {
  label: string;
  sublabel?: string;
  type: 'CLOCK IN' | 'CLOCK OUT';
  staffName: string;
  employeeId: string;
  photoUrl: string | null;
  onPhotoCaptured: (base64Url: string) => void;
  onClearPhoto?: () => void;
  disabled?: boolean;
  compact?: boolean;
}

export const PhotoCaptureButton: React.FC<PhotoCaptureButtonProps> = ({
  label,
  sublabel,
  type,
  staffName,
  employeeId,
  photoUrl,
  onPhotoCaptured,
  onClearPhoto,
  disabled = false,
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessing(true);
      const watermarked = await stampWatermarkOnPhoto(file, {
        staffName,
        employeeId,
        type,
        timestamp: Date.now(),
      });
      onPhotoCaptured(watermarked);
    } catch (err) {
      console.error('Error stamping photo watermark:', err);
      alert('Failed to process photo watermark. Please try again.');
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="w-full flex flex-col gap-2">
      {/* Hidden native camera capture input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || isProcessing}
      />

      {!photoUrl ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || isProcessing}
          className={`w-full ${compact ? 'py-4 px-2 min-h-[140px]' : 'py-4 px-4'} rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all duration-200 ${
            disabled
              ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
              : 'border-blue-400/80 bg-blue-50/50 hover:bg-blue-50 active:scale-98 text-blue-700 cursor-pointer'
          }`}
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
              <span className="text-[11px] font-bold text-blue-700">Processing...</span>
            </>
          ) : (
            <>
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <Camera className="w-5 h-5" />
              </div>
              <div className="text-center">
                <p className="text-xs font-bold text-slate-900">{label}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {sublabel || 'Tap to snap'}
                </p>
              </div>
            </>
          )}
        </button>
      ) : (
        <div className={`relative w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm ${compact ? 'h-[140px]' : ''}`}>
          {/* Photo Preview */}
          <img
            src={photoUrl}
            alt="Proof"
            className={`w-full ${compact ? 'h-[140px]' : 'max-h-56'} object-cover object-bottom`}
          />

          {/* Action Overlay */}
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-lg backdrop-blur-sm transition-all cursor-pointer"
              title="View full photo"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            {onClearPhoto && (
              <button
                type="button"
                onClick={onClearPhoto}
                className="p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-lg backdrop-blur-sm transition-all cursor-pointer"
                title="Retake photo"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Bottom Success Banner */}
          <div className="absolute bottom-0 inset-x-0 p-1.5 bg-emerald-600/90 text-white flex items-center justify-between text-[10px] font-semibold px-2.5 backdrop-blur-xs">
            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 shrink-0" />
              <span>Captured</span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="underline font-bold text-white hover:text-emerald-100 cursor-pointer"
            >
              Retake
            </button>
          </div>
        </div>
      )}

      {/* Full Photo Modal */}
      {showPreviewModal && photoUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-in fade-in duration-200">
          <button
            onClick={() => setShowPreviewModal(false)}
            className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/30 text-white rounded-full transition-all"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={photoUrl}
            alt="Full Proof"
            className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
