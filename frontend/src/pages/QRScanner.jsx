import React, { useEffect, useState, useContext, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { walletAPI, authAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Confetti from 'react-confetti';
import {
  QrCode,
  Camera,
  Upload,
  CheckCircle2,
  AlertCircle,
  Store,
  ArrowLeft,
  Wallet
} from 'lucide-react';

const QRScanner = () => {
  const { user, getMe } = useContext(AuthContext);
  const navigate = useNavigate();

  const [step, setStep] = useState('scan'); // 'scan' | 'pay' | 'success'
  const [merchantId, setMerchantId] = useState('');
  const [merchantName, setMerchantName] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [lastTxId, setLastTxId] = useState('');

  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch (e) {
        // ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const handleDecodedQR = async (decodedText) => {
    setError('');
    await stopScanner();

    let extractedId = decodedText?.trim();
    try {
      const parsed = JSON.parse(decodedText);
      if (parsed.merchantId) {
        extractedId = parsed.merchantId;
      }
    } catch (e) {
      // plain string merchant ID
    }

    if (!extractedId) {
      setError('Invalid QR code. Please scan a valid LPU Coin merchant QR.');
      return;
    }

    try {
      setLoading(true);
      const res = await authAPI.getMerchantInfo(extractedId);
      setMerchantId(extractedId);
      setMerchantName(res.data?.merchant?.name || 'Campus Merchant');
      setStep('pay');
    } catch (err) {
      setError('Merchant not found for this QR code.');
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    setError('');
    await stopScanner();

    try {
      const html5QrCode = new Html5Qrcode('qr-reader-region');
      scannerRef.current = html5QrCode;
      setCameraActive(true);

      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        (decodedText) => handleDecodedQR(decodedText),
        () => {}
      );
    } catch (err) {
      setCameraActive(false);
      setError('Unable to access camera. You can upload a QR code image instead.');
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    await stopScanner();

    try {
      const html5QrCode = new Html5Qrcode('qr-file-reader');
      const result = await html5QrCode.scanFile(file, false);
      html5QrCode.clear();
      await handleDecodedQR(result);
    } catch (err) {
      setError('Could not read a valid QR code from that image.');
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setError('');
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid payment amount.');
      return;
    }

    if (Number(user?.walletBalance || 0) < numericAmount) {
      setError('Insufficient wallet balance. Please add money first.');
      return;
    }

    try {
      setLoading(true);
      const res = await walletAPI.processPayment(merchantId, numericAmount);
      setLastTxId(res.data?.transactionId || '');
      if (getMe) await getMe().catch(() => {});
      setStep('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-6">
      {step === 'success' && <Confetti numberOfPieces={160} recycle={false} />}

      <div className="mb-5 flex items-center justify-between">
        <button
          onClick={() => {
            stopScanner();
            navigate(-1);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft size={15} /> Back
        </button>

        <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-slate-200 px-3 py-1.5 rounded-full text-slate-700">
          <Wallet size={14} className="text-indigo-600" />
          <span>Balance: ₹{Number(user?.walletBalance || 0).toLocaleString('en-IN')}</span>
        </div>
      </div>

      <div className="fintech-card rounded-3xl p-6 sm:p-8">
        {error && (
          <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 'scan' && (
          <div className="space-y-5 text-center">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <QrCode size={24} />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">Scan &amp; Pay</h1>
              <p className="text-sm text-slate-500 mt-1">
                Scan a campus merchant QR code or upload a QR image.
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 min-h-[260px] flex items-center justify-center relative">
              <div id="qr-reader-region" className="w-full" />
              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-slate-300">
                  <Camera size={36} className="mb-2 text-indigo-400" />
                  <p className="text-xs font-medium">Camera is currently off</p>
                </div>
              )}
            </div>

            <div id="qr-file-reader" className="hidden" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="btn-primary flex items-center justify-center gap-2 text-sm"
                >
                  <Camera size={16} />
                  <span>Open Camera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopScanner}
                  className="btn-secondary flex items-center justify-center gap-2 text-sm text-rose-600 border-rose-200 bg-rose-50"
                >
                  <span>Stop Camera</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary flex items-center justify-center gap-2 text-sm"
              >
                <Upload size={16} className="text-indigo-600" />
                <span>Upload QR Image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </div>
        )}

        {step === 'pay' && (
          <form onSubmit={handlePayment} className="space-y-5">
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <Store size={22} />
              </div>
              <div>
                <p className="text-xs font-semibold text-indigo-700">Paying To</p>
                <h2 className="text-lg font-bold text-slate-900">{merchantName}</h2>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Enter Amount (₹ / LP)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="input-field text-3xl font-extrabold text-center py-4"
              />
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStep('scan');
                  setAmount('');
                  setError('');
                }}
                className="flex-1 btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 btn-primary text-sm disabled:opacity-60"
              >
                {loading ? 'Processing...' : `Pay ₹${amount || 0}`}
              </button>
            </div>
          </form>
        )}

        {step === 'success' && (
          <div className="text-center py-4 space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 size={36} />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-slate-900">Payment Successful!</h2>
              <p className="text-sm text-slate-500 mt-1">
                You paid <strong className="text-slate-900">₹{Number(amount).toLocaleString('en-IN')}</strong> to{' '}
                <strong className="text-slate-900">{merchantName}</strong>
              </p>
              {lastTxId && (
                <p className="text-xs font-mono text-slate-500 bg-slate-100 inline-block px-3 py-1 rounded-lg mt-3">
                  Reference: {lastTxId}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button onClick={() => navigate('/')} className="flex-1 btn-primary text-sm">
                Back to Home
              </button>
              <button
                onClick={() => {
                  setStep('scan');
                  setAmount('');
                  setMerchantId('');
                }}
                className="flex-1 btn-secondary text-sm"
              >
                Pay Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRScanner;
