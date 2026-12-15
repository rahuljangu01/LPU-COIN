import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { walletAPI, messAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  QrCode,
  PlusCircle,
  Utensils,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Wallet,
  Clock,
  CreditCard,
  RotateCw,
  TrendingUp
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';

const Dashboard = () => {
  const { user, getMe } = useContext(AuthContext);
  const navigate = useNavigate();

  const [balance, setBalance] = useState(user?.walletBalance || 0);
  const [transactions, setTransactions] = useState([]);
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [balRes, txRes, mealRes] = await Promise.all([
          walletAPI.getBalance().catch(() => null),
          walletAPI.getTransactions().catch(() => null),
          messAPI.getMeals().catch(() => null),
        ]);
        if (balRes?.data?.walletBalance !== undefined) {
          setBalance(Number(balRes.data.walletBalance));
        }
        if (txRes?.data?.transactions) {
          setTransactions(txRes.data.transactions);
        }
        if (mealRes?.data?.meals) {
          setMeals(mealRes.data.meals);
        }
        if (getMe) {
          getMe().catch(() => {});
        }
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [getMe]);

  const chartData = transactions
    .slice(0, 7)
    .reverse()
    .map((tx, idx) => ({
      name: tx.createdAt
        ? new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        : `#${idx + 1}`,
      amount: Number(tx.amount || 0),
    }));

  const displayChartData =
    chartData.length > 0
      ? chartData
      : [
          { name: 'Mon', amount: 0 },
          { name: 'Tue', amount: 0 },
          { name: 'Wed', amount: 0 },
        ];

  const totalSpent = transactions
    .filter((t) => t.type === 'DEBIT')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalAdded = transactions
    .filter((t) => t.type === 'CREDIT')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
      {/* Greeting & Quick CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-indigo-600">Student Dashboard</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
            Hi, {user?.name?.split(' ')[0] || 'Student'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage your wallet balance, pay vendors, and view today&apos;s mess menu.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/wallet')}
            className="btn-secondary flex items-center gap-2 text-xs sm:text-sm py-2.5 px-4"
          >
            <PlusCircle size={16} className="text-indigo-600" />
            <span>Add Money</span>
          </button>
          <button
            onClick={() => navigate('/qr-scanner')}
            className="btn-primary flex items-center gap-2 text-xs sm:text-sm py-2.5 px-4"
          >
            <QrCode size={16} />
            <span>Scan &amp; Pay</span>
          </button>
        </div>
      </div>

      {/* Top Row: Wallet Card + Summary Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Student Card */}
        <div className="lg:col-span-5">
          <div
            onClick={() => setIsCardFlipped(!isCardFlipped)}
            className="cursor-pointer rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 text-white p-6 sm:p-7 shadow-xl shadow-indigo-950/10 min-h-[220px] flex flex-col justify-between relative overflow-hidden transition-transform active:scale-[0.99]"
          >
            <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-indigo-500/20 blur-2xl pointer-events-none" />
            <div className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full bg-emerald-400/10 blur-2xl pointer-events-none" />

            {!isCardFlipped ? (
              <>
                <div className="flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
                      <Wallet size={16} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-indigo-200">LPU Campus Card</p>
                      <p className="text-[11px] text-white/70">Active Wallet</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-200 bg-white/10 px-2.5 py-1 rounded-full">
                    <RotateCw size={12} /> Tap to flip
                  </span>
                </div>

                <div className="my-4 relative z-10">
                  <p className="text-xs font-medium text-indigo-200">Available Balance</p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                      ₹{Number(balance).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-semibold text-emerald-300">
                      ({Number(balance).toLocaleString('en-IN')} LP)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-indigo-100/80 border-t border-white/15 pt-3.5 relative z-10">
                  <span>{user?.name || 'Student'}</span>
                  <span className="font-mono font-semibold text-white">ID: {user?.collegeId || 'Not Set'}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between relative z-10">
                  <span className="text-xs font-semibold text-indigo-200 flex items-center gap-1.5">
                    <CreditCard size={14} /> Student Details
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-200 bg-white/10 px-2.5 py-1 rounded-full">
                    <RotateCw size={12} /> Flip back
                  </span>
                </div>

                <div className="space-y-2.5 my-4 relative z-10 text-xs">
                  <div className="flex justify-between">
                    <span className="text-indigo-200">Full Name</span>
                    <span className="font-semibold text-white">{user?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-indigo-200">Email</span>
                    <span className="font-semibold text-white truncate max-w-[200px]">{user?.email}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-indigo-200">Phone</span>
                    <span className="font-semibold text-white">{user?.phoneNumber || 'Not Set'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-indigo-200">College ID</span>
                    <span className="font-semibold text-white">{user?.collegeId || 'Not Set'}</span>
                  </div>
                </div>

                <div className="text-[11px] text-indigo-200/80 border-t border-white/15 pt-3 relative z-10">
                  Rate: 1 LPU Coin = ₹1.00 across all campus stores
                </div>
              </>
            )}
          </div>
        </div>

        {/* Summary & Quick Stats */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="fintech-card rounded-2xl p-5 flex flex-col justify-between"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <ArrowDownLeft size={20} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Added</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">₹{totalAdded.toLocaleString('en-IN')}</p>
            </div>
            <button
              onClick={() => navigate('/wallet')}
              className="mt-4 text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Top up wallet <ChevronRight size={14} />
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="fintech-card rounded-2xl p-5 flex flex-col justify-between"
          >
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
              <ArrowUpRight size={20} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Spent</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">₹{totalSpent.toLocaleString('en-IN')}</p>
            </div>
            <button
              onClick={() => navigate('/qr-scanner')}
              className="mt-4 text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              Pay with QR <ChevronRight size={14} />
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="fintech-card rounded-2xl p-5 flex flex-col justify-between"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
              <Utensils size={20} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Today&apos;s Meals</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{meals.length} Updates</p>
            </div>
            <button
              onClick={() => navigate('/mess-menu')}
              className="mt-4 text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View mess menu <ChevronRight size={14} />
            </button>
          </motion.div>

          {/* Mini Activity Chart */}
          <div className="sm:col-span-3 fintech-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Recent Wallet Activity</h3>
              </div>
              <span className="text-xs text-slate-500">Last {displayChartData.length} entries</span>
            </div>
            <div className="h-[150px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={displayChartData}>
                  <defs>
                    <linearGradient id="coinActivityGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={40} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`₹${val}`, 'Amount']}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#coinActivityGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Transactions & Mess Menu Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-7 fintech-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Transactions</h2>
            <button
              onClick={() => navigate('/wallet')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              See All
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading transactions...</p>
          ) : transactions.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <p className="text-sm font-medium text-slate-600">No transactions yet</p>
              <p className="text-xs text-slate-400 mt-1">Add money to your wallet or scan a QR code to start.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {transactions.slice(0, 5).map((tx) => {
                const isCredit = tx.type === 'CREDIT';
                return (
                  <div key={tx._id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {isCredit ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {tx.description || (isCredit ? 'Added to Wallet' : 'Merchant Payment')}
                        </p>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                          <Clock size={12} />
                          <span>
                            {tx.createdAt
                              ? new Date(tx.createdAt).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Just now'}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-bold ${isCredit ? 'text-emerald-600' : 'text-slate-900'}`}>
                        {isCredit ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                      </p>
                      <span className="text-[11px] text-slate-400 font-medium">{tx.status || 'SUCCESS'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Mess Menu Feed */}
        <div className="lg:col-span-5 fintech-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Today&apos;s Mess Menu</h2>
            <button
              onClick={() => navigate('/mess-menu')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Full Menu
            </button>
          </div>

          {meals.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Utensils size={24} className="mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-medium text-slate-600">No meal updates posted yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {meals.slice(0, 4).map((meal) => (
                <div key={meal._id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
                      {meal.mealType || 'Meal'}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{meal.hostelName || 'Campus Hostel'}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-800 mt-1.5">{meal.items}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
