import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Wallet,
  QrCode,
  Utensils,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  Store,
  Code2,
  Coins
} from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const isActive = (path) => location.pathname === path;

  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    logout();
    navigate('/login');
  };

  const navLinks = user?.role === 'admin'
    ? [
        { to: '/admin', label: 'Dashboard', icon: ShieldCheck },
        { to: '/profile', label: 'Profile', icon: UserIcon },
        { to: '/developer', label: 'About', icon: Code2 },
      ]
    : user?.role === 'merchant'
    ? [
        { to: '/merchant', label: 'Dashboard', icon: Store },
        { to: '/mess-manage', label: 'Mess Menu', icon: Utensils },
        { to: '/profile', label: 'Profile', icon: UserIcon },
        { to: '/developer', label: 'About', icon: Code2 },
      ]
    : [
        { to: '/', label: 'Home', icon: Home },
        { to: '/wallet', label: 'Wallet', icon: Wallet },
        { to: '/qr-scanner', label: 'Scan & Pay', icon: QrCode },
        { to: '/mess-menu', label: 'Mess Menu', icon: Utensils },
        { to: '/profile', label: 'Profile', icon: UserIcon },
      ];

  return (
    <>
      {/* Desktop & Mobile Top Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200/80 h-[68px]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-full flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link to={user ? (user.role === 'admin' ? '/admin' : user.role === 'merchant' ? '/merchant' : '/') : '/login'} className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm shadow-indigo-600/20 overflow-hidden">
              <img
                src="/logo192.png"
                alt="LPU Coin"
                className="w-8 h-8 object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold text-slate-900 tracking-tight">LPU Coin</span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100">
                  1 LP = ₹1
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 leading-none">Campus Digital Wallet</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          {user ? (
            <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/70">
              {navLinks.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? 'bg-white text-indigo-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : (
            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-full">
              <Coins size={14} className="text-indigo-600" />
              <span>Official LPU Campus Payment System</span>
            </div>
          )}

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="hidden sm:flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold overflow-hidden">
                    {user.profileImage ? (
                      <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
                    ) : (
                      (user.name?.charAt(0) || 'U').toUpperCase()
                    )}
                  </div>
                  <div className="text-left pr-1">
                    <p className="text-xs font-semibold text-slate-800 leading-tight max-w-[110px] truncate">{user.name}</p>
                    <p className="text-[10px] font-medium text-slate-500 capitalize leading-tight">
                      {user.role === 'user' ? 'Student' : user.role}
                    </p>
                  </div>
                </Link>

                <button
                  onClick={() => setShowLogoutConfirm(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-colors"
                  title="Log Out"
                >
                  <LogOut size={15} />
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive('/login')
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isActive('/register')
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                  }`}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      {user && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 flex items-center justify-around">
          {user.role === 'user' ? (
            <>
              <Link to="/" className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${isActive('/') ? 'text-indigo-600' : 'text-slate-500'}`}>
                <Home size={19} />
                <span className="text-[10px] font-semibold">Home</span>
              </Link>
              <Link to="/wallet" className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${isActive('/wallet') ? 'text-indigo-600' : 'text-slate-500'}`}>
                <Wallet size={19} />
                <span className="text-[10px] font-semibold">Wallet</span>
              </Link>
              <Link
                to="/qr-scanner"
                className="flex flex-col items-center justify-center -mt-6 w-14 h-14 rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 border-4 border-[#F4F6FB]"
                aria-label="Scan and Pay"
              >
                <QrCode size={22} />
              </Link>
              <Link to="/mess-menu" className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${isActive('/mess-menu') ? 'text-indigo-600' : 'text-slate-500'}`}>
                <Utensils size={19} />
                <span className="text-[10px] font-semibold">Mess</span>
              </Link>
              <Link to="/profile" className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${isActive('/profile') ? 'text-indigo-600' : 'text-slate-500'}`}>
                <UserIcon size={19} />
                <span className="text-[10px] font-semibold">Profile</span>
              </Link>
            </>
          ) : (
            navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl ${
                    isActive(item.to) ? 'text-indigo-600' : 'text-slate-500'
                  }`}
                >
                  <Icon size={19} />
                  <span className="text-[10px] font-semibold">{item.label}</span>
                </Link>
              );
            })
          )}
        </nav>
      )}

      {/* Clean Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 shadow-xl"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                <LogOut size={22} />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Log out of LPU Coin?</h3>
              <p className="text-sm text-slate-500 mt-1">
                You will need to sign in again to access your wallet and payments.
              </p>
              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="flex-1 btn-secondary py-2.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmLogout}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl py-2.5 text-sm transition-colors"
                >
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
