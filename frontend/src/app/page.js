'use client';
import { useEffect, useState } from 'react';
import { getDashboardSummary, getProjectUtilization, getFloorUtilization } from '@/lib/api';
import Link from 'next/link';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [projectUtil, setProjectUtil] = useState([]);
  const [floorUtil, setFloorUtil] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    Promise.all([getDashboardSummary(), getProjectUtilization(), getFloorUtilization()])
      .then(([s, p, f]) => { setSummary(s); setProjectUtil(p); setFloorUtil(f); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-12 text-gray-500">Loading dashboard...</div>;
  if (error) return (
    <div className="text-center py-12">
      <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-6 max-w-lg mx-auto">
        <h2 className="font-semibold mb-2">Could not connect to backend</h2>
        <p className="text-sm">{error}</p>
        <p className="text-sm mt-2">Make sure the backend server is running at <code className="bg-red-100 px-1 rounded">{process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}</code></p>
        <button onClick={() => window.location.reload()} className="mt-4 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm">Retry</button>
      </div>
    </div>
  );

  const cards = [
    { label: 'Total Employees', value: summary?.total_employees, color: 'bg-blue-500' },
    { label: 'Total Seats', value: summary?.total_seats, color: 'bg-gray-500' },
    { label: 'Occupied Seats', value: summary?.occupied_seats, color: 'bg-green-500' },
    { label: 'Available Seats', value: summary?.available_seats, color: 'bg-emerald-400' },
    { label: 'Reserved Seats', value: summary?.reserved_seats, color: 'bg-yellow-500' },
    { label: 'Pending Allocation', value: summary?.pending_allocation, color: 'bg-red-500' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
            <div className={`w-3 h-3 rounded-full ${card.color} mb-2`} />
            <div className="text-2xl font-bold text-gray-800">{card.value}</div>
            <div className="text-sm text-gray-500">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Project-Wise Seat Allocation</h2>
          <div className="space-y-3">
            {projectUtil.map((p) => (
              <div key={p.project_id} className="flex items-center justify-between">
                <span className="text-sm text-gray-700">{p.project_name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-indigo-500 h-2.5 rounded-full"
                      style={{ width: `${Math.min((p.total_allocated / 500) * 100, 100)}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-600 w-12 text-right">{p.total_allocated}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Floor-Wise Occupancy</h2>
          <div className="space-y-3">
            {floorUtil.map((f) => (
              <div key={f.floor} className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Floor {f.floor}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-gray-200 rounded-full h-2.5">
                    <div
                      className={`h-2.5 rounded-full ${f.occupancy_percentage > 80 ? 'bg-red-500' : f.occupancy_percentage > 50 ? 'bg-yellow-500' : 'bg-green-500'}`}
                      style={{ width: `${f.occupancy_percentage}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-600 w-16 text-right">{f.occupancy_percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        <Link href="/employees" className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium">
          Manage Employees
        </Link>
        <Link href="/seats" className="bg-white text-indigo-600 border border-indigo-600 px-6 py-2.5 rounded-lg hover:bg-indigo-50 transition-colors text-sm font-medium">
          View Seats
        </Link>
        <Link href="/ai" className="bg-white text-indigo-600 border border-indigo-600 px-6 py-2.5 rounded-lg hover:bg-indigo-50 transition-colors text-sm font-medium">
          AI Assistant
        </Link>
      </div>
    </div>
  );
}
