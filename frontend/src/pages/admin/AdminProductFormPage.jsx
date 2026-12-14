import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Upload, Plus, Trash2, Star, ImagePlus } from 'lucide-react';
import api from '../../lib/api';
import { addToast } from '../../store/slices/uiSlice';

const DEFAULT_SPECS = {
  material: '100% Pure Unbleached Sacred Cotton',
  burnTime: '45 - 60 minutes per wick',
  usage: 'Daily Pooja, Aarti, Temple Diya',
  origin: 'India',
  shelfLife: '36 Months (Keep in dry place)',
  packagingType: 'Moisture-proof Hygienic Zip Pouch',
};

export default function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [categories, setCategories] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [newPreviews, setNewPreviews] = useState([]);
  const [urlInput, setUrlInput] = useState('');
  const [replaceOldImages, setReplaceOldImages] = useState(false);
  const [newImagesFirst, setNewImagesFirst] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: '',
    productType: 'Regular',
    shortDescription: '',
    description: '',
    regularPrice: '',
    sellingPrice: '',
    weight: '100g',
    weightInGrams: 100,
    packSize: 200,
    hsnCode: '56012190',
    gstRate: 5,
    stockQuantity: 100,
    lowStockThreshold: 20,
    deliveryEstimateDays: 3,
    status: 'active',
    isFeatured: false,
    isBestSeller: false,
    isNewArrival: false,
    isFlashSale: false,
    specifications: { ...DEFAULT_SPECS },
  });

  useEffect(() => {
    api.get('/categories?all=true').then((res) => {
      const cats = res.data.categories || [];
      setCategories(cats);
      if (!isEdit && cats[0]) setForm((f) => ({ ...f, category: cats[0]._id }));
    });
    if (isEdit) {
      api.get(`/products/${id}`).then((res) => {
        const p = res.data.product;
        setForm({
          name: p.name || '',
          sku: p.sku || '',
          category: p.category?._id || p.category || '',
          productType: p.productType || 'Regular',
          shortDescription: p.shortDescription || '',
          description: p.description || '',
          regularPrice: p.regularPrice ?? '',
          sellingPrice: p.sellingPrice ?? '',
          weight: p.weight || '100g',
          weightInGrams: p.weightInGrams ?? 100,
          packSize: p.packSize ?? 200,
          hsnCode: p.hsnCode || '56012190',
          gstRate: p.gstRate ?? 5,
          stockQuantity: p.stockQuantity ?? 0,
          lowStockThreshold: p.lowStockThreshold ?? 20,
          deliveryEstimateDays: p.deliveryEstimateDays ?? 3,
          status: p.status || 'active',
          isFeatured: Boolean(p.isFeatured),
          isBestSeller: Boolean(p.isBestSeller),
          isNewArrival: Boolean(p.isNewArrival),
          isFlashSale: Boolean(p.isFlashSale),
          specifications: {
            ...DEFAULT_SPECS,
            ...(p.specifications || {}),
          },
        });
        setExistingImages(Array.isArray(p.images) ? p.images : []);
      });
    } else {
      setExistingImages([{ url: '/images/wicks/regular.svg', alt: 'Cotton Wicks' }]);
    }
  }, [id, isEdit]);

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setNewPreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [newFiles]);

  const handleFileSelect = (e) => {
    const picked = Array.from(e.target.files || []);
    if (picked.length > 0) {
      setNewFiles((prev) => [...prev, ...picked]);
    }
    e.target.value = '';
  };

  const handleAddImageUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    setExistingImages((prev) => [...prev, { url: clean, alt: form.name || 'Cotton Wicks' }]);
    setUrlInput('');
  };

  const removeExistingImage = (idx) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const makePrimaryExisting = (idx) => {
    setExistingImages((prev) => {
      const target = prev[idx];
      return [target, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      [
        'name',
        'sku',
        'category',
        'productType',
        'shortDescription',
        'description',
        'regularPrice',
        'sellingPrice',
        'weight',
        'weightInGrams',
        'packSize',
        'hsnCode',
        'gstRate',
        'stockQuantity',
        'lowStockThreshold',
        'deliveryEstimateDays',
        'status',
        'isFeatured',
        'isBestSeller',
        'isNewArrival',
        'isFlashSale',
      ].forEach((k) => fd.append(k, form[k]));

      fd.append('specifications', JSON.stringify(form.specifications));

      const keptImages = replaceOldImages && newFiles.length > 0 ? [] : existingImages;
      fd.append('images', JSON.stringify(keptImages));
      fd.append('newImagesFirst', String(newImagesFirst));

      newFiles.forEach((f) => fd.append('images', f));

      if (isEdit) {
        await api.put(`/products/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        dispatch(addToast({ message: 'Product details & photos updated!' }));
      } else {
        await api.post('/products', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        dispatch(addToast({ message: 'New cotton wick product created!' }));
      }
      navigate('/admin/products');
    } catch (err) {
      dispatch(addToast({ type: 'error', message: err.message }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-gray-900">
        {isEdit ? 'Edit Cotton Wick Product' : 'Add New Cotton Wick Product'}
      </h1>

      <form onSubmit={handleSubmit} className="card space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Product Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">SKU</label>
            <input
              type="text"
              required
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              placeholder="CWS-REG-500"
              className="input-field uppercase"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Category</label>
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Wick Type</label>
            <select
              value={form.productType}
              onChange={(e) => setForm({ ...form, productType: e.target.value })}
              className="input-field"
            >
              {[
                'Regular',
                'Long',
                'Round',
                'Handmade',
                'Machine-Made',
                'Ready-to-Use',
                'Packs',
                'Bulk',
                'Premium',
                'Festival',
              ].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Regular MRP (₹)</label>
            <input
              type="number"
              required
              min="1"
              value={form.regularPrice}
              onChange={(e) => setForm({ ...form, regularPrice: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Selling Price (₹)</label>
            <input
              type="number"
              required
              min="1"
              value={form.sellingPrice}
              onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Display Weight</label>
            <input
              type="text"
              required
              value={form.weight}
              onChange={(e) => setForm({ ...form, weight: e.target.value })}
              placeholder="100g"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Weight (Grams)</label>
            <input
              type="number"
              required
              value={form.weightInGrams}
              onChange={(e) => setForm({ ...form, weightInGrams: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Pieces per Pack</label>
            <input
              type="number"
              required
              value={form.packSize}
              onChange={(e) => setForm({ ...form, packSize: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">Stock Quantity</label>
            <input
              type="number"
              required
              min="0"
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">HSN Code</label>
            <input
              type="text"
              value={form.hsnCode}
              onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-gray-700">GST Rate (%)</label>
            <input
              type="number"
              min="0"
              max="28"
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-700">Short Description</label>
          <input
            type="text"
            value={form.shortDescription}
            onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
            className="input-field"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-gray-700">Full Description</label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
          />
        </div>

        {/* Specifications */}
        <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4 space-y-3">
          <h3 className="text-sm font-bold text-gray-900">Product Specifications</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['material', 'Material'],
              ['burnTime', 'Burn Time'],
              ['usage', 'Usage'],
              ['origin', 'Origin'],
              ['shelfLife', 'Shelf Life'],
              ['packagingType', 'Packaging Type'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-[11px] font-bold text-gray-600">{label}</label>
                <input
                  type="text"
                  value={form.specifications?.[key] || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      specifications: { ...form.specifications, [key]: e.target.value },
                    })
                  }
                  className="input-field !py-2 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Multi-Photo Gallery Manager */}
        <div className="rounded-2xl border border-orange-200 bg-orange-50/30 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <ImagePlus className="h-4 w-4 text-orange-600" /> Product Photos (Add Any Number)
              </h3>
              <p className="text-xs text-gray-500">
                Upload multiple photos, add image URLs, set the main cover photo, or remove old photos.
              </p>
            </div>
            {existingImages.length > 0 && (
              <button
                type="button"
                onClick={() => setExistingImages([])}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-bold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear Old Photos
              </button>
            )}
          </div>

          {/* Existing Saved Photos */}
          {existingImages.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-gray-700">
                Current Gallery ({existingImages.length} photo{existingImages.length > 1 ? 's' : ''})
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {existingImages.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className={`relative rounded-xl border bg-white p-2 ${
                      idx === 0 ? 'border-orange-500 ring-2 ring-orange-100' : 'border-gray-200'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt || form.name}
                      className="h-24 w-full rounded-lg object-contain bg-orange-50/40"
                    />
                    <div className="mt-2 flex items-center justify-between gap-1">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 rounded bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <Star className="h-2.5 w-2.5 fill-white" /> Main
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makePrimaryExisting(idx)}
                          className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-700 hover:bg-orange-100 hover:text-orange-700"
                        >
                          Make Main
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeExistingImage(idx)}
                        className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                        title="Remove photo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New Files Queue */}
          {newPreviews.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold text-emerald-700">
                New Photos Ready to Upload ({newPreviews.length})
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
                {newPreviews.map((src, idx) => (
                  <div key={src} className="relative rounded-xl border border-emerald-200 bg-white p-2">
                    <img
                      src={src}
                      alt="New upload preview"
                      className="h-24 w-full rounded-lg object-contain bg-emerald-50/30"
                    />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="truncate text-[10px] font-semibold text-emerald-700">
                        {newFiles[idx]?.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeNewFile(idx)}
                        className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upload & URL Controls */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-orange-300 bg-white px-4 py-3 text-xs font-bold text-orange-700 transition hover:bg-orange-50">
                <Upload className="h-4 w-4" />
                <span>Upload Photos (Select 1 or Multiple)</span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste image URL (https://...)"
                className="input-field !py-2 text-xs"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="btn-secondary shrink-0 !px-3 !py-2 text-xs"
              >
                <Plus className="h-4 w-4" /> Add URL
              </button>
            </div>
          </div>

          {newFiles.length > 0 && existingImages.length > 0 && (
            <div className="flex flex-wrap gap-5 pt-1 text-xs font-semibold text-gray-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={replaceOldImages}
                  onChange={(e) => setReplaceOldImages(e.target.checked)}
                />
                Replace all old photos with these new uploads
              </label>
              {!replaceOldImages && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newImagesFirst}
                    onChange={(e) => setNewImagesFirst(e.target.checked)}
                  />
                  Set newly uploaded photo as primary cover image
                </label>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-5 text-sm font-medium">
          {[
            ['isFeatured', 'Featured'],
            ['isBestSeller', 'Best Seller'],
            ['isNewArrival', 'New Arrival'],
            ['isFlashSale', 'Flash Sale'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={Boolean(form[key])}
                onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
          </button>
          <button type="button" onClick={() => navigate('/admin/products')} className="btn-outline">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
