import React, { useState, useRef, useEffect } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Barcode, Camera, RefreshCw, CheckCircle2, ScanLine } from 'lucide-react';
import { Product, Language } from '../types';
import { getTranslation } from '../i18n';

interface BarcodeScannerModalProps {
  products: Product[];
  language: Language;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
}

// Restrict to 1D retail barcode formats for faster, more accurate scanning
const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODABAR,
];

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  products,
  language,
  onClose,
  onSelectProduct,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [inputCode, setInputCode] = useState('');
  const [matchedProduct, setMatchedProduct] = useState<Product | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [scanCount, setScanCount] = useState(0);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerIdRef = useRef<string>('barcode-scanner-region');
  const isScanningRef = useRef(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleManualSearch = (code: string) => {
    setInputCode(code);
    if (!code.trim()) {
      setMatchedProduct(null);
      return;
    }

    const found = products.find((p) => p.barcode && p.barcode.trim() === code.trim());
    setMatchedProduct(found || null);
  };

  const startCamera = async () => {
    setCameraError(null);
    setIsStarting(true);

    try {
      // Create scanner instance if not already created
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(scannerIdRef.current, {
          formatsToSupport: SUPPORTED_FORMATS,
          verbose: false,
        });
      }

      const scanner = scannerRef.current;

      // Start scanning with back camera
      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 120 },
          aspectRatio: 1.5,
        },
        (decodedText) => {
          // Debounce: ignore duplicate scans within 1.5s
          if (isScanningRef.current) return;
          isScanningRef.current = true;
          setTimeout(() => { isScanningRef.current = false; }, 1500);

          setLastScanned(decodedText);
          setInputCode(decodedText);
          setScanCount((c) => c + 1);

          const found = products.find((p) => p.barcode && p.barcode.trim() === decodedText.trim());
          setMatchedProduct(found || null);
        },
        () => {
          // Per-frame error callback — ignore, just keep scanning
        }
      );

      setIsCameraActive(true);
    } catch (err: any) {
      console.error('Camera start error:', err);
      setCameraError(t('camera_not_found'));
    } finally {
      setIsStarting(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current && isCameraActive) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (err) {
        // Ignore stop errors
      }
    }
    setIsCameraActive(false);
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-[2rem] w-full max-w-lg p-6 sm:p-8 shadow-2xl relative">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Barcode className="w-4 h-4" />
            </div>
            {t('scan_barcode')}
          </h3>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera View Area */}
        <div className="mb-5 bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 relative aspect-video flex flex-col items-center justify-center">
          {/* Scanner region — html5-qrcode injects the video here */}
          <div
            id={scannerIdRef.current}
            className={`w-full h-full ${isCameraActive ? 'block' : 'hidden'}`}
          />

          {/* Scan overlay guide */}
          {isCameraActive && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="relative w-56 h-28">
                {/* Corner brackets */}
                <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
                {/* Center line */}
                <div className="absolute top-1/2 left-2 right-2 h-0.5 bg-emerald-400/70 animate-pulse" />
              </div>
            </div>
          )}

          {!isCameraActive && !isStarting && (
            <div className="text-center p-6">
              <Camera className="w-10 h-10 text-slate-500 mx-auto mb-2" />
              <p className="text-xs text-slate-400 mb-3 font-medium">اضغط لتشغيل الكاميرا ومسح الباركوود</p>
              <button
                onClick={startCamera}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition shadow-md shadow-emerald-600/20"
              >
                {t('start_camera')}
              </button>
            </div>
          )}

          {isStarting && (
            <div className="text-center p-6">
              <RefreshCw className="w-8 h-8 text-slate-400 mx-auto mb-2 animate-spin" />
              <p className="text-xs text-slate-400 font-medium">جاري تشغيل الكاميرا...</p>
            </div>
          )}

          {isCameraActive && (
            <button
              onClick={stopCamera}
              className="absolute bottom-3 right-3 px-3 py-1.5 bg-rose-600 text-white text-xs font-bold rounded-xl backdrop-blur shadow-md z-10"
            >
              {t('stop_camera')}
            </button>
          )}

          {cameraError && (
            <div className="absolute inset-0 bg-slate-900/90 flex items-center justify-center p-4 text-center text-xs text-rose-400 font-bold">
              <div>
                <p>{cameraError}</p>
                <button
                  onClick={() => setCameraError(null)}
                  className="mt-3 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-xl transition"
                >
                  إعادة المحاولة
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Last scanned indicator */}
        {lastScanned && (
          <div className="mb-3 flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <ScanLine className="w-4 h-4 text-indigo-600 shrink-0" />
            <span className="text-slate-500 font-medium">آخر رمز ممسوح:</span>
            <span className="font-mono font-bold text-slate-900">{lastScanned}</span>
            {scanCount > 1 && <span className="text-slate-400">({scanCount})</span>}
          </div>
        )}

        {/* Barcode Quick Filter Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              إدخال رمز الباركوود يدوياً أو بقارئ الليزر (Laser Scanner)
            </label>
            <input
              type="text"
              autoFocus
              value={inputCode}
              onChange={(e) => handleManualSearch(e.target.value)}
              placeholder="امسح الرمز أو اكتب هنا: 6111000111223"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-3.5 text-slate-900 placeholder-slate-400 font-mono text-xs font-bold focus:outline-none focus:border-indigo-600 focus:bg-white transition"
            />
          </div>

          {/* Quick Barcode Preset Buttons */}
          <div className="flex flex-wrap gap-1.5">
            <span className="text-[11px] text-slate-500 font-medium flex items-center mr-1">رموز للتجربة:</span>
            {products.filter((p) => p.barcode).slice(0, 3).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleManualSearch(p.barcode!)}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-indigo-700 font-mono text-[11px] font-bold rounded-lg border border-slate-200 transition"
              >
                {p.barcode}
              </button>
            ))}
          </div>

          {/* Result Card */}
          {matchedProduct ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  تم العثور على المنتج!
                </div>
                <div className="text-sm font-black text-slate-900 mt-1">{matchedProduct.name}</div>
                <div className="text-xs text-slate-600 font-medium mt-0.5">
                  السعر: <strong className="text-indigo-600">{matchedProduct.price} MAD</strong> | المتوفر: {matchedProduct.quantity}
                </div>
              </div>

              <button
                onClick={() => {
                  stopCamera();
                  onSelectProduct(matchedProduct);
                }}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition shadow-md shadow-indigo-600/20"
              >
                عرض / تزويد
              </button>
            </div>
          ) : inputCode.trim().length > 0 ? (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 font-bold text-center">
              لم يتم العثور على منتج بهذا الباركوود ({inputCode})
            </div>
          ) : null}

        </div>

      </div>
    </div>
  );
};