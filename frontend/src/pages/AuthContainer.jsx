import React, { useState, useEffect, useRef, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import * as faceapi from '@vladmandic/face-api';
import { authAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { Lock, Mail, ChevronRight, CheckCircle2, X, Loader2 } from 'lucide-react';

export default function AuthContainer() {
  const [isLogin, setIsLogin] = useState(true);
  const [regStep, setRegStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'user', collegeId: '', phoneNumber: '', otp: ''
  });
  const [error, setError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('Align your face within the circle...');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [faceDescriptor, setFaceDescriptor] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState({ type: '', msg: '' });

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanLoopRef = useRef(null);
  const isProcessingRef = useRef(false);
  const isMountedRef = useRef(true);

  const { login, register, forgotPassword } = useContext(AuthContext);
  const navigate = useNavigate();

  const LPU_LOGO = "/logo192.png";

  useEffect(() => {
    isMountedRef.current = true;
    const loadModels = async () => {
      try {
        const URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(URL)
        ]);
        if (isMountedRef.current) setModelsLoaded(true);
      } catch (e) {
        console.error("AI Node Offline");
      }
    };
    loadModels();

    return () => {
      isMountedRef.current = false;
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (scanLoopRef.current) {
      clearInterval(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    isProcessingRef.current = false;
    if (isMountedRef.current) {
      setIsScanning(false);
    }
  };

  const handleLoginAttempt = async (e) => {
    e.preventDefault();
    setError('');
    if (formData.email === 'admin@lpu.in' && formData.password === 'Admin123') {
      try {
        await login(formData.email, formData.password);
        navigate('/admin');
        return;
      } catch (err) {
        setError("ADMIN ACCESS DENIED");
        return;
      }
    }
    handleBiometricAuth();
  };

  const handleForgotRequest = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetStatus({ type: 'error', msg: 'Please enter your registered email.' });
      return;
    }
    setResetStatus({ type: 'loading', msg: 'Verifying identity...' });
    try {
      await forgotPassword(resetEmail.trim());
      setResetStatus({ type: 'success', msg: 'Recovery key sent to your email.' });
      setTimeout(() => {
        if (isMountedRef.current) {
          setShowForgotModal(false);
          setResetStatus({ type: '', msg: '' });
          setResetEmail('');
        }
      }, 2000);
    } catch (err) {
      setResetStatus({ type: 'error', msg: err.response?.data?.message || 'Account not found.' });
    }
  };

  const handleBiometricAuth = async () => {
    if (!modelsLoaded) {
      setError("AI face models are still initializing, please wait a moment.");
      return;
    }
    setIsScanning(true);
    setScanStatus('Align your face within the circle...');
    setError('');
    isProcessingRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }
      });
      if (!isMountedRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;

      let attempts = 0;
      scanLoopRef.current = setInterval(async () => {
        if (!videoRef.current || isProcessingRef.current) return;
        attempts++;

        try {
          const detection = await faceapi
            .detectSingleFace(
              videoRef.current,
              new faceapi.TinyFaceDetectorOptions({ inputSize: 160, scoreThreshold: 0.4 })
            )
            .withFaceLandmarks()
            .withFaceDescriptor();

          if (detection && !isProcessingRef.current) {
            isProcessingRef.current = true;
            clearInterval(scanLoopRef.current);
            scanLoopRef.current = null;

            if (isLogin) {
              setScanStatus('Verifying identity with server...');
              try {
                const res = await authAPI.getFaceData(formData.email);
                if (!isMountedRef.current) return;
                const distance = faceapi.euclideanDistance(
                  detection.descriptor,
                  new Float32Array(res.data.faceDescriptor)
                );
                if (distance < 0.6) {
                  await login(formData.email, formData.password);
                  stopCamera();
                  navigate('/');
                } else {
                  setError("BIOMETRIC MISMATCH - FACE DID NOT MATCH");
                  stopCamera();
                }
              } catch (err) {
                if (!isMountedRef.current) return;
                const errMsg = err.code === 'ECONNABORTED' || !err.response
                  ? "SERVER WAKING UP OR UNREACHABLE - PLEASE RETRY IN 15s"
                  : (err.response?.data?.message || "ACCOUNT NOT FOUND");
                setError(errMsg);
                stopCamera();
              }
            } else {
              setFaceDescriptor(Array.from(detection.descriptor));
              stopCamera();
              setRegStep(3);
            }
            return;
          }
        } catch (scanErr) {
          // Ignore single frame detection error and retry
        }

        if (attempts >= 20 && !isProcessingRef.current) {
          setError("FACE NOT DETECTED - PLEASE RE-SCAN");
          stopCamera();
        }
      }, 600);
    } catch (err) {
      setError("CAMERA ACCESS BLOCKED OR UNAVAILABLE");
      stopCamera();
    }
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');
    setIsSendingOtp(true);
    try {
      const res = await authAPI.sendOTP(formData.email);
      if (res.status === 200 || res.data.success) {
        setRegStep(2);
      }
    } catch (err) {
      setError(err.response?.data?.message || "SERVER BUSY... PLEASE RETRY IN 10s");
    } finally {
      if (isMountedRef.current) setIsSendingOtp(false);
    }
  };

  return (
    <div className="min-h-[calc(100dvh-165px)] md:min-h-[calc(100dvh-115px)] w-full bg-[#010409] flex items-center justify-center py-6 px-4 font-sans selection:bg-blue-500/30">
      {/* Face Scan Overlay */}
      <AnimatePresence>
        {isScanning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center p-6 backdrop-blur-xl"
          >
            <div className="relative w-52 h-52 md:w-60 md:h-60 rounded-full border-2 border-blue-500/40 overflow-hidden shadow-2xl">
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
              <motion.div
                animate={{ top: ["0%", "100%", "0%"] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute w-full h-[2px] bg-blue-400 shadow-[0_0_15px_#3b82f6] z-20"
              />
            </div>
            <h2 className="text-white font-bold tracking-widest mt-6 uppercase text-xs animate-pulse">
              {scanStatus}
            </h2>
            <button
              type="button"
              onClick={stopCamera}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2 rounded-full bg-white/10 border border-white/20 text-slate-200 text-xs font-bold uppercase tracking-wider hover:bg-red-600 hover:border-red-500 transition-colors"
            >
              <X size={14} /> Cancel Scan
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Responsive Auth Card */}
      <div className="relative w-full max-w-[380px] md:max-w-[760px] md:min-h-[500px] bg-[#0d1117] rounded-[2rem] md:rounded-[3rem] border border-white/10 shadow-2xl flex flex-col md:flex-row overflow-hidden z-10 shadow-black/90">
        {/* Mobile Header */}
        <div className="md:hidden pt-7 pb-2 flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center mb-2">
            <img src={LPU_LOGO} className="h-8 w-8 object-contain" alt="LPU Coin" />
          </div>
          <h1 className="text-sm font-black italic text-white tracking-widest uppercase">
            LPU <span className="text-blue-400">COIN</span>
          </h1>
        </div>

        {/* LEFT: LOGIN SECTION */}
        <div className={`w-full md:w-1/2 p-6 md:p-10 flex flex-col justify-center ${!isLogin && 'hidden md:flex'}`}>
          <h2 className="text-xl md:text-2xl font-black text-white italic uppercase mb-6 tracking-tight text-center md:text-left leading-none">
            Sign <span className="text-blue-400">In</span>
          </h2>
          <form onSubmit={handleLoginAttempt} className="space-y-4">
            <div className="relative flex items-center bg-black/40 border border-white/10 rounded-xl focus-within:border-blue-500/60 transition-all group">
              <Mail className="absolute left-3.5 text-slate-400 group-focus-within:text-blue-400" size={16} />
              <input
                required
                type="email"
                value={formData.email}
                placeholder="Email Address"
                className="w-full bg-transparent py-3 pr-3 pl-10 text-xs md:text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="relative flex items-center bg-black/40 border border-white/10 rounded-xl focus-within:border-blue-500/60 transition-all group">
              <Lock className="absolute left-3.5 text-slate-400 group-focus-within:text-blue-400" size={16} />
              <input
                required
                type="password"
                value={formData.password}
                placeholder="Security Key"
                className="w-full bg-transparent py-3 pr-3 pl-10 text-xs md:text-sm font-semibold text-white placeholder:text-slate-500 outline-none"
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-3 rounded-xl text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all"
            >
              Authorize Access
            </button>
          </form>

          <div className="mt-5 text-center md:text-left">
            <button
              type="button"
              onClick={() => { setShowForgotModal(true); setResetStatus({ type: '', msg: '' }); }}
              className="text-xs font-bold text-slate-300 uppercase hover:text-blue-400 transition-colors"
            >
              Forgot Password?
            </button>
            <div className="mt-4 md:hidden pt-4 border-t border-white/10 flex flex-col items-center">
              <button
                type="button"
                onClick={() => { setIsLogin(false); setError(''); }}
                className="text-blue-400 text-xs font-black uppercase tracking-widest inline-flex items-center gap-1"
              >
                Enroll New Node <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: REGISTER SECTION */}
        <div className={`w-full md:w-1/2 p-6 md:p-10 flex flex-col justify-center bg-[#0d1117] md:border-l border-white/10 ${isLogin && 'hidden md:flex'}`}>
          <h2 className="text-xl md:text-2xl font-black text-emerald-400 italic uppercase mb-5 text-center md:text-left leading-none">
            Enroll <span className="text-white font-normal">Node</span>
          </h2>
          <AnimatePresence mode="wait">
            {regStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                <div className="flex bg-black/40 p-1 rounded-xl border border-white/10 mb-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'user' })}
                    className={`flex-1 py-2 text-xs font-black uppercase rounded-lg transition-all ${formData.role === 'user' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'merchant' })}
                    className={`flex-1 py-2 text-xs font-black uppercase rounded-lg transition-all ${formData.role === 'merchant' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
                  >
                    Vendor
                  </button>
                </div>
                <form onSubmit={handleSendOTP} className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={formData.name}
                    placeholder={formData.role === 'user' ? "Full Name" : "Shop Name"}
                    className="bg-black/30 p-2.5 text-xs rounded-lg border border-white/10 text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                  <input
                    required
                    value={formData.collegeId}
                    placeholder={formData.role === 'user' ? "Reg ID" : "Vendor ID"}
                    className="bg-black/30 p-2.5 text-xs rounded-lg border border-white/10 font-mono text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                    onChange={(e) => setFormData({ ...formData, collegeId: e.target.value })}
                  />
                  <input
                    required
                    value={formData.phoneNumber}
                    placeholder="Mobile No."
                    className="bg-black/30 p-2.5 text-xs rounded-lg border border-white/10 text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  />
                  <input
                    required
                    type="email"
                    value={formData.email}
                    placeholder="Email Address"
                    className="bg-black/30 p-2.5 text-xs rounded-lg border border-white/10 text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                  <button
                    type="submit"
                    disabled={isSendingOtp}
                    className="md:col-span-2 w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 py-3 rounded-xl text-white font-black text-xs uppercase tracking-widest mt-1 inline-flex items-center justify-center gap-2"
                  >
                    {isSendingOtp ? <><Loader2 size={14} className="animate-spin" /> Sending OTP...</> : 'Request OTP'}
                  </button>
                </form>
                <button
                  type="button"
                  onClick={() => { setIsLogin(true); setError(''); }}
                  className="md:hidden w-full text-slate-300 text-xs font-bold uppercase underline mt-2 text-center"
                >
                  Existing Node? Sign In
                </button>
              </motion.div>
            )}

            {regStep === 2 && (
              <motion.div key="step2" initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ opacity: 0 }} className="space-y-4 text-center py-2">
                <p className="text-xs text-slate-300 font-black uppercase tracking-[0.2em]">Verification Protocol</p>
                <input
                  required
                  maxLength="6"
                  value={formData.otp}
                  placeholder="000000"
                  className="text-center text-3xl font-black tracking-[0.4em] text-emerald-400 bg-transparent border-b border-emerald-500/40 rounded-none w-full focus:ring-0 focus:border-emerald-500 outline-none"
                  onChange={(e) => setFormData({ ...formData, otp: e.target.value })}
                />
                <button
                  type="button"
                  onClick={handleBiometricAuth}
                  className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl text-white font-black text-xs uppercase tracking-widest shadow-lg"
                >
                  Verify &amp; Scan
                </button>
                <button
                  type="button"
                  onClick={() => setRegStep(1)}
                  className="text-xs text-slate-300 font-bold uppercase underline"
                >
                  Change Details
                </button>
              </motion.div>
            )}

            {regStep === 3 && (
              <motion.form
                key="step3"
                initial={{ y: 10 }}
                animate={{ y: 0 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  await register(formData.name, formData.email, formData.password, formData.role, formData.collegeId, formData.phoneNumber, faceDescriptor, formData.otp);
                  navigate('/');
                }}
                className="space-y-3 py-2 text-center"
              >
                <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 flex items-center justify-center gap-3">
                  <CheckCircle2 className="text-emerald-400" size={18} />
                  <p className="text-xs font-black text-white uppercase tracking-tight italic">Identity Secured</p>
                </div>
                <input
                  required
                  type="password"
                  value={formData.password}
                  placeholder="Create Security Key"
                  className="bg-black/30 p-3 text-xs rounded-xl border border-white/10 text-white w-full outline-none focus:border-emerald-500"
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 py-3 rounded-xl text-white font-black text-xs uppercase tracking-widest shadow-xl">
                  Establish Nexus Identity
                </button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        {/* DESKTOP OVERLAY */}
        <motion.div
          animate={{ x: isLogin ? '100%' : '0%' }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          className="hidden md:flex absolute top-0 left-0 w-1/2 h-full z-50 bg-[#0f1623] border-x border-[#30363d] flex-col items-center justify-center p-8 text-center shadow-2xl shadow-black"
        >
          <motion.img
            animate={{ rotate: 360 }}
            transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
            src={LPU_LOGO}
            alt="LPU Coin Emblem"
            className="w-20 h-20 object-contain mb-6 drop-shadow-xl"
          />
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase italic leading-none">
            LPU <span className="text-blue-400 font-normal">COIN</span>
          </h1>
          <p className="text-[10px] text-slate-300 font-bold uppercase tracking-[0.4em] mt-3 italic text-center leading-none">
            Campus Economy Node
          </p>
          <button
            type="button"
            onClick={() => { setIsLogin(!isLogin); setRegStep(1); setError(''); }}
            className="mt-10 px-8 py-3 border-2 border-white/15 rounded-full font-black text-xs uppercase text-white hover:border-blue-400 hover:bg-blue-600/10 transition-all active:scale-95 shadow-xl"
          >
            {isLogin ? "Enroll Node" : "Access Hub"}
          </button>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md text-center">
            <motion.form
              onSubmit={handleForgotRequest}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="bg-[#0d1117] border border-white/15 p-7 rounded-[2rem] w-full max-w-[320px] shadow-2xl"
            >
              <Mail size={24} className="mx-auto mb-3 text-blue-400" />
              <h3 className="text-sm font-black uppercase text-white mb-4 italic tracking-widest">System Recovery</h3>
              <input
                required
                type="email"
                value={resetEmail}
                placeholder="Enter registered email"
                className="bg-black/40 p-3 text-xs rounded-xl border border-white/15 text-white placeholder:text-slate-500 text-center w-full mb-3 outline-none focus:border-blue-500"
                onChange={(e) => setResetEmail(e.target.value)}
              />
              {resetStatus.msg && (
                <p className={`text-xs font-bold mb-3 ${resetStatus.type === 'error' ? 'text-red-400' : resetStatus.type === 'success' ? 'text-emerald-400' : 'text-blue-400'}`}>
                  {resetStatus.msg}
                </p>
              )}
              <button
                type="submit"
                disabled={resetStatus.type === 'loading'}
                className="w-full bg-blue-600 hover:bg-blue-500 py-3 rounded-xl text-white font-black text-xs uppercase tracking-widest shadow-lg"
              >
                {resetStatus.type === 'loading' ? 'Sending...' : 'Request Key'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForgotModal(false); setResetStatus({ type: '', msg: '' }); }}
                className="mt-4 text-xs text-slate-300 hover:text-white font-bold uppercase tracking-widest"
              >
                Abort
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[220] max-w-md w-[90%] bg-red-600/95 border border-red-400/50 text-white text-xs font-bold uppercase py-2.5 px-4 rounded-xl text-center tracking-wider shadow-2xl flex items-center justify-between gap-3">
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss error" className="text-white/80 hover:text-white">
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
