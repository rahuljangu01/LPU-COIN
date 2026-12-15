import React, { useEffect, useState } from 'react';
import { merchantAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';
import {
  Store,
  Wallet,
  ArrowDownLeft,
  QrCode,
  Download,
  Utensils,
  Landmark,
  CheckCircle2,
  AlertCircle,
  Clock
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

const MerchantDashboard = () => {
  const navigate = useNavigate();

  const [merchant, setMerchant] = useState({ name: 'Merchant', walletBalance: 0, totalReceived: 0 });
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [settlementRequests, setSettlementRequests] = useState([]);
  const [qrCode, setQrCode] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const loadMerchantData = async () => {
    try {
      setLoading(true);
      const [dashRes, qrRes] = await Promise.all([
        merchantAPI.getDashboard(),
        merchantAPI.generateQRCode().catch(() => null),
      ]);
      if (dashRes.data?.merchant) {
        setMerchant(dashRes.data.merchant);
      }
      setRecentTransactions(dashRes.data?.recentTransactions || []);
      setSettlementRequests(dashRes.data?.settlementRequests || []);
      if (qrRes?.data?.qrCode) {
        setQrCode(qrRes.data.qrCode);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load merchant dashboard.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMerchantData();
  }, []);

  const handleRequestPayout = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    const amountNum = Number(payoutAmount);

    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid payout amount.' });
      return;
    }

    if (amountNum > Number(merchant.walletBalance || 0)) {
      setMessage({ type: 'error', text: 'Requested amount exceeds your current balance.' });
      return;
    }

    try {
      setSubmitting(true);
      await merchantAPI.requestSettlement(amountNum);
      setPayoutAmount('');
      setMessage({ type: 'success', text: 'Payout request submitted for admin approval.' });
      await loadMerchantData();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Could not submit payout request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const chartData = recentTransactions
    .slice(0, 7)
    .reverse()
    .map((tx, idx) => ({
      name: tx.createdAt
        ? new Date(tx.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
        : `#${idx + 1}`,
      amount: Number(tx.amount || 0),
    }));

  const displayChartData =
    chartData.length > 0 ? chartData : [{ name: 'Today', amount: 0 }];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-sm overflow-hidden">
            <img
              src="/logo192.png"
              alt="LPU Coin Merchant"
              className="w-9 h-9 object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
          </div>
          <div>
            <p className="text-xs font-semibold text-indigo-600 flex items-center gap-1">
              <Store size={13} /> Verified Campus Merchant
            </p>
            <h1 className="text-2xl font-bold text-slate-900">{merchant.name}</h1>
          </div>
        </div>

        <button
          onClick={() => navigate('/mess-manage')}
          className="btn-secondary flex items-center gap-2 text-xs sm:text-sm py-2.5 px-4 self-start sm:self-auto"
        >
          <Utensils size={16} className="text-indigo-600" />
          <span>Manage Mess Menu</span>
        </button>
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

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Stats + Payout + Chart */}
        <div className="lg:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 text-white p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-200 flex items-center gap-1.5">
                  <Wallet size={15} /> Current Balance
                </span>
                <span className="text-[11px] bg-white/15 px-2.5 py-0.5 rounded-full">Available</span>
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold mt-4">
                ₹{Number(merchant.walletBalance || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-indigo-200 mt-1">Ready for bank payout</p>
            </div>

            <div className="fintech-card rounded-3xl p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <ArrowDownLeft size={15} className="text-emerald-600" /> Recent Payments Total
                </span>
              </div>
              <p className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-4">
                ₹{Number(merchant.totalReceived || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-emerald-600 font-medium mt-1">
                {recentTransactions.length} recent customer payments
              </p>
            </div>
          </div>

          {/* Request Payout */}
          <form onSubmit={handleRequestPayout} className="fintech-card rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Landmark size={18} className="text-indigo-600" />
              <h2 className="text-base font-bold text-slate-900">Request Bank Payout</h2>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="number"
                min="1"
                step="1"
                required
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder="Enter payout amount (₹)"
                className="input-field flex-1"
              />
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary text-sm whitespace-nowrap disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Request Payout'}
              </button>
            </div>
          </form>

          {/* Sales Chart */}
          <div className="fintech-card rounded-2xl p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">Recent Sales Overview</h2>
            <div className="h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={displayChartData}>
                  <defs>
                    <linearGradient id="merchantSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={45} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`₹${val}`, 'Received']}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#merchantSalesGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right: Merchant QR Code */}
        <div className="lg:col-span-4 fintech-card rounded-3xl p-6 flex flex-col items-center justify-between text-center">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full mb-3">
              <QrCode size={14} /> Payment QR Code
            </div>
            <h2 className="text-lg font-bold text-slate-900">Accept Campus Payments</h2>
            <p className="text-xs text-slate-500 mt-1">
              Show this QR code to students so they can scan and pay instantly.
            </p>
          </div>

          <div className="my-6 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            {qrCode ? (
              <img src={qrCode} alt="Merchant Payment QR" className="w-52 h-52 object-contain mx-auto rounded-xl" />
            ) : (
              <div className="w-52 h-52 flex items-center justify-center text-xs text-slate-400">
                {loading ? 'Generating QR...' : 'QR unavailable'}
              </div>
            )}
          </div>

          {qrCode && (
            <a
              href={qrCode}
              download={`lpu-coin-qr-${merchant.name?.toLowerCase().replace(/\s+/g, '-') || 'merchant'}.png`}
              className="w-full btn-secondary flex items-center justify-center gap-2 text-sm"
            >
              <Download size={16} className="text-indigo-600" />
              <span>Download QR Code</span>
            </a>
          )}
        </div>
      </div>

      {/* Bottom Tables: Recent Payments + Payout History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="fintech-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Recent Payments Received</h2>
          {recentTransactions.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No payments received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => (
                <div key={tx._id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{tx.description || 'Customer Payment'}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Clock size={12} />
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleString('en-IN') : ''}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-emerald-600">
                    +₹{Number(tx.amount).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="fintech-card rounded-2xl p-6">
          <h2 className="text-base font-bold text-slate-900 mb-4">Payout History</h2>
          {settlementRequests.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No payout requests yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {settlementRequests.map((req) => (
                <div key={req._id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900">₹{Number(req.amount).toLocaleString('en-IN')}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-IN') : ''}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      req.status === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : req.status === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MerchantDashboard;
