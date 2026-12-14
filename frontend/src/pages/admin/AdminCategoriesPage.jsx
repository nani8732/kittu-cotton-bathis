import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Trash2, Edit, Plus } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

export default function AdminCategoriesPage() {
  const dispatch = useDispatch();
  const [categories, setCategories] = useState([]);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', sortOrder: 0, isActive: true });

  const load = () => {
    api.get('/categories?all=true').then((res) => setCategories(res.data.categories || []));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editId) {
        await api.put(`/categories/${editId}`, form);
        dispatch(addToast({ message: 'Category updated!' }));
      } else {
        await api.post('/categories', form);
        dispatch(addToast({ message: 'Category created!' }));
      }
      setEditId(null);
      setForm({ name: '', description: '', sortOrder: 0, isActive: true });
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      dispatch(addToast({ message: 'Category deleted.' }));
      load();
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">Category Management</h1>

      <form onSubmit={handleSubmit} className="card grid gap-4 p-5 sm:grid-cols-2">
        <input
          type="text"
          required
          placeholder="Category Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="input-field"
        />
        <input
          type="number"
          placeholder="Sort Order"
          value={form.sortOrder}
          onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
          className="input-field"
        />
        <input
          type="text"
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="input-field sm:col-span-2"
        />
        <div className="flex gap-3 sm:col-span-2">
          <button type="submit" className="btn-primary !py-2 text-xs">
            <Plus className="h-4 w-4" /> {editId ? 'Update Category' : 'Add Category'}
          </button>
          {editId && (
            <button
              type="button"
              onClick={() => {
                setEditId(null);
                setForm({ name: '', description: '', sortOrder: 0, isActive: true });
              }}
              className="btn-outline !py-2 text-xs"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card divide-y divide-gray-100 p-4">
        {categories.map((cat) => (
          <div key={cat._id} className="flex items-center justify-between py-3 text-sm">
            <div>
              <p className="font-bold text-gray-900">{cat.name}</p>
              <p className="text-xs text-gray-500">{cat.description}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
                {cat.productCount || 0} products
              </span>
              <button
                onClick={() => {
                  setEditId(cat._id);
                  setForm({
                    name: cat.name,
                    description: cat.description,
                    sortOrder: cat.sortOrder,
                    isActive: cat.isActive,
                  });
                }}
                className="p-1.5 text-gray-500 hover:text-orange-600"
              >
                <Edit className="h-4 w-4" />
              </button>
              <button
                onClick={() => handleDelete(cat._id)}
                className="p-1.5 text-gray-500 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
