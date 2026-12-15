import React, { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import {
  Users,
  Store,
  Activity,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Landmark,
  ShieldCheck
} from 'lucide-react';

const AdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState('payouts'); // 'payouts' | 'users'
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Reject Modal
  const [rejectModalId, setRejectModalId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [dashRes, usersRes, reqRes] = await Promise.all([
        adminAPI.getDashboard(),
        adminAPI.getAllUsers(),
        adminAPI.getSettlementRequests(),
      ]);
      setDashboard(dashRes.data?.dashboard || {});
      setUsers(usersRes.data?.users || []);
      setRequests(reqRes.data?.requests || []);
    } catch (err) {
      setFeedback({ type: 'error', text: 'Could not load admin dashboard data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleApprove = async (id) => {
    try {
      setFeedback({ type: '', text: '' });
      await adminAPI.approveSettlement(id);
      setFeedback({ type: 'success', text: 'Payout approved successfully!' });
      await fetchData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not approve payout.',
      });
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalId) return;
    try {
      await adminAPI.rejectSettlement(rejectModalId, rejectReason || 'Rejected by admin');
      setRejectModalId(null);
      setRejectReason('');
      setFeedback({ type: 'success', text: 'Payout request rejected.' });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'error', text: 'Could not reject payout.' });
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.collegeId?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-indigo-600 flex items-center gap-1.5">
            <ShieldCheck size={14} /> Admin Panel
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">System Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor campus users, wallet reserves, and merchant payout requests.
          </p>
        </div>

        <button onClick={fetchData} className="btn-secondary text-xs py-2.5 px-4 self-start sm:self-auto">
          Refresh Data
        </button>
      </div>

      {feedback.text && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="fintech-card rounded-2xl p-5">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
            <Users size={18} />
          </div>
          <p className="text-xs font-medium text-slate-500">Total Students</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{dashboard?.totalUsers || 0}</p>
        </div>

        <div className="fintech-card rounded-2xl p-5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
            <Store size={18} />
          </div>
          <p className="text-xs font-medium text-slate-500">Merchants</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{dashboard?.totalMerchants || 0}</p>
        </div>

        <div className="fintech-card rounded-2xl p-5">
          <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-3">
            <Activity size={18} />
          </div>
          <p className="text-xs font-medium text-slate-500">Transactions</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{dashboard?.totalTransactions || 0}</p>
        </div>

        <div className="fintech-card rounded-2xl p-5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
            <Clock size={18} />
          </div>
          <p className="text-xs font-medium text-slate-500">Pending Payouts</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{dashboard?.pendingSettlements || 0}</p>
        </div>

        <div className="fintech-card rounded-2xl p-5 bg-gradient-to-br from-slate-900 to-indigo-950 text-white border-0">
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center mb-3">
            <Landmark size={18} />
          </div>
          <p className="text-xs font-medium text-indigo-200">Total Reserve</p>
          <p className="text-2xl font-bold mt-1">
            ₹{Number(dashboard?.systemWallet?.totalCashReserve || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-slate-100 p-1 rounded-2xl w-fit border border-slate-200/70">
        <button
          onClick={() => setActiveTab('payouts')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'payouts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Payout Requests ({requests.length})
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          All Users ({users.length})
        </button>
      </div>

      {loading ? (
        <div className="fintech-card rounded-2xl p-10 text-center text-sm text-slate-500">
          Loading admin records...
        </div>
      ) : activeTab === 'payouts' ? (
        <div className="fintech-card rounded-2xl overflow-hidden">
          {requests.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-12">No payout requests yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-5">Merchant</th>
                    <th className="py-3.5 px-5">Amount</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5">Date</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {requests.map((req) => (
                    <tr key={req._id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">{req.merchantId?.name || 'Merchant'}</p>
                        <p className="text-xs text-slate-500">{req.merchantId?.email}</p>
                      </td>
                      <td className="py-3.5 px-5 font-bold text-slate-900">
                        ₹{Number(req.amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            req.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : req.status === 'REJECTED'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-500">
                        {req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-IN') : '-'}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {req.status === 'PENDING' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => handleApprove(req._id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 size={14} /> Approve
                            </button>
                            <button
                              onClick={() => setRejectModalId(req._id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold"
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="fintech-card rounded-2xl p-5 space-y-4">
          <div className="relative max-w-sm">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, email, or ID..."
              className="input-field pl-10 py-2.5"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          u.role === 'merchant'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role === 'user' ? 'Student' : u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-600">{u.collegeId || 'Not Set'}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      ₹{Number(u.walletBalance || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalId && (
        <div className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">Reject Payout Request</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Reason (optional)
              </label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Incorrect bank details"
                className="input-field"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setRejectModalId(null);
                  setRejectReason('');
                }}
                className="flex-1 btn-secondary py-2.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl py-2.5 text-xs"
              >
                Confirm Reject
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
