import React, { useState, useEffect } from 'react';
import { ShoppingBag, Plus, Search, Trash2, Save, Truck, Calendar, DollarSign, Package } from 'lucide-react';
import { Product, Supplier } from '../types';
import { cn } from '../lib/utils';

interface PurchaseItem {
  product_id: number;
  name: string;
  quantity: number;
  cost: number;
  subtotal: number;
}

interface PurchaseOrder {
  id: number;
  supplier_id: number;
  supplier_name: string;
  total: number;
  date: string;
}

export default function PurchaseOrders() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // New Order State
  const [selectedSupplier, setSelectedSupplier] = useState<number | ''>('');
  const [orderItems, setOrderItems] = useState<PurchaseItem[]>([]);

  const fetchData = async () => {
    const [sRes, pRes, purRes] = await Promise.all([
      fetch('/api/suppliers'),
      fetch('/api/products'),
      fetch('/api/purchases')
    ]);
    
    setSuppliers(await sRes.json());
    setProducts(await pRes.json());
    setPurchases(await purRes.json());
  };

  useEffect(() => {
    fetchData();
  }, []);

  const addToOrder = (product: Product) => {
    const existing = orderItems.find(item => item.product_id === product.id);
    if (existing) {
      setOrderItems(orderItems.map(item => 
        item.product_id === product.id 
          ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.cost }
          : item
      ));
    } else {
      setOrderItems([...orderItems, {
        product_id: product.id,
        name: product.name,
        quantity: 1,
        cost: product.cost || 0,
        subtotal: product.cost || 0
      }]);
    }
  };

  const updateItem = (productId: number, field: keyof PurchaseItem, value: number) => {
    setOrderItems(orderItems.map(item => {
      if (item.product_id === productId) {
        const updatedItem = { ...item, [field]: value };
        updatedItem.subtotal = updatedItem.quantity * updatedItem.cost;
        return updatedItem;
      }
      return item;
    }));
  };

  const removeItem = (productId: number) => {
    setOrderItems(orderItems.filter(item => item.product_id !== productId));
  };

  const total = orderItems.reduce((sum, item) => sum + item.subtotal, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSupplier || orderItems.length === 0) return;

    const response = await fetch('/api/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplier_id: selectedSupplier,
        total,
        items: orderItems
      })
    });

    if (response.ok) {
      setIsCreating(false);
      setOrderItems([]);
      setSelectedSupplier('');
      fetchData();
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 bg-stone-50 min-h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Órdenes de Compra</h1>
          <p className="text-stone-500">Gestiona pedidos a proveedores y actualiza stock</p>
        </div>
        {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
          >
            <Plus className="w-5 h-5" /> Nueva Orden
          </button>
        )}
      </div>

      {isCreating ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Product Selection */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100">
              <h3 className="font-bold text-stone-800 mb-4">Seleccionar Productos</h3>
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Buscar productos..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg bg-stone-50 border-none text-sm focus:ring-2 focus:ring-emerald-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto">
                {filteredProducts.map(product => (
                  <button
                    key={product.id}
                    onClick={() => addToOrder(product)}
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-stone-50 transition-colors text-left border border-transparent hover:border-stone-100"
                  >
                    <div>
                      <div className="text-sm font-bold text-stone-800">{product.name}</div>
                      <div className="text-xs text-stone-400">Stock actual: {product.stock}</div>
                    </div>
                    <Plus className="w-4 h-4 text-emerald-500" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Order Details */}
          <div className="lg:col-span-2 space-y-6">
            <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-500 uppercase">Proveedor</label>
                  <select 
                    required
                    className="w-full p-2 rounded-lg bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500"
                    value={selectedSupplier}
                    onChange={e => setSelectedSupplier(parseInt(e.target.value))}
                  >
                    <option value="">Seleccionar Proveedor</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-stone-800 border-b border-stone-100 pb-2">Productos en la Orden</h3>
                {orderItems.length === 0 ? (
                  <div className="text-center py-12 text-stone-400">
                    <Package className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    <p>No hay productos seleccionados</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orderItems.map(item => (
                      <div key={item.product_id} className="flex flex-wrap items-center gap-4 p-4 bg-stone-50 rounded-2xl border border-stone-100">
                        <div className="flex-1 min-w-[200px]">
                          <div className="font-bold text-stone-800">{item.name}</div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-stone-400 uppercase">Cantidad</label>
                            <input
                              type="number"
                              step="0.01"
                              className="w-24 p-2 rounded-lg bg-white border-none text-sm font-bold"
                              value={item.quantity}
                              onChange={e => updateItem(item.product_id, 'quantity', parseFloat(e.target.value))}
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-stone-400 uppercase">Costo Unit.</label>
                            <input
                              type="number"
                              step="0.01"
                              className="w-24 p-2 rounded-lg bg-white border-none text-sm font-bold"
                              value={item.cost}
                              onChange={e => updateItem(item.product_id, 'cost', parseFloat(e.target.value))}
                            />
                          </div>
                          <div className="space-y-1 text-right min-w-[80px]">
                            <label className="text-[10px] font-bold text-stone-400 uppercase">Subtotal</label>
                            <div className="text-sm font-black text-stone-800">${item.subtotal.toFixed(2)}</div>
                          </div>
                          <button 
                            type="button"
                            onClick={() => removeItem(item.product_id)}
                            className="p-2 text-stone-300 hover:text-red-500 transition-colors mt-4"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-stone-100 flex justify-between items-center">
                <div className="text-lg">
                  <span className="text-stone-500 mr-2">Total de la Orden:</span>
                  <span className="text-2xl font-black text-emerald-600">${total.toFixed(2)}</span>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="px-6 py-3 bg-stone-200 text-stone-600 rounded-xl font-bold hover:bg-stone-300 transition-all"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={!selectedSupplier || orderItems.length === 0}
                      className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center gap-2 disabled:opacity-50"
                    >
                      <Save className="w-5 h-5" /> Guardar Orden
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!selectedSupplier || orderItems.length === 0}
                    className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Package className="w-5 h-5" /> Actualizar Stock
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-100">
                <th className="p-4 text-xs font-bold text-stone-500 uppercase">ID</th>
                <th className="p-4 text-xs font-bold text-stone-500 uppercase">Fecha</th>
                <th className="p-4 text-xs font-bold text-stone-500 uppercase">Proveedor</th>
                <th className="p-4 text-xs font-bold text-stone-500 uppercase text-right">Total</th>
                <th className="p-4 text-xs font-bold text-stone-500 uppercase text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-stone-400">
                    <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    <p>No hay órdenes de compra registradas</p>
                  </td>
                </tr>
              ) : (
                purchases.map(purchase => (
                  <tr key={purchase.id} className="hover:bg-stone-50 transition-colors">
                    <td className="p-4 text-sm font-mono text-stone-400">#{purchase.id}</td>
                    <td className="p-4 text-sm text-stone-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-stone-300" />
                        {new Date(purchase.date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="p-4 text-sm font-bold text-stone-800">
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-stone-300" />
                        {purchase.supplier_name}
                      </div>
                    </td>
                    <td className="p-4 text-sm font-black text-emerald-600 text-right">
                      ${purchase.total.toFixed(2)}
                    </td>
                    <td className="p-4 text-center">
                      <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-bold uppercase">
                        Completada
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
