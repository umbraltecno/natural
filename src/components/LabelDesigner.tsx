import React, { useState, useEffect, useRef } from 'react';
import { Printer, Search, Package, Plus, Trash2, LayoutGrid, Type } from 'lucide-react';
import Barcode from 'react-barcode';
import { Product } from '../types';
import { cn } from '../lib/utils';

export default function LabelDesigner() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<{ product: Product; quantity: number }[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [labelSize, setLabelSize] = useState<'small' | 'medium' | 'large'>('medium');
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await res.json();
            setProducts(data);
          }
        }
      } catch (err) {
        console.error('Error fetching products:', err);
      }
    };
    fetchProducts();
  }, []);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addProductToPrint = (product: Product) => {
    const existing = selectedProducts.find(p => p.product.id === product.id);
    if (existing) {
      setSelectedProducts(selectedProducts.map(p => 
        p.product.id === product.id ? { ...p, quantity: p.quantity + 1 } : p
      ));
    } else {
      setSelectedProducts([...selectedProducts, { product, quantity: 1 }]);
    }
  };

  const removeProductFromPrint = (productId: number) => {
    setSelectedProducts(selectedProducts.filter(p => p.product.id !== productId));
  };

  const updateQuantity = (productId: number, quantity: number) => {
    setSelectedProducts(selectedProducts.map(p => 
      p.product.id === productId ? { ...p, quantity: Math.max(1, quantity) } : p
    ));
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Impresión de Etiquetas</title>
          <style>
            @media print {
              body { margin: 0; padding: 0; }
              .label-container { 
                display: grid; 
                grid-template-columns: repeat(${labelSize === 'small' ? 4 : labelSize === 'medium' ? 3 : 2}, 1fr);
                gap: 10px;
                padding: 10px;
              }
              .label {
                border: 1px solid #eee;
                padding: 10px;
                text-align: center;
                page-break-inside: avoid;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
              }
              .product-name { font-size: 12px; font-weight: bold; margin-bottom: 5px; }
              .product-price { font-size: 14px; font-weight: bold; margin-top: 5px; }
            }
          </style>
        </head>
        <body>
          <div class="label-container">
            ${printContent.innerHTML}
          </div>
          <script>
            window.onload = () => {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="p-6 space-y-6 bg-stone-50 min-h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Etiquetado de Productos</h1>
          <p className="text-stone-500">Diseña e imprime etiquetas con códigos de barras</p>
        </div>
        <button 
          onClick={handlePrint}
          disabled={selectedProducts.length === 0}
          className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50"
        >
          <Printer className="w-5 h-5" /> Imprimir Etiquetas
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Selection */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100">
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
                  onClick={() => addProductToPrint(product)}
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-stone-50 transition-colors text-left border border-transparent hover:border-stone-100"
                >
                  <div>
                    <div className="text-sm font-bold text-stone-800">{product.name}</div>
                    <div className="text-xs text-stone-400 font-mono uppercase">{product.code}</div>
                  </div>
                  <Plus className="w-4 h-4 text-emerald-500" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Print Queue & Preview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-stone-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-bold text-stone-800">Cola de Impresión</h2>
              <div className="flex gap-2">
                <button 
                  onClick={() => setLabelSize('small')}
                  className={cn("px-3 py-1 rounded-lg text-xs font-bold", labelSize === 'small' ? "bg-emerald-100 text-emerald-600" : "bg-stone-100 text-stone-500")}
                >
                  Pequeño
                </button>
                <button 
                  onClick={() => setLabelSize('medium')}
                  className={cn("px-3 py-1 rounded-lg text-xs font-bold", labelSize === 'medium' ? "bg-emerald-100 text-emerald-600" : "bg-stone-100 text-stone-500")}
                >
                  Mediano
                </button>
                <button 
                  onClick={() => setLabelSize('large')}
                  className={cn("px-3 py-1 rounded-lg text-xs font-bold", labelSize === 'large' ? "bg-emerald-100 text-emerald-600" : "bg-stone-100 text-stone-500")}
                >
                  Grande
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {selectedProducts.length === 0 ? (
                <div className="text-center py-12 text-stone-400">
                  <LayoutGrid className="w-12 h-12 mx-auto mb-2 opacity-20" />
                  <p>Agrega productos para imprimir etiquetas</p>
                </div>
              ) : (
                selectedProducts.map(({ product, quantity }) => (
                  <div key={product.id} className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl border border-stone-100">
                    <div className="flex-1">
                      <div className="font-bold text-stone-800">{product.name}</div>
                      <div className="text-xs text-stone-400 font-mono uppercase">{product.code}</div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-500 uppercase">Cantidad:</span>
                        <input
                          type="number"
                          className="w-16 p-1 rounded-lg bg-white border-none text-center text-sm font-bold"
                          value={quantity}
                          onChange={(e) => updateQuantity(product.id, parseInt(e.target.value))}
                        />
                      </div>
                      <button 
                        onClick={() => removeProductFromPrint(product.id)}
                        className="p-2 text-stone-300 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Hidden Print Preview Area */}
          <div className="hidden">
            <div ref={printRef}>
              {selectedProducts.map(({ product, quantity }) => (
                Array.from({ length: quantity }).map((_, i) => (
                  <div key={`${product.id}-${i}`} className="label">
                    <div className="product-name">{product.name}</div>
                    <Barcode 
                      value={product.code} 
                      width={labelSize === 'small' ? 1 : labelSize === 'medium' ? 1.5 : 2}
                      height={labelSize === 'small' ? 30 : labelSize === 'medium' ? 40 : 50}
                      fontSize={10}
                    />
                    <div className="product-price">${product.price.toFixed(2)}</div>
                  </div>
                ))
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
