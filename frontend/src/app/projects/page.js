'use client';
import { useEffect, useState } from 'react';
import { listProjects, createProject, updateProject, deleteProject, getProjectEmployees } from '@/lib/api';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewProject, setViewProject] = useState(null);
  const [projectEmployees, setProjectEmployees] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', manager_name: '', status: 'Active' });
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await listProjects({ limit: 50 });
      setProjects(data.projects);
      setTotal(data.total);
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setForm({ name: '', description: '', manager_name: '', status: 'Active' });
    setEditing(null);
    setShowForm(false);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await updateProject(editing.id, form);
      } else {
        await createProject(form);
      }
      resetForm();
      load();
    } catch (e) { setError(e.message); }
  };

  const handleEdit = (p) => {
    setForm({ name: p.name, description: p.description || '', manager_name: p.manager_name || '', status: p.status });
    setEditing(p);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this project?')) return;
    try {
      await deleteProject(id);
      load();
    } catch (e) { alert(e.message); }
  };

  const handleViewEmployees = async (project) => {
    try {
      const data = await getProjectEmployees(project.id, { limit: 200 });
      setProjectEmployees(data.employees);
      setViewProject(project);
    } catch (e) { alert(e.message); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Projects</h1>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm font-medium">
          + Add Project
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && resetForm()}>
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-xl">
            <h2 className="text-lg font-semibold mb-4">{editing ? 'Edit Project' : 'Add Project'}</h2>
            {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-3">
              <input placeholder="Project Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" required />
              <textarea placeholder="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
              <input placeholder="Manager Name" value={form.manager_name} onChange={e => setForm({...form, manager_name: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm" />
              <select value={form.status} onChange={e => setForm({...form, status: e.target.value})} className="w-full border rounded-lg px-3 py-2 text-sm">
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="On Hold">On Hold</option>
              </select>
              <div className="flex gap-3 pt-2">
                <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm flex-1">{editing ? 'Update' : 'Create'}</button>
                <button type="button" onClick={resetForm} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 text-sm">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewProject && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={(e) => e.target === e.currentTarget && setViewProject(null)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{viewProject.name} - Employees</h2>
              <button onClick={() => setViewProject(null)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-2 font-medium">Code</th>
                  <th className="text-left p-2 font-medium">Name</th>
                  <th className="text-left p-2 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {projectEmployees.map(emp => (
                  <tr key={emp.id}>
                    <td className="p-2 font-mono text-xs">{emp.employee_code}</td>
                    <td className="p-2">{emp.name}</td>
                    <td className="p-2 text-gray-500">{emp.role}</td>
                  </tr>
                ))}
                {projectEmployees.length === 0 && (
                  <tr><td colSpan={3} className="p-4 text-center text-gray-400">No employees in this project</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map(p => (
          <div key={p.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-semibold text-gray-800">{p.name}</h3>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                p.status === 'Active' ? 'bg-green-100 text-green-700' :
                p.status === 'Completed' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
              }`}>{p.status}</span>
            </div>
            {p.description && <p className="text-sm text-gray-500 mb-2">{p.description}</p>}
            {p.manager_name && <p className="text-xs text-gray-400">Manager: {p.manager_name}</p>}
            <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
              <button onClick={() => handleViewEmployees(p)} className="text-indigo-600 hover:text-indigo-800 text-xs font-medium">View Employees</button>
              <button onClick={() => handleEdit(p)} className="text-indigo-600 hover:text-indigo-800 text-xs font-medium">Edit</button>
              <button onClick={() => handleDelete(p.id)} className="text-red-600 hover:text-red-800 text-xs font-medium">Delete</button>
            </div>
          </div>
        ))}
        {projects.length === 0 && !loading && (
          <div className="col-span-full text-center py-12 text-gray-400">No projects found</div>
        )}
      </div>
    </div>
  );
}
