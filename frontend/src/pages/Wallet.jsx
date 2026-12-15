import React, { useState, useEffect, useContext } from 'react';
import { walletAPI } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import {
  Wallet as WalletIcon,
  PlusCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  QrCode
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Wallet = () => {
  const { getMe } = useContext(AuthContext);
  const navigate = useNavigate();

  const [balance, setBalance] = useState(0);
  const [totalCashAdded, setTotalCashAdded] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const loadWalletData = async () => {
    try {
      setFetching(true);
      const [balRes, txRes] = await Promise.all([
        walletAPI.getBalance(),
        walletAPI.getTransactions(),
      ]);
      if (balRes?.data?.walletBalance !== undefined) {
        setBalance(Number(balRes.data.walletBalance));
        setTotalCashAdded(Number(balRes.data.totalCashAdded || 0));
      }
      if (txRes?.data?.transactions) {
        setTransactions(txRes.data.transactions);
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load wallet details.' });
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    loadWalletData();
  }, []);

  const handleAddMoney = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid positive amount.' });
      return;
    }

    try {
      setLoading(true);
      const res = await walletAPI.addMoney(num);
      setBalance(Number(res.data.walletBalance));
      setAmount('');
      setMessage({ type: 'success', text: `₹${num.toLocaleString('en-IN')} added to your wallet!` });
      await loadWalletData();
      if (getMe) getMe().catch(() => {});
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Could not add money. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [100, 500, 1000, 2000];

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-indigo-600">Wallet</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">My Wallet</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Add money to your balance and track all your campus payments.
          </p>
        </div>

        <button
          onClick={() => navigate('/qr-scanner')}
          className="btn-primary flex items-center gap-2 text-sm py-2.5 px-5 self-start sm:self-auto"
        >
          <QrCode size={16} />
          <span>Scan &amp; Pay</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Balance + Add Money Form */}
        <div className="lg:col-span-5 space-y-6">
          {/* Balance Card */}
          <div className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <WalletIcon size={18} />
                </div>
                <span className="text-xs font-semibold text-indigo-100">Available Balance</span>
              </div>
              <span className="text-[11px] font-semibold bg-white/15 px-2.5 py-1 rounded-full">
                1 LP = ₹1
              </span>
            </div>

            <div className="mt-5">
              <p className="text-4xl font-extrabold tracking-tight">
                ₹{Number(balance).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-indigo-100/80 mt-1">
                Lifetime Added: ₹{Number(totalCashAdded).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Add Money Form */}
          <form onSubmit={handleAddMoney} className="fintech-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Add Money to Wallet</h2>

            {message.text && (
              <div
                className={`flex items-start gap-2 p-3 rounded-xl text-xs font-medium border ${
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Quick Select
              </label>
              <div className="grid grid-cols-4 gap-2">
                {quickAmounts.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                      Number(amount) === preset
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    +₹{preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Amount (in ₹)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount (e.g. 500)"
                className="input-field text-lg font-bold"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary flex items-center justify-center gap-2 text-sm disabled:opacity-60"
            >
              <PlusCircle size={16} />
              <span>{loading ? 'Adding money...' : 'Add Money'}</span>
            </button>
          </form>
        </div>

        {/* Right: Transaction History */}
        <div className="lg:col-span-7 fintech-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Transaction History</h2>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              {transactions.length} Total
            </span>
          </div>

          {fetching ? (
            <p className="text-sm text-slate-500 py-12 text-center">Loading history...</p>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <p className="text-sm font-medium text-slate-600">No transactions found</p>
              <p className="text-xs text-slate-400 mt-1">
                Your deposits and payments will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto pr-1">
              {transactions.map((tx) => {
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
                          {tx.description || (isCredit ? 'Wallet Top-up' : 'Merchant Payment')}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} />
                            {tx.createdAt
                              ? new Date(tx.createdAt).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Just now'}
                          </span>
                          {tx.transactionId && (
                            <span className="font-mono text-[11px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                              {tx.transactionId}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className={`text-sm font-bold ${isCredit ? 'text-emerald-600' : 'text-slate-900'}`}>
                        {isCredit ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                      </p>
                      <span className="text-[11px] font-medium text-emerald-600">
                        {tx.status || 'SUCCESS'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Wallet;
