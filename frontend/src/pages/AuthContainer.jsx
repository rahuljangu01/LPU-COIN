import React, { useState, useEffect, useRef, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import * as faceapi from '@vladmandic/face-api';
import { authAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import {
  Lock, Mail, User, ChevronRight, ChevronLeft, Loader2, CheckCircle2,
  Hash, Phone, Store, GraduationCap, Eye, EyeOff, ShieldCheck, Zap, QrCode, ScanFace, X
} from 'lucide-react';

export default function AuthContainer() {
  const location = useLocation();
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(location.pathname !== '/register');
  const [regStep, setRegStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'user', collegeId: '', phoneNumber: '', otp: ''
  });
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);
  const [error, setError] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('Align your face within the circle...');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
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
  const LPU_LOGO = "/logo192.png";

  useEffect(() => {
    setIsLogin(location.pathname !== '/register');
    setError('');
  }, [location.pathname]);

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

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setShowForgotModal(false);
        if (isScanning) stopCamera();
      }
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('keydown', handleEsc);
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
    if (isMountedRef.current) setIsScanning(false);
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
        setError("ADMIN ACCESS DENIED - CHECK SERVER CONNECTION");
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
      setError("AI biometric models are loading, please retry in a moment.");
      return;
    }
    setIsScanning(true);
    setScanStatus('Align your face within the scanner frame...');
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
          // Retry next frame
        }

        if (attempts >= 20 && !isProcessingRef.current) {
          setError("FACE NOT DETECTED - ENSURE GOOD LIGHTING & RETRY");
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

  const handleCompleteRegister = async (e) => {
    e.preventDefault();
    setError('');
    setIsRegistering(true);
    try {
      await register(
        formData.name, formData.email, formData.password, formData.role,
        formData.collegeId, formData.phoneNumber, faceDescriptor, formData.otp
      );
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || "REGISTRATION FAILED - PLEASE VERIFY DETAILS");
    } finally {
      if (isMountedRef.current) setIsRegistering(false);
    }
  };

  const switchMode = (loginMode) => {
    setIsLogin(loginMode);
    setRegStep(1);
    setError('');
  };

  return (
    <div className="min-h-[calc(100dvh-140px)] md:min-h-[calc(100dvh-105px)] w-full flex items-center justify-center py-6 px-4 relative font-sans selection:bg-sky-500/30">
      {/* Subtle Ambient Lights */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute top-16 left-1/4 w-72 h-72 bg-sky-500/10 rounded-full blur-[110px]" />
        <div className="absolute bottom-10 right-1/4 w-80 h-80 bg-emerald-500/10 rounded-full blur-[120px]" />
      </div>

      {/* Face Scan Overlay */}
      <AnimatePresence>
        {isScanning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-slate-950/95 flex flex-col items-center justify-center p-6 backdrop-blur-xl"
          >
            <div className="relative w-56 h-56 md:w-64 md:h-64 rounded-full border-2 border-sky-400/50 overflow-hidden shadow-[0_0_50px_rgba(56,189,248,0.25)]">
              <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
              <motion.div
                animate={{ top: ["0%", "100%", "0%"] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute left-0 w-full h-[2px] bg-sky-400 shadow-[0_0_18px_#38bdf8] z-20"
              />
            </div>
            <div className="mt-6 flex items-center gap-2 text-sky-400">
              <ScanFace size={18} className="animate-pulse" />
              <h2 className="text-white font-bold tracking-wider uppercase text-xs">
                {scanStatus}
              </h2>
            </div>
            <button
              type="button"
              onClick={stopCamera}
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 border border-white/20 text-slate-200 text-xs font-bold uppercase tracking-wider hover:bg-red-600 hover:border-red-500 transition-colors"
            >
              <X size={14} /> Cancel Scan
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Split Auth Card */}
      <div className="relative w-full max-w-[420px] md:max-w-[920px] md:min-h-[560px] bg-[#0a101f]/95 backdrop-blur-2xl rounded-[2rem] md:rounded-[2.5rem] border border-sky-500/20 shadow-[0_25px_70px_rgba(0,0,0,0.75)] flex flex-col md:flex-row overflow-hidden z-10">

        {/* Mobile Brand Header & Segmented Switcher */}
        <div className="md:hidden pt-6 px-6 pb-2 flex flex-col items-center">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-400/25 flex items-center justify-center">
              <img src={LPU_LOGO} className="h-7 w-7 object-contain" alt="LPU Coin" />
            </div>
            <div>
              <h1 className="text-base font-black text-white tracking-tight uppercase leading-none">
                LPU <span className="text-sky-400">COIN</span>
              </h1>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest mt-0.5">Campus Digital Wallet</p>
            </div>
          </div>

          <div className="w-full grid grid-cols-2 bg-slate-900/90 p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                isLogin ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                !isLogin ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* LEFT PANEL: SIGN IN */}
        <div className={`w-full md:w-1/2 p-6 sm:p-8 md:p-11 flex flex-col justify-center ${!isLogin && 'hidden md:flex'}`}>
          <div className="mb-6">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-sky-400 bg-sky-500/10 border border-sky-500/25 px-3 py-1 rounded-full mb-3">
              <ShieldCheck size={13} /> Biometric Protected
            </span>
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              Welcome <span className="text-sky-400">Back</span>
            </h2>
            <p className="text-slate-400 text-xs md:text-sm mt-1">
              Sign in to access your campus wallet, QR pay, and mess pass.
            </p>
          </div>

          <form onSubmit={handleLoginAttempt} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">Campus Email</label>
              <div className="relative flex items-center bg-slate-900/80 border border-white/10 rounded-xl focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-500/20 transition-all group">
                <Mail className="absolute left-3.5 text-slate-400 group-focus-within:text-sky-400" size={16} />
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  placeholder="name@lpu.in"
                  className="w-full bg-transparent py-3 pr-3.5 pl-10 text-sm font-medium text-white placeholder:text-slate-500 outline-none"
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Password</label>
                <button
                  type="button"
                  onClick={() => { setShowForgotModal(true); setResetStatus({ type: '', msg: '' }); }}
                  className="text-[11px] font-bold text-sky-400 hover:text-sky-300 transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative flex items-center bg-slate-900/80 border border-white/10 rounded-xl focus-within:border-sky-400 focus-within:ring-2 focus-within:ring-sky-500/20 transition-all group">
                <Lock className="absolute left-3.5 text-slate-400 group-focus-within:text-sky-400" size={16} />
                <input
                  required
                  type={showLoginPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={formData.password}
                  placeholder="Enter your password"
                  className="w-full bg-transparent py-3 pr-11 pl-10 text-sm font-medium text-white placeholder:text-slate-500 outline-none"
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass(!showLoginPass)}
                  aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 text-slate-400 hover:text-white transition-colors"
                >
                  {showLoginPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold py-3.5 rounded-xl text-xs uppercase tracking-widest shadow-lg shadow-sky-900/30 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2"
            >
              <span>Authorize &amp; Sign In</span>
              <ChevronRight size={16} />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400 md:hidden">
            Don't have an account?{' '}
            <button type="button" onClick={() => switchMode(false)} className="text-emerald-400 font-bold hover:underline">
              Create Account
            </button>
          </p>
        </div>

        {/* RIGHT PANEL: CREATE ACCOUNT / ENROLL */}
        <div className={`w-full md:w-1/2 p-6 sm:p-8 md:p-10 flex flex-col justify-center bg-[#0a101f] md:border-l border-white/10 ${isLogin && 'hidden md:flex'}`}>
          <div className="mb-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-full">
                Step {regStep} of 3
              </span>
              <div className="flex gap-1.5">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 w-6 rounded-full transition-colors ${regStep >= step ? 'bg-emerald-400' : 'bg-slate-700'}`}
                  />
                ))}
              </div>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
              Create <span className="text-emerald-400">Account</span>
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              {regStep === 1 && 'Enter your campus details to receive a verification OTP.'}
              {regStep === 2 && 'Verify your OTP and capture your facial biometric key.'}
              {regStep === 3 && 'Set a strong password to finalize your LPU Coin wallet.'}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {regStep === 1 && (
              <motion.div key="step1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-3.5">
                {/* Role Switcher */}
                <div className="grid grid-cols-2 gap-2 bg-slate-900/90 p-1 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'user' })}
                    className={`py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                      formData.role === 'user' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <GraduationCap size={15} /> Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: 'merchant' })}
                    className={`py-2 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                      formData.role === 'merchant' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Store size={15} /> Vendor
                  </button>
                </div>

                <form onSubmit={handleSendOTP} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative flex items-center bg-slate-900/80 border border-white/10 rounded-xl focus-within:border-emerald-400">
                    <User className="absolute left-3 text-slate-400" size={15} />
                    <input
                      required
                      value={formData.name}
                      placeholder={formData.role === 'user' ? "Full Name" : "Shop Name"}
                      className="w-full bg-transparent py-2.5 pr-3 pl-9 text-xs font-medium text-white placeholder:text-slate-500 outline-none"
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div className="relative flex items-center bg-slate-900/80 border border-white/10 rounded-xl focus-within:border-emerald-400">
                    <Hash className="absolute left-3 text-slate-400" size={15} />
                    <input
                      required
                      value={formData.collegeId}
                      placeholder={formData.role === 'user' ? "Reg ID" : "Vendor ID"}
                      className="w-full bg-transparent py-2.5 pr-3 pl-9 text-xs font-mono font-medium text-white placeholder:text-slate-500 outline-none"
                      onChange={(e) => setFormData({ ...formData, collegeId: e.target.value })}
                    />
                  </div>

                  <div className="relative flex items-center bg-slate-900/80 border border-white/10 rounded-xl focus-within:border-emerald-400">
                    <Phone className="absolute left-3 text-slate-400" size={15} />
                    <input
                      required
                      type="tel"
                      value={formData.phoneNumber}
                      placeholder="Mobile Number"
                      className="w-full bg-transparent py-2.5 pr-3 pl-9 text-xs font-medium text-white placeholder:text-slate-500 outline-none"
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    />
                  </div>

                  <div className="relative flex items-center bg-slate-900/80 border border-white/10 rounded-xl focus-within:border-emerald-400">
                    <Mail className="absolute left-3 text-slate-400" size={15} />
                    <input
                      required
                      type="email"
                      value={formData.email}
                      placeholder="Email Address"
                      className="w-full bg-transparent py-2.5 pr-3 pl-9 text-xs font-medium text-white placeholder:text-slate-500 outline-none"
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingOtp}
                    className="sm:col-span-2 w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-60 py-3 rounded-xl text-white font-bold text-xs uppercase tracking-widest mt-1 flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30 transition-all"
                  >
                    {isSendingOtp ? <><Loader2 size={15} className="animate-spin" /> Sending OTP...</> : <>Request OTP <ChevronRight size={15} /></>}
                  </button>
                </form>
              </motion.div>
            )}

            {regStep === 2 && (
              <motion.div key="step2" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="space-y-4 text-center py-2">
                <p className="text-xs text-slate-300 font-bold uppercase tracking-widest">Enter 6-Digit Email OTP</p>
                <input
                  required
                  maxLength="6"
                  value={formData.otp}
                  placeholder="000000"
                  className="text-center text-3xl font-mono font-black tracking-[0.45em] text-emerald-400 bg-slate-900/80 border border-emerald-500/35 rounded-xl py-3 w-full focus:border-emerald-400 outline-none"
                  onChange={(e) => setFormData({ ...formData, otp: e.target.value })}
                />
                <button
                  type="button"
                  onClick={handleBiometricAuth}
                  className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 py-3.5 rounded-xl text-white font-bold text-xs uppercase tracking-widest shadow-lg flex items-center justify-center gap-2"
                >
                  <ScanFace size={16} /> Verify &amp; Scan Face
                </button>
                <button
                  type="button"
                  onClick={() => setRegStep(1)}
                  className="text-xs text-slate-400 hover:text-white font-bold uppercase tracking-wider"
                >
                  ← Change Details
                </button>
              </motion.div>
            )}

            {regStep === 3 && (
              <motion.form key="step3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleCompleteRegister} className="space-y-4 py-2">
                <div className="bg-emerald-500/10 p-3.5 rounded-xl border border-emerald-500/25 flex items-center justify-center gap-2.5">
                  <CheckCircle2 className="text-emerald-400" size={18} />
                  <p className="text-xs font-bold text-white uppercase tracking-wider">Biometric Identity Captured</p>
                </div>
                <div className="relative flex items-center bg-slate-900/80 border border-white/10 rounded-xl focus-within:border-emerald-400">
                  <Lock className="absolute left-3.5 text-slate-400" size={16} />
                  <input
                    required
                    type={showRegPass ? "text" : "password"}
                    value={formData.password}
                    placeholder="Create a strong password"
                    className="w-full bg-transparent py-3 pr-11 pl-10 text-sm text-white placeholder:text-slate-500 outline-none"
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPass(!showRegPass)}
                    aria-label={showRegPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3.5 text-slate-400 hover:text-white"
                  >
                    {showRegPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 disabled:opacity-60 py-3.5 rounded-xl text-white font-bold text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-2"
                >
                  {isRegistering ? <><Loader2 size={15} className="animate-spin" /> Creating Wallet...</> : 'Complete Registration'}
                </button>
              </motion.form>
            )}
          </AnimatePresence>

          <p className="mt-5 text-center text-xs text-slate-400 md:hidden">
            Already enrolled?{' '}
            <button type="button" onClick={() => switchMode(true)} className="text-sky-400 font-bold hover:underline">
              Sign In
            </button>
          </p>
        </div>

        {/* DESKTOP SLIDING SHOWCASE PANEL */}
        <motion.div
          animate={{ x: isLogin ? '100%' : '0%' }}
          transition={{ type: 'spring', stiffness: 130, damping: 22 }}
          className="hidden md:flex absolute top-0 left-0 w-1/2 h-full z-40 bg-gradient-to-br from-[#0f172a] via-[#0b1329] to-[#060b19] border-x border-sky-500/25 flex-col items-center justify-center p-10 text-center shadow-2xl"
        >
          <div className="relative w-24 h-24 mb-5 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-dashed border-sky-400/40 animate-[spin_20s_linear_infinite]" />
            <div className="w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-400/25 p-3 flex items-center justify-center shadow-lg">
              <img src={LPU_LOGO} alt="LPU Coin" className="w-12 h-12 object-contain" />
            </div>
          </div>

          <h1 className="text-3xl font-black text-white tracking-tight uppercase">
            LPU <span className="text-sky-400">COIN</span>
          </h1>
          <p className="text-xs text-slate-300 mt-1.5 max-w-xs">
            Next-Gen Campus Digital Wallet with Biometric Verification &amp; Instant QR Checkout
          </p>

          <div className="mt-6 space-y-2.5 w-full max-w-[270px] text-left">
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-xl">
              <QrCode size={16} className="text-sky-400 shrink-0" />
              <span className="text-xs text-slate-200 font-medium">Zero-Friction Campus QR Pay</span>
            </div>
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-xl">
              <ScanFace size={16} className="text-emerald-400 shrink-0" />
              <span className="text-xs text-slate-200 font-medium">On-Device Face-ID Security</span>
            </div>
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-xl">
              <Zap size={16} className="text-amber-400 shrink-0" />
              <span className="text-xs text-slate-200 font-medium">Real-Time Wallet Analytics</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => switchMode(!isLogin)}
            className="mt-8 px-7 py-3 rounded-full bg-white/10 hover:bg-sky-500 border border-white/20 hover:border-sky-400 font-bold text-xs uppercase tracking-widest text-white transition-all active:scale-95 inline-flex items-center gap-2 shadow-lg"
          >
            {isLogin ? (
              <>Enroll New Node <ChevronRight size={15} /></>
            ) : (
              <><ChevronLeft size={15} /> Back to Sign In</>
            )}
          </button>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotModal && (
          <div
            className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-black/85 backdrop-blur-md text-center"
            onClick={() => setShowForgotModal(false)}
          >
            <motion.form
              onSubmit={handleForgotRequest}
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="bg-[#0d1424] border border-sky-500/30 p-7 rounded-3xl w-full max-w-[340px] shadow-2xl relative"
            >
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                aria-label="Close recovery modal"
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X size={18} />
              </button>
              <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center mx-auto mb-3">
                <Mail size={22} className="text-sky-400" />
              </div>
              <h3 className="text-base font-black uppercase text-white mb-1 tracking-tight">System Recovery</h3>
              <p className="text-xs text-slate-400 mb-4">We'll send a security key reset link to your email.</p>
              <input
                required
                type="email"
                value={resetEmail}
                placeholder="Enter registered email"
                className="bg-slate-900/90 p-3 text-xs rounded-xl border border-white/15 text-white placeholder:text-slate-500 text-center w-full mb-3 outline-none focus:border-sky-400"
                onChange={(e) => setResetEmail(e.target.value)}
              />
              {resetStatus.msg && (
                <p className={`text-xs font-bold mb-3 ${resetStatus.type === 'error' ? 'text-red-400' : resetStatus.type === 'success' ? 'text-emerald-400' : 'text-sky-400'}`}>
                  {resetStatus.msg}
                </p>
              )}
              <button
                type="submit"
                disabled={resetStatus.type === 'loading'}
                className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 py-3 rounded-xl text-white font-bold text-xs uppercase tracking-widest shadow-lg"
              >
                {resetStatus.type === 'loading' ? 'Sending...' : 'Send Recovery Key'}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Error Banner */}
      {error && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[220] max-w-md w-[92%] bg-red-600/95 border border-red-400/50 text-white text-xs font-bold py-2.5 px-4 rounded-xl text-center tracking-wide shadow-2xl flex items-center justify-between gap-3">
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss error" className="text-white/80 hover:text-white">
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
