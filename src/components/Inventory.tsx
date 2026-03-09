import React, { useState, useEffect } from 'react';
import { Package, Plus, Search, AlertCircle, Calendar, Tag, Trash2, Edit, X, Save } from 'lucide-react';
import { Product, Batch, Supplier } from '../types';
import { cn } from '../lib/utils';
import { format, isBefore, addDays } from 'date-fns';

interface Category {
  id: number;
  name: string;
}

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({
    code: '',
    name: '',
    price: 0,
    cost: 0,
    unit_type: 'unit',
    stock: 0,
    min_stock: 0,
    category_id: undefined,
    supplier_id: undefined
  });

  const fetchData = async () => {
    const safeFetch = async (url: string) => {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            return await res.json();
          }
        }
        return [];
      } catch (err) {
        console.error(`Error fetching ${url}:`, err);
        return [];
      }
    };

    const [p, b, c, s] = await Promise.all([
      safeFetch('/api/products'),
      safeFetch('/api/batches'),
      safeFetch('/api/categories'),
      safeFetch('/api/suppliers')
    ]);
    setProducts(p);
    setBatches(b);
    setCategories(c);
    setSuppliers(s);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData(product);
    } else {
      setEditingProduct(null);
      setFormData({
        code: '',
        name: '',
        price: 0,
        cost: 0,
        unit_type: 'unit',
        stock: 0,
        min_stock: 0,
        category_id: categories[0]?.id,
        supplier_id: suppliers[0]?.id
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
    const method = editingProduct ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    if (response.ok) {
      setIsModalOpen(false);
      fetchData();
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('¿Estás seguro de eliminar este producto?')) {
      const response = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      if (response.ok) {
        fetchData();
      }
    }
  };

  const lowStockProducts = products.filter(p => p.stock <= p.min_stock);
  const expiringBatches = batches.filter(b => {
    const expiry = new Date(b.expiry_date);
    return isBefore(expiry, addDays(new Date(), 30));
  });

  return (
    <div className="p-6 space-y-6 bg-stone-50 min-h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Gestión de Inventario</h1>
          <p className="text-stone-500">Control de stock, lotes y caducidad</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
        >
          <Plus className="w-5 h-5" /> Nuevo Producto
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-stone-800">{products.length}</div>
            <div className="text-sm text-stone-500">Productos Totales</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100 flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-stone-800">{lowStockProducts.length}</div>
            <div className="text-sm text-stone-500">Stock Bajo</div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100 flex items-center gap-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-stone-800">{expiringBatches.length}</div>
            <div className="text-sm text-stone-500">Próximos a Vencer</div>
          </div>
        </div>
      </div>

      {/* Main Content Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex justify-between items-center">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar productos..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-stone-50 border-none text-sm focus:ring-2 focus:ring-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <table className="w-full text-left">
          <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">Código</th>
              <th className="px-6 py-4 font-medium">Producto</th>
              <th className="px-6 py-4 font-medium">Stock</th>
              <th className="px-6 py-4 font-medium">Precio</th>
              <th className="px-6 py-4 font-medium">Tipo</th>
              <th className="px-6 py-4 font-medium text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(product => (
              <tr key={product.id} className="hover:bg-stone-50 transition-colors">
                <td className="px-6 py-4 font-mono text-xs text-stone-400">{product.code}</td>
                <td className="px-6 py-4">
                  <div className="font-medium text-stone-800">{product.name}</div>
                </td>
                <td className="px-6 py-4">
                  <div className={cn(
                    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                    product.stock <= product.min_stock ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                  )}>
                    {product.stock.toFixed(product.unit_type === 'weight' ? 3 : 0)} {product.unit_type === 'weight' ? 'kg' : 'uds'}
                  </div>
                </td>
                <td className="px-6 py-4 font-bold text-stone-800">${product.price.toFixed(2)}</td>
                <td className="px-6 py-4 text-xs text-stone-500 uppercase">{product.unit_type === 'weight' ? 'Peso' : 'Unidad'}</td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <button 
                      onClick={() => handleOpenModal(product)}
                      className="p-2 text-stone-400 hover:text-emerald-600 transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(product.id)}
                      className="p-2 text-stone-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-stone-100 flex justify-between items-center bg-stone-50">
              <h2 className="text-xl font-bold text-stone-800">
                {editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-stone-200 rounded-full transition-colors">
                <X className="w-5 h-5 text-stone-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Código</label>
                  <input
                    required
                    type="text"
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.code}
                    onChange={e => setFormData({ ...formData, code: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Nombre</label>
                  <input
                    required
                    type="text"
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Precio de Venta</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.price}
                    onChange={e => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Costo</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.cost}
                    onChange={e => setFormData({ ...formData, cost: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Tipo de Unidad</label>
                  <select
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.unit_type}
                    onChange={e => setFormData({ ...formData, unit_type: e.target.value as 'unit' | 'weight' })}
                  >
                    <option value="unit">Unidad</option>
                    <option value="weight">Peso (kg)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Stock Inicial</label>
                  <input
                    required
                    type="number"
                    step="0.001"
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.stock}
                    onChange={e => setFormData({ ...formData, stock: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Stock Mínimo</label>
                  <input
                    required
                    type="number"
                    step="0.001"
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.min_stock}
                    onChange={e => setFormData({ ...formData, min_stock: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Categoría</label>
                  <select
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={formData.category_id || ''}
                    onChange={e => setFormData({ ...formData, category_id: parseInt(e.target.value) })}
                  >
                    <option value="">Seleccionar...</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500 uppercase">Proveedor</label>
                <select
                  className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                  value={formData.supplier_id || ''}
                  onChange={e => setFormData({ ...formData, supplier_id: parseInt(e.target.value) })}
                >
                  <option value="">Seleccionar...</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 bg-stone-200 text-stone-600 rounded-xl font-bold hover:bg-stone-300 transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" /> Guardar Producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batches Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
        <div className="p-4 border-b border-stone-100">
          <h2 className="font-bold text-stone-800">Control de Lotes y Caducidad</h2>
        </div>
        <table className="w-full text-left">
          <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-medium">Producto</th>
              <th className="px-6 py-4 font-medium">Lote</th>
              <th className="px-6 py-4 font-medium">Vencimiento</th>
              <th className="px-6 py-4 font-medium">Cantidad</th>
              <th className="px-6 py-4 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {batches.map(batch => {
              const expiry = new Date(batch.expiry_date);
              const isExpiring = isBefore(expiry, addDays(new Date(), 30));
              const isExpired = isBefore(expiry, new Date());

              return (
                <tr key={batch.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-stone-800">{batch.product_name}</td>
                  <td className="px-6 py-4 font-mono text-xs">{batch.batch_number}</td>
                  <td className="px-6 py-4 text-sm">{format(expiry, 'dd/MM/yyyy')}</td>
                  <td className="px-6 py-4 text-sm">{batch.quantity}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded-lg text-[10px] font-bold uppercase",
                      isExpired ? "bg-red-100 text-red-600" : 
                      isExpiring ? "bg-amber-100 text-amber-600" : 
                      "bg-emerald-100 text-emerald-600"
                    )}>
                      {isExpired ? 'Vencido' : isExpiring ? 'Próximo' : 'Ok'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
