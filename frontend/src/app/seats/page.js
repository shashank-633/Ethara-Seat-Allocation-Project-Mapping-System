'use client';
import { useEffect, useState } from 'react';
import { listSeats, createSeat, updateSeat, allocateSeat, releaseSeat, listEmployees, listProjects } from '@/lib/api';

export default function SeatsPage() {
  const [seats, setSeats] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ floor: '', zone: '', status: '' });
  const [page, setPage] = useState(0);
  const [showAllocate, setShowAllocate] = useState(false);
  const [showRelease, setShowRelease] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [allocForm, setAllocForm] = useState({ employee_id: '', seat_id: '' });
  const [releaseForm, setReleaseForm] = useState({ employee_id: '' });
  const [error, setError] = useState('');
  const limit = 25;

  const load = async () => {
    setLoading(true);
    try {
      const data = await listSeats({ ...filters, skip: page * limit, limit });
      setSeats(data.seats);
      setTotal(data.total);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, filters]);

  const openAllocate = async () => {
    try {
      const data = await listEmployees({ status: 'Active', limit: 5000 });
      setEmployees(data.employees);
    } catch (_) {}
    setAllocForm({ employee_id: '', seat_id: '' });
    setError('');
    setShowAllocate(true);
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await allocateSeat({ employee_id: Number(allocForm.employee_id), seat_id: Number(allocForm.seat_id) });
      setShowAllocate(false);
      load();
    } catch (e) { setError(e.message); }
  };

  const handleRelease = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await releaseSeat({ employee_id: Number(releaseForm.employee_id) });
      setShowRelease(false);
      load();
    } catch (e) { setError(e.message); }
  };

  const statusColor = (s) => {
    switch (s) {
      case 'Available': return 'bg-green-100 text-green-700';
      case 'Occupied': return 'bg-blue-100 text-blue-700';
      case 'Reserved': return 'bg-yellow-100 text-yellow-700';
      case 'Maintenance': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Seats</h1>
        <div className="flex gap-2">
          <button onClick={openAllocate} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm font-medium">Allocate Seat</button>
          <button onClick={() => { setReleaseForm({ employee_id: '' }); setError(''); setShowRelease(true); }} className="bg-white text-red-600 border border-red-300 px-4 py-2 rounded-lg hover:bg-red-50 text-sm font-medium">Release Seat</button>
        </div>
      </div>

      {showAllocate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && setShowAllocate(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-lg font-semibold mb-4">Allocate Seat</h2>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            <form onSubmit={handleAllocate} className="space-y-3">
              <select value={allocForm.employee_id} onChange={e => setAllocForm({...allocForm, employee_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required>
                <option value="">Select Employee</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name} ({emp.employee_code})</option>)}
              </select>
              <input placeholder="Seat ID" type="number" value={allocForm.seat_id} onChange={e => setAllocForm({...allocForm, seat_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <div className="flex gap-3 pt-2">
                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm flex-1">Allocate</button>
                <button type="button" onClick={() => setShowAllocate(false)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 text-sm">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRelease && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && setShowRelease(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h2 className="text-lg font-semibold mb-4">Release Seat</h2>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            <form onSubmit={handleRelease} className="space-y-3">
              <input placeholder="Employee ID" type="number" value={releaseForm.employee_id} onChange={e => setReleaseForm({employee_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <div className="flex gap-3 pt-2">
                <button type="submit" className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm flex-1">Release</button>
                <button type="button" onClick={() => setShowRelease(false)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 text-sm">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-4">
        <select value={filters.floor} onChange={e => { setPage(0); setFilters({...filters, floor: e.target.value}); }} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Floors</option>
          {[1,2,3,4,5].map(f => <option key={f} value={f}>Floor {f}</option>)}
        </select>
        <select value={filters.zone} onChange={e => { setPage(0); setFilters({...filters, zone: e.target.value}); }} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Zones</option>
          {['A','B','C','D','E','F','G','H','I','J'].map(z => <option key={z} value={z}>Zone {z}</option>)}
        </select>
        <select value={filters.status} onChange={e => { setPage(0); setFilters({...filters, status: e.target.value}); }} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Status</option>
          <option value="Available">Available</option>
          <option value="Occupied">Occupied</option>
          <option value="Reserved">Reserved</option>
          <option value="Maintenance">Maintenance</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {seats.map(seat => (
          <div key={seat.id} className="bg-white rounded-lg shadow-sm border border-gray-100 p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="font-mono text-sm font-bold text-gray-800">{seat.seat_number}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(seat.status)}`}>{seat.status}</span>
            </div>
            <div className="text-xs text-gray-500">Floor {seat.floor} · Zone {seat.zone} · {seat.bay}</div>
          </div>
        ))}
        {seats.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-400">No seats found</div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 p-3 bg-white rounded-lg border">
          <span className="text-sm text-gray-500">Showing {page * limit + 1}-{Math.min((page + 1) * limit, total)} of {total}</span>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-3 py-1 text-sm border rounded-lg disabled:opacity-50 hover:bg-gray-50">Prev</button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="px-3 py-1 text-sm border rounded-lg disabled:opacity-50 hover:bg-gray-50">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
