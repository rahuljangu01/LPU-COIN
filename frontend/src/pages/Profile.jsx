import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { authAPI } from '../services/api';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  CreditCard,
  Camera,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Code2
} from 'lucide-react';

const Profile = () => {
  const { user, getMe, forgotPassword } = useContext(AuthContext);
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1500000) {
      setMessage({ type: 'error', text: 'Please select an image smaller than 1.5 MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        setUpdating(true);
        setMessage({ type: '', text: '' });
        await authAPI.updateMe({ profileImage: reader.result });
        if (getMe) await getMe();
        setMessage({ type: 'success', text: 'Profile photo updated!' });
      } catch (err) {
        setMessage({ type: 'error', text: 'Could not update profile photo.' });
      } finally {
        setUpdating(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasswordResetEmail = async () => {
    if (!user?.email) return;
    try {
      setUpdating(true);
      setMessage({ type: '', text: '' });
      await forgotPassword(user.email);
      setMessage({ type: 'success', text: `Password reset email sent to ${user.email}.` });
    } catch (err) {
      setMessage({ type: 'error', text: 'Could not send reset email.' });
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-6 space-y-6">
      <div>
        <p className="text-xs font-semibold text-indigo-600">Account</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">My Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">View your account details and manage your security settings.</p>
      </div>

      {message.text && (
        <div
          className={`flex items-start gap-2.5 p-3.5 rounded-xl text-xs font-semibold border ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Profile Header Card */}
      <div className="fintech-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative">
          <div className="w-24 h-24 rounded-3xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-3xl font-bold overflow-hidden border-2 border-indigo-200">
            {user?.profileImage ? (
              <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              (user?.name?.charAt(0) || 'U').toUpperCase()
            )}
          </div>
          <label
            htmlFor="profile-photo-upload"
            className="absolute -bottom-2 -right-2 w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center cursor-pointer shadow-md"
            title="Change profile photo"
          >
            <Camera size={16} />
          </label>
          <input
            id="profile-photo-upload"
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            disabled={updating}
            className="hidden"
          />
        </div>

        <div className="text-center sm:text-left">
          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 capitalize mb-1.5">
            {user?.role === 'user' ? 'Student Account' : `${user?.role || 'User'} Account`}
          </span>
          <h2 className="text-xl font-bold text-slate-900">{user?.name}</h2>
          <p className="text-sm text-slate-500">{user?.email}</p>
        </div>
      </div>

      {/* Personal Details */}
      <div className="fintech-card rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">Personal Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Mail size={14} className="text-indigo-600" /> Email Address
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1 break-all">{user?.email}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Phone size={14} className="text-indigo-600" /> Phone Number
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{user?.phoneNumber || 'Not Set'}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <CreditCard size={14} className="text-indigo-600" /> College / Store ID
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{user?.collegeId || 'Not Set'}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-medium text-slate-500">Wallet Balance</p>
            <p className="text-sm font-bold text-emerald-600 mt-1">
              ₹{Number(user?.walletBalance || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* Security & Developer Info */}
      <div className="fintech-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <KeyRound size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Account Security</h3>
            <p className="text-xs text-slate-500 mt-0.5">Need a reminder or want to reset your password?</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handlePasswordResetEmail}
          disabled={updating}
          className="btn-secondary text-xs py-2.5 px-4 whitespace-nowrap"
        >
          Send Password Reset Email
        </button>
      </div>

      <div className="text-center pt-2">
        <Link
          to="/developer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
        >
          <Code2 size={14} /> About LPU Coin &amp; Developer
        </Link>
      </div>
    </div>
  );
};

export default Profile;
