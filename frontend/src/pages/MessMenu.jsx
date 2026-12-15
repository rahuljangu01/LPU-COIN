import React, { useEffect, useState } from 'react';
import { messAPI } from '../services/api';
import { Utensils, Search, Clock, Building2 } from 'lucide-react';

const MessMenu = () => {
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchMeals = async () => {
      try {
        setLoading(true);
        const res = await messAPI.getMeals();
        setMeals(res.data?.meals || []);
      } catch (err) {
        setMeals([]);
      } finally {
        setLoading(false);
      }
    };
    fetchMeals();
  }, []);

  const mealTypes = ['All', 'Breakfast', 'Lunch', 'Snacks', 'Dinner'];

  const filteredMeals = meals.filter((m) => {
    const matchesType =
      filterType === 'All' || (m.mealType || '').toLowerCase() === filterType.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (m.hostelName || '').toLowerCase().includes(q) ||
      (m.items || '').toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6 space-y-6">
      <div>
        <p className="text-xs font-semibold text-indigo-600">Dining</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">Hostel Mess Menu</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Check daily breakfast, lunch, snacks, and dinner updates across campus hostels.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {mealTypes.map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                filterType === type
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hostel or dish..."
            className="input-field pl-10 py-2"
          />
        </div>
      </div>

      {loading ? (
        <div className="fintech-card rounded-2xl p-12 text-center text-sm text-slate-500">
          Loading mess menu...
        </div>
      ) : filteredMeals.length === 0 ? (
        <div className="fintech-card rounded-2xl p-12 text-center">
          <Utensils size={28} className="mx-auto text-slate-400 mb-2" />
          <p className="text-sm font-semibold text-slate-700">No menu updates found</p>
          <p className="text-xs text-slate-400 mt-1">Try another filter or check back later.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMeals.map((meal) => (
            <div key={meal._id} className="fintech-card rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
                    {meal.mealType || 'Meal'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Building2 size={13} /> {meal.hostelName || 'Campus Mess'}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800 leading-relaxed">{meal.items}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-400">
                <Clock size={12} />
                <span>
                  {meal.date
                    ? new Date(meal.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Today'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MessMenu;
