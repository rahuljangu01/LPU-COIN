import React, { useState, useContext, useRef, useEffect } from 'react';
import { AuthContext } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { useNavigate, useLocation } from 'react-router-dom';
import * as faceapi from '@vladmandic/face-api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Lock,
  User,
  Phone,
  CreditCard,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Camera,
  QrCode,
  ShieldCheck,
  Utensils,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Store,
  GraduationCap,
  X
} from 'lucide-react';

const AuthContainer = ({ initialMode }) => {
  const { login, register, forgotPassword, user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const resolvedInitialMode =
    initialMode || (location.pathname === '/register' ? 'register' : 'login');

  const [mode, setMode] = useState(resolvedInitialMode); // 'login' | 'register' | 'forgot'
  const [regStep, setRegStep] = useState(1); // 1: Details, 2: OTP, 3: Face Setup
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Login Form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Register Form
  const [role, setRole] = useState('user');
  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [otp, setOtp] = useState('');
  const [faceDescriptor, setFaceDescriptor] = useState([]);

  // Forgot Password
  const [forgotEmail, setForgotEmail] = useState('');

  // Face Scanner State
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [faceScanPurpose, setFaceScanPurpose] = useState('register'); // 'register' | 'login'
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [faceVerifiedForLogin, setFaceVerifiedForLogin] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanLoopRunningRef = useRef(false);
  const scanCancelledRef = useRef(false);

  // Sync mode when route changes (/login vs /register)
  useEffect(() => {
    if (location.pathname === '/register') {
      setMode('register');
    } else if (location.pathname === '/login') {
      setMode('login');
    }
    setError('');
    setSuccess('');
  }, [location.pathname]);

  // Redirect if already signed in
  useEffect(() => {
    if (user) {
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'merchant') navigate('/merchant');
      else navigate('/');
    }
  }, [user, navigate]);

  const stopCamera = () => {
    scanCancelledRef.current = true;
    scanLoopRunningRef.current = false;
    setIsScanning(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const loadFaceModels = async () => {
    if (modelsLoaded) return true;
    try {
      setStatusMessage('Loading camera models...');
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
      ]);
      setModelsLoaded(true);
      setStatusMessage('');
      return true;
    } catch (err) {
      setError('Could not load face verification models.');
      setStatusMessage('');
      return false;
    }
  };

  const startCameraAndScan = async (purpose, storedDescriptor = null) => {
    if (scanLoopRunningRef.current) return;
    setError('');
    setShowFaceModal(true);
    setFaceScanPurpose(purpose);
    scanCancelledRef.current = false;

    const loaded = await loadFaceModels();
    if (!loaded || scanCancelledRef.current) return;

    try {
      setStatusMessage('Starting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (scanCancelledRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setIsScanning(true);
      setStatusMessage('Look clearly at the camera...');
      scanLoopRunningRef.current = true;

      const scanFrame = async () => {
        if (scanCancelledRef.current || !videoRef.current || !scanLoopRunningRef.current) {
          return;
        }
        try {
          if (videoRef.current.readyState === 4) {
            const detection = await faceapi
              .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
              .withFaceLandmarks()
              .withFaceDescriptor();

            if (detection && !scanCancelledRef.current) {
              const descriptorArray = Array.from(detection.descriptor);

              if (purpose === 'register') {
                setFaceDescriptor(descriptorArray);
                stopCamera();
                setShowFaceModal(false);
                setSuccess('Face captured successfully! Click Create Account to finish.');
                return;
              }

              if (purpose === 'login' && storedDescriptor?.length > 0) {
                const distance = faceapi.euclideanDistance(
                  descriptorArray,
                  new Float32Array(storedDescriptor)
                );
                if (distance < 0.55) {
                  stopCamera();
                  setShowFaceModal(false);
                  setFaceVerifiedForLogin(true);
                  setSuccess('Face verified! Enter your password (or click Sign In) to continue.');
                  return;
                } else {
                  setStatusMessage('Face did not match yet. Adjusting...');
                }
              }
            }
          }
        } catch (err) {
          // Keep scanning silently on transient detection errors
        }

        if (!scanCancelledRef.current && scanLoopRunningRef.current) {
          setTimeout(scanFrame, 350);
        }
      };

      setTimeout(scanFrame, 700);
    } catch (err) {
      setError('Camera permission denied or camera not found.');
      stopCamera();
    }
  };

  const handleCloseFaceModal = () => {
    stopCamera();
    setShowFaceModal(false);
    setStatusMessage('');
  };

  // Handle Login
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!normalizedEmail || !loginPassword) {
      setError('Please enter both your email address and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await login(normalizedEmail, loginPassword);
      if (res?.user?.role === 'admin') navigate('/admin');
      else if (res?.user?.role === 'merchant') navigate('/merchant');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Incorrect email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Face Verify on Login
  const handleStartFaceLoginCheck = async () => {
    setError('');
    setSuccess('');
    const normalizedEmail = loginEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Please enter your email address first.');
      return;
    }
    try {
      setLoading(true);
      const res = await authAPI.getFaceData(normalizedEmail);
      const descriptor = res.data?.faceDescriptor;
      if (!descriptor || descriptor.length === 0) {
        setError('Face ID is not set up for this account. Please sign in with password.');
        return;
      }
      setLoading(false);
      await startCameraAndScan('login', descriptor);
    } catch (err) {
      setError(err.response?.data?.message || 'No account found with that email.');
    } finally {
      setLoading(false);
    }
  };

  // Register Step 1 -> Send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const normalizedEmail = regEmail.trim().toLowerCase();
    if (!name.trim() || !normalizedEmail || !phoneNumber.trim() || !collegeId.trim() || !regPassword) {
      setError('Please fill in all required fields.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    try {
      setLoading(true);
      await authAPI.checkEmail(normalizedEmail);
      await authAPI.sendOTP(normalizedEmail);
      setSuccess(`A 6-digit verification code has been sent to ${normalizedEmail}.`);
      setRegStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send verification code.');
    } finally {
      setLoading(false);
    }
  };

  // Register Step 2 -> Proceed to Face Setup
  const handleVerifyOtpStep = (e) => {
    e.preventDefault();
    setError('');
    if (!otp.trim() || otp.trim().length < 4) {
      setError('Please enter the verification code sent to your email.');
      return;
    }
    setSuccess('');
    setRegStep(3);
  };

  const handleResendOtp = async () => {
    setError('');
    const normalizedEmail = regEmail.trim().toLowerCase();
    try {
      setLoading(true);
      await authAPI.sendOTP(normalizedEmail);
      setSuccess(`A new verification code was sent to ${normalizedEmail}.`);
    } catch (err) {
      setError('Could not resend verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Register Step 3 -> Create Account
  const handleCompleteSignup = async (skipFace = false) => {
    setError('');
    setSuccess('');
    const normalizedEmail = regEmail.trim().toLowerCase();
    const descriptorToSend = skipFace ? [] : faceDescriptor;

    try {
      setLoading(true);
      const res = await register(
        name.trim(),
        normalizedEmail,
        regPassword,
        role,
        collegeId.trim(),
        phoneNumber.trim(),
        descriptorToSend,
        otp.trim()
      );
      if (res?.user?.role === 'merchant') navigate('/merchant');
      else navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      setError(msg === 'INVALID OTP' ? 'Invalid or expired OTP code. Please check and try again.' : msg);
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Please enter your registered email address.');
      return;
    }
    try {
      setLoading(true);
      await forgotPassword(normalizedEmail);
      setSuccess('If an account exists for that email, a password reset message has been sent.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not process password reset request.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode) => {
    stopCamera();
    setShowFaceModal(false);
    setError('');
    setSuccess('');
    setStatusMessage('');
    setMode(newMode);
    if (newMode === 'register') navigate('/register');
    else if (newMode === 'login') navigate('/login');
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Highlight Panel (Desktop) */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-8 shadow-xl shadow-indigo-900/10 relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-emerald-400/10 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-xs font-semibold mb-6">
              <Sparkles size={14} className="text-amber-300" />
              <span>Official LPU Digital Wallet</span>
            </div>

            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Simple, Cashless Payments Across Campus
            </h1>
            <p className="text-indigo-100 text-sm mt-3 leading-relaxed">
              Pay at campus canteens, check daily hostel mess menus, and manage your wallet balance in seconds.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <QrCode size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Instant QR Checkout</h3>
                  <p className="text-xs text-indigo-100/80 mt-0.5">Scan any vendor QR code to pay immediately with zero fees.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Utensils size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Live Hostel Mess Menu</h3>
                  <p className="text-xs text-indigo-100/80 mt-0.5">See breakfast, lunch, snacks, and dinner updates daily.</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 bg-white/10 rounded-2xl p-3.5 border border-white/10">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">Verified & Secure</h3>
                  <p className="text-xs text-indigo-100/80 mt-0.5">Protected with email OTP and optional Face ID verification.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-indigo-100">
            <span>Conversion Rate</span>
            <span className="font-bold text-white bg-white/15 px-3 py-1 rounded-lg">1 LPU Coin = ₹1.00</span>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 flex flex-col justify-center">
          {/* Top Mode Tabs */}
          {mode !== 'forgot' && (
            <div className="flex p-1 bg-slate-100 rounded-2xl mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setRegStep(1);
                  switchMode('register');
                }}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-all ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Alerts */}
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium"
              >
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <span>{success}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="mb-2">
                <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
                <p className="text-sm text-slate-500 mt-1">Sign in to access your LPU Coin wallet.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@lpu.in"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass(!showLoginPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showLoginPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {faceVerifiedForLogin && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                  <CheckCircle2 size={15} /> Face ID matched for this account
                </div>
              )}

              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary flex items-center justify-center gap-2 text-sm disabled:opacity-60"
                >
                  <span>{loading ? 'Signing in...' : 'Sign In'}</span>
                  {!loading && <ArrowRight size={16} />}
                </button>

                <button
                  type="button"
                  onClick={handleStartFaceLoginCheck}
                  disabled={loading}
                  className="w-full btn-secondary flex items-center justify-center gap-2 text-sm"
                >
                  <Camera size={16} className="text-indigo-600" />
                  <span>Check Face ID</span>
                </button>
              </div>
            </form>
          )}

          {/* REGISTER FORM */}
          {mode === 'register' && (
            <div>
              <div className="mb-5">
                <h2 className="text-2xl font-bold text-slate-900">Create your account</h2>
                <p className="text-sm text-slate-500 mt-1">
                  {regStep === 1 && 'Step 1 of 3: Enter your basic details'}
                  {regStep === 2 && 'Step 2 of 3: Verify your email with OTP'}
                  {regStep === 3 && 'Step 3 of 3: Optional Face ID setup'}
                </p>

                {/* Step Progress Bar */}
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className={`h-1.5 rounded-full transition-colors ${regStep >= 1 ? 'bg-indigo-600' : 'bg-slate-200'}`} />
                  <div className={`h-1.5 rounded-full transition-colors ${regStep >= 2 ? 'bg-indigo-600' : 'bg-slate-200'}`} />
                  <div className={`h-1.5 rounded-full transition-colors ${regStep >= 3 ? 'bg-indigo-600' : 'bg-slate-200'}`} />
                </div>
              </div>

              {regStep === 1 && (
                <form onSubmit={handleSendOtp} className="space-y-3.5">
                  {/* Account Role Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Account Type</label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRole('user')}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                          role === 'user'
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <GraduationCap size={16} /> Student
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('merchant')}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all ${
                          role === 'merchant'
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Store size={16} /> Merchant / Mess
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                      <div className="relative">
                        <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Rahul Sharma"
                          className="input-field pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {role === 'merchant' ? 'Shop / Vendor ID' : 'Registration ID'}
                      </label>
                      <div className="relative">
                        <CreditCard size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          value={collegeId}
                          onChange={(e) => setCollegeId(e.target.value)}
                          placeholder={role === 'merchant' ? 'SHOP-101' : '12304567'}
                          className="input-field pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                      <div className="relative">
                        <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="input-field pl-10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Number</label>
                      <div className="relative">
                        <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="9876543210"
                          className="input-field pl-10"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Create Password</label>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showRegPass ? 'text' : 'password'}
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="input-field pl-10 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPass(!showRegPass)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showRegPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full btn-primary flex items-center justify-center gap-2 text-sm mt-2 disabled:opacity-60"
                  >
                    <span>{loading ? 'Sending verification code...' : 'Continue & Send OTP'}</span>
                    {!loading && <ArrowRight size={16} />}
                  </button>
                </form>
              )}

              {regStep === 2 && (
                <form onSubmit={handleVerifyOtpStep} className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                    Enter the 6-digit code sent to <strong className="text-slate-900">{regEmail.trim().toLowerCase()}</strong>.
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Verification Code (OTP)</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      className="input-field text-center text-xl font-bold tracking-[0.4em]"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setRegStep(1)}
                      className="font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                    >
                      <ArrowLeft size={14} /> Edit Details
                    </button>
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={loading}
                      className="font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Resend Code
                    </button>
                  </div>

                  <button type="submit" className="w-full btn-primary text-sm">
                    Continue
                  </button>
                </form>
              )}

              {regStep === 3 && (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
                      <Camera size={22} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {faceDescriptor.length > 0 ? 'Face Captured!' : 'Set Up Face ID (Optional)'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {faceDescriptor.length > 0
                          ? 'Your face profile is ready. Click below to finish creating your account.'
                          : 'You can capture your face for quick identity checks, or skip and finish right away.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => startCameraAndScan('register')}
                      className="btn-secondary text-xs py-2.5 px-4 inline-flex items-center gap-2"
                    >
                      <Camera size={15} className="text-indigo-600" />
                      <span>{faceDescriptor.length > 0 ? 'Retake Face Photo' : 'Capture Face Photo'}</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {faceDescriptor.length > 0 ? (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleCompleteSignup(false)}
                        className="w-full btn-primary text-sm disabled:opacity-60"
                      >
                        {loading ? 'Creating account...' : 'Create Account'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => handleCompleteSignup(true)}
                        className="w-full btn-primary text-sm disabled:opacity-60"
                      >
                        {loading ? 'Creating account...' : 'Skip Face Setup & Create Account'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setRegStep(2)}
                      className="w-full text-xs font-semibold text-slate-500 hover:text-slate-800 py-2"
                    >
                      Back to OTP Step
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-2"
              >
                <ArrowLeft size={14} /> Back to Sign In
              </button>

              <div>
                <h2 className="text-2xl font-bold text-slate-900">Reset Password</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter your email address and we will send you your account password details.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="name@lpu.in"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary text-sm disabled:opacity-60"
              >
                {loading ? 'Sending...' : 'Send Reset Email'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Face Camera Modal */}
      <AnimatePresence>
        {showFaceModal && (
          <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {faceScanPurpose === 'register' ? 'Face Capture' : 'Face Verification'}
                  </h3>
                  <p className="text-xs text-slate-500">Center your face inside the frame</p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseFaceModal}
                  className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-video border border-slate-200">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                {isScanning && (
                  <div className="absolute inset-0 border-2 border-indigo-400/70 rounded-2xl pointer-events-none" />
                )}
              </div>

              {statusMessage && (
                <p className="text-xs font-semibold text-center text-indigo-600 bg-indigo-50 py-2 px-3 rounded-xl">
                  {statusMessage}
                </p>
              )}

              <button
                type="button"
                onClick={handleCloseFaceModal}
                className="w-full btn-secondary text-sm py-2.5"
              >
                Cancel
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AuthContainer;
