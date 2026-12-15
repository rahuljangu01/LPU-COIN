import React, { useEffect, useState } from 'react';
import { messAPI } from '../services/api';
import { Utensils, PlusCircle, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';

const MessManagement = () => {
  const [meals, setMeals] = useState([]);
  const [hostelName, setHostelName] = useState('');
  const [mealType, setMealType] = useState('Breakfast');
  const [items, setItems] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchMeals = async () => {
    try {
      setLoading(true);
      const res = await messAPI.getMeals();
      setMeals(res.data?.meals || []);
    } catch (err) {
      setMessage({ type: 'error', text: 'Failed to load mess menu updates.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeals();
  }, []);

  const handleAddMeal = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    if (!hostelName.trim() || !items.trim()) {
      setMessage({ type: 'error', text: 'Please enter the hostel name and menu items.' });
      return;
    }

    try {
      setSaving(true);
      await messAPI.addMeal({
        hostelName: hostelName.trim(),
        mealType,
        items: items.trim(),
      });
      setHostelName('');
      setItems('');
      setMessage({ type: 'success', text: 'Menu item published successfully!' });
      await fetchMeals();
    } catch (err) {
      setMessage({ type: 'error', text: 'Could not add meal update.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMeal = async (id) => {
    try {
      await messAPI.deleteMeal(id);
      setMessage({ type: 'success', text: 'Menu item removed.' });
      await fetchMeals();
    } catch (err) {
      setMessage({ type: 'error', text: 'Could not delete menu item.' });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 space-y-6">
      <div>
        <p className="text-xs font-semibold text-indigo-600">Merchant Tools</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">Manage Mess Menu</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Post daily meals so students can check what&apos;s being served in real time.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Meal Form */}
        <form onSubmit={handleAddMeal} className="lg:col-span-5 fintech-card rounded-2xl p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold text-slate-900">Add New Meal Update</h2>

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
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Hostel / Mess Name</label>
            <input
              type="text"
              required
              value={hostelName}
              onChange={(e) => setHostelName(e.target.value)}
              placeholder="e.g. BH-1 Central Mess"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Meal Time</label>
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              className="input-field"
            >
              <option value="Breakfast">Breakfast</option>
              <option value="Lunch">Lunch</option>
              <option value="Snacks">Snacks</option>
              <option value="Dinner">Dinner</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Menu Items</label>
            <textarea
              rows={3}
              required
              value={items}
              onChange={(e) => setItems(e.target.value)}
              placeholder="e.g. Aloo Paratha, Curd, Tea, Pickle"
              className="input-field resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full btn-primary flex items-center justify-center gap-2 text-sm disabled:opacity-60"
          >
            <PlusCircle size={16} />
            <span>{saving ? 'Publishing...' : 'Publish Menu'}</span>
          </button>
        </form>

        {/* Active Menu List */}
        <div className="lg:col-span-7 fintech-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Published Menu Items</h2>
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              {meals.length} Items
            </span>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500 text-center py-10">Loading menu items...</p>
          ) : meals.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Utensils size={24} className="mx-auto text-slate-400 mb-2" />
              <p className="text-sm font-medium text-slate-600">No meals posted yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {meals.map((meal) => (
                <div
                  key={meal._id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
                        {meal.mealType}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">{meal.hostelName}</span>
                    </div>
                    <p className="text-sm text-slate-700 mt-1">{meal.items}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteMeal(meal._id)}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete menu item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessManagement;
