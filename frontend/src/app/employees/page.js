'use client';
import { useEffect, useState } from 'react';
import { listEmployees, createEmployee, updateEmployee, deleteEmployee, listProjects } from '@/lib/api';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [total, setTotal] = useState(0);
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ project_id: '', status: '', department: '' });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    employee_code: '', name: '', email: '', department: '', role: '',
    joining_date: '', status: 'Active', project_id: '',
  });
  const [error, setError] = useState('');
  const limit = 20;

  const load = async () => {
    setLoading(true);
    try {
      const data = await listEmployees({ search: search || undefined, ...filters, skip: page * limit, limit });
      setEmployees(data.employees);
      setTotal(data.total);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [page, filters]);
  useEffect(() => {
    listProjects().then(d => setProjects(d.projects)).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(0);
    load();
  };

  const resetForm = () => {
    setForm({ employee_code: '', name: '', email: '', department: '', role: '', joining_date: '', status: 'Active', project_id: '' });
    setEditing(null);
    setShowForm(false);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form, project_id: form.project_id ? Number(form.project_id) : null };
      if (editing) {
        await updateEmployee(editing.id, payload);
      } else {
        await createEmployee(payload);
      }
      resetForm();
      load();
    } catch (e) { setError(e.message); }
  };

  const handleEdit = (emp) => {
    setForm({
      employee_code: emp.employee_code, name: emp.name, email: emp.email,
      department: emp.department, role: emp.role,
      joining_date: emp.joining_date, status: emp.status,
      project_id: emp.project_id || '',
    });
    setEditing(emp);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this employee?')) return;
    try {
      await deleteEmployee(id);
      load();
    } catch (e) { alert(e.message); }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Employees</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm font-medium">
          + Add Employee
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && resetForm()}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Edit Employee' : 'Add Employee'}</h2>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-3">
              <input placeholder="Employee Code" value={form.employee_code} onChange={e => setForm({...form, employee_code: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <input placeholder="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <input placeholder="Email" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <input placeholder="Department" value={form.department} onChange={e => setForm({...form, department: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <input placeholder="Role" value={form.role} onChange={e => setForm({...form, role: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <input placeholder="Joining Date" type="date" value={form.joining_date} onChange={e => setForm({...form, joining_date: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Inactive">Inactive</option>
              </select>
              <select value={form.project_id} onChange={e => setForm({...form, project_id: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="">No Project</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm flex-1">
                  {editing ? 'Update' : 'Create'}
                </button>
                <button type="button" onClick={resetForm} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 text-sm">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <form onSubmit={handleSearch} className="flex flex-wrap gap-3 mb-4">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, code or email..." className="border rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px]" />
        <select value={filters.project_id} onChange={e => setFilters({...filters, project_id: e.target.value})} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Status</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
          <option value="Inactive">Inactive</option>
        </select>
        <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">Search</button>
      </form>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left p-3 font-medium">Code</th>
                <th className="text-left p-3 font-medium">Name</th>
                <th className="text-left p-3 font-medium">Email</th>
                <th className="text-left p-3 font-medium">Department</th>
                <th className="text-left p-3 font-medium">Status</th>
                <th className="text-left p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {employees.map(emp => (
                <tr key={emp.id} className="hover:bg-gray-50">
                  <td className="p-3 font-mono text-xs">{emp.employee_code}</td>
                  <td className="p-3 font-medium text-gray-800">{emp.name}</td>
                  <td className="p-3 text-gray-500">{emp.email}</td>
                  <td className="p-3 text-gray-600">{emp.department}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      emp.status === 'Active' ? 'bg-green-100 text-green-700' :
                      emp.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'
                    }`}>{emp.status}</span>
                  </td>
                  <td className="p-3 flex gap-2">
                    <button onClick={() => handleEdit(emp)} className="text-indigo-600 hover:text-indigo-800 text-xs font-medium">Edit</button>
                    <button onClick={() => handleDelete(emp.id)} className="text-red-600 hover:text-red-800 text-xs font-medium">Deactivate</button>
                  </td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr><td colSpan={6} className="p-6 text-center text-gray-400">No employees found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-gray-100">
            <span className="text-sm text-gray-500">Showing {page * limit + 1}-{Math.min((page + 1) * limit, total)} of {total}</span>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-3 py-1 text-sm border rounded-lg disabled:opacity-50 hover:bg-gray-50">Prev</button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="px-3 py-1 text-sm border rounded-lg disabled:opacity-50 hover:bg-gray-50">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
