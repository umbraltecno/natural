import React, { useState, useEffect, useRef } from 'react';
import { Search, Scale, ShoppingCart, Trash2, User, CreditCard, Package, AlertTriangle, Printer } from 'lucide-react';
import { Product, SaleItem, Customer } from '../types';
import { cn } from '../lib/utils';

export default function POS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [weight, setWeight] = useState<number>(0);
  const [isReadingScale, setIsReadingScale] = useState(false);
  const [selectedProductForScale, setSelectedProductForScale] = useState<Product | null>(null);
  const [isCashSessionOpen, setIsCashSessionOpen] = useState(false);
  const barcodeBuffer = useRef('');
  const lastKeyTime = useRef(0);

  useEffect(() => {
    const safeFetch = async (url: string, setter: (data: any) => void) => {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const data = await res.json();
            setter(data);
          }
        }
      } catch (err) {
        console.error(`Error fetching ${url}:`, err);
      }
    };

    safeFetch('/api/products', setProducts);
    safeFetch('/api/customers', setCustomers);
    safeFetch('/api/cash/current', (session) => setIsCashSessionOpen(!!session));

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore events if an input field is focused (except the search bar)
      if (
        document.activeElement instanceof HTMLInputElement && 
        document.activeElement.type !== 'text' &&
        !document.activeElement.placeholder.includes('Buscar')
      ) {
        return;
      }

      const now = Date.now();
      
      // If the time between keys is too long, it's probably manual typing, not a scanner
      if (now - lastKeyTime.current > 100) {
        barcodeBuffer.current = '';
      }
      
      lastKeyTime.current = now;

      if (e.key === 'Enter') {
        if (barcodeBuffer.current.length > 2) {
          const product = products.find(p => p.code === barcodeBuffer.current);
          if (product) {
            handleScaleProduct(product);
            barcodeBuffer.current = '';
            // Prevent the enter key from submitting forms or other actions
            e.preventDefault();
          }
        }
        barcodeBuffer.current = '';
      } else if (e.key.length === 1) {
        barcodeBuffer.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [products]);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addToCart = (product: Product, quantity: number = 1) => {
    const existing = cart.find(item => item.product_id === product.id);
    if (existing) {
      setCart(cart.map(item => 
        item.product_id === product.id 
          ? { ...item, quantity: item.quantity + quantity, subtotal: (item.quantity + quantity) * item.price }
          : item
      ));
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        quantity,
        price: product.price,
        subtotal: quantity * product.price
      }]);
    }
  };

  const removeFromCart = (productId: number) => {
    setCart(cart.filter(item => item.product_id !== productId));
  };

  const total = cart.reduce((sum, item) => sum + item.subtotal, 0);

  // Web Serial API for Scale Integration
  const connectScale = async () => {
    if (!('serial' in navigator)) {
      alert('Tu navegador no soporta la API Serial. Usa Chrome o Edge.');
      return;
    }

    try {
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: 9600 });
      setIsReadingScale(true);

      const reader = port.readable.getReader();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        // This is a simplified parser. Real scales send specific protocols like MT-SICS or NCI.
        const text = new TextDecoder().decode(value);
        const match = text.match(/(\d+\.\d+)/);
        if (match) {
          setWeight(parseFloat(match[1]));
        }
      }
    } catch (err) {
      console.error('Error con la balanza:', err);
      setIsReadingScale(false);
    }
  };

  const handleScaleProduct = (product: Product) => {
    if (product.unit_type === 'weight') {
      setSelectedProductForScale(product);
      // In a real demo, we might mock the weight if no scale is connected
      if (!isReadingScale) {
        setWeight(Math.random() * 2); // Mock weight for demo
      }
    } else {
      addToCart(product, 1);
    }
  };

  const confirmWeight = () => {
    if (selectedProductForScale && weight > 0) {
      addToCart(selectedProductForScale, weight);
      setSelectedProductForScale(null);
      setWeight(0);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    const response = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: selectedCustomer?.id,
        total,
        items: cart
      })
    });

    if (response.ok) {
      alert('Venta realizada con éxito');
      setCart([]);
      setSelectedCustomer(null);
      // Refresh products to show updated stock
      fetch('/api/products').then(res => res.json()).then(setProducts);
    }
  };

  return (
    <div className="flex h-full gap-4 p-4 bg-stone-100">
      {/* Left Side: Product Search & Selection */}
      <div className="flex flex-col flex-1 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar por nombre o código..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border-none shadow-sm focus:ring-2 focus:ring-emerald-500 bg-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 overflow-y-auto max-h-[calc(100vh-200px)]">
          {filteredProducts.map(product => (
            <button
              key={product.id}
              onClick={() => handleScaleProduct(product)}
              className="flex flex-col p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition-all text-left group"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-mono text-stone-400 uppercase">{product.code}</span>
                {product.stock <= product.min_stock && (
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                )}
              </div>
              <h3 className="font-medium text-stone-800 mb-1 line-clamp-2">{product.name}</h3>
              <div className="mt-auto flex justify-between items-center">
                <span className="text-emerald-600 font-bold">${product.price.toFixed(2)}</span>
                <span className="text-[10px] text-stone-400 uppercase">
                  {product.unit_type === 'weight' ? 'por kg' : 'por unidad'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right Side: Cart & Checkout */}
      <div className="w-96 flex flex-col gap-4 bg-white rounded-2xl shadow-lg border border-stone-200 overflow-hidden">
        <div className="p-4 border-bottom border-stone-100 bg-stone-50 flex justify-between items-center">
          <h2 className="font-bold text-stone-800 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" /> Venta Actual
          </h2>
          <button 
            onClick={connectScale}
            className={cn(
              "p-2 rounded-lg transition-colors",
              isReadingScale ? "bg-emerald-100 text-emerald-600" : "bg-stone-200 text-stone-500 hover:bg-stone-300"
            )}
            title="Conectar Balanza"
          >
            <Scale className="w-5 h-5" />
          </button>
        </div>

        {/* Customer Selection */}
        <div className="px-4 py-2 border-b border-stone-100">
          <div className="flex items-center gap-2 text-sm text-stone-600 mb-2">
            <User className="w-4 h-4" /> Cliente
          </div>
          <select 
            className="w-full p-2 rounded-lg bg-stone-50 border-none text-sm"
            value={selectedCustomer?.id || ''}
            onChange={(e) => setSelectedCustomer(customers.find(c => c.id === parseInt(e.target.value)) || null)}
          >
            <option value="">Cliente General</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-stone-400 opacity-50">
              <Package className="w-12 h-12 mb-2" />
              <p>Carrito vacío</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product_id} className="flex justify-between items-center group">
                <div className="flex-1">
                  <h4 className="text-sm font-medium text-stone-800">{item.name}</h4>
                  <div className="text-xs text-stone-500">
                    {item.quantity.toFixed(3)} x ${item.price.toFixed(2)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-stone-800">${item.subtotal.toFixed(2)}</span>
                  <button 
                    onClick={() => removeFromCart(item.product_id)}
                    className="p-1 text-stone-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals & Checkout */}
        <div className="p-4 bg-stone-50 border-t border-stone-100 space-y-4">
          <div className="flex justify-between items-center text-lg">
            <span className="text-stone-600 font-medium">Total</span>
            <span className="text-2xl font-black text-emerald-600">${total.toFixed(2)}</span>
          </div>
          
          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || !isCashSessionOpen}
            className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-200"
          >
            <CreditCard className="w-5 h-5" /> 
            {!isCashSessionOpen ? 'Abrir Caja para Vender' : 'Finalizar Venta'}
          </button>
        </div>
      </div>

      {/* Scale Modal */}
      {selectedProductForScale && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-3xl shadow-2xl w-96 text-center">
            <Scale className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-stone-800 mb-2">Pesaje de Producto</h2>
            <p className="text-stone-500 mb-6">{selectedProductForScale.name}</p>
            
            <div className="bg-stone-100 p-6 rounded-2xl mb-6">
              <div className="text-4xl font-black text-stone-800 mb-1">
                {weight.toFixed(3)} <span className="text-xl font-normal text-stone-400">kg</span>
              </div>
              <div className="text-emerald-600 font-bold">
                Total: ${(weight * selectedProductForScale.price).toFixed(2)}
              </div>
            </div>

            <div className="flex gap-3">
              <button 
                onClick={() => setSelectedProductForScale(null)}
                className="flex-1 py-3 bg-stone-200 text-stone-600 rounded-xl font-bold hover:bg-stone-300"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmWeight}
                className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700"
              >
                Agregar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
