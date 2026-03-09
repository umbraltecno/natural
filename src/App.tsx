import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  Truck, 
  BarChart3, 
  Settings as SettingsIcon,
  Leaf,
  LogOut,
  Tag,
  Printer,
  ShoppingBag,
  Wallet
} from 'lucide-react';
import POS from './components/POS';
import Inventory from './components/Inventory';
import Analytics from './components/Analytics';
import Suppliers from './components/Suppliers';
import Categories from './components/Categories';
import LabelDesigner from './components/LabelDesigner';
import Customers from './components/Customers';
import PurchaseOrders from './components/PurchaseOrders';
import CashControl from './components/CashControl';
import Settings from './components/Settings';
import { cn } from './lib/utils';

type Module = 'pos' | 'inventory' | 'categories' | 'customers' | 'suppliers' | 'analytics' | 'labels' | 'purchases' | 'cash' | 'settings';

export default function App() {
  const [activeModule, setActiveModule] = useState<Module>('pos');

  const menuItems = [
    { id: 'pos', label: 'Punto de Venta', icon: ShoppingCart },
    { id: 'cash', label: 'Caja', icon: Wallet },
    { id: 'inventory', label: 'Inventario', icon: Package },
    { id: 'categories', label: 'Categorías', icon: Tag },
    { id: 'customers', label: 'Clientes', icon: Users },
    { id: 'suppliers', label: 'Proveedores', icon: Truck },
    { id: 'purchases', label: 'Órdenes de Compra', icon: ShoppingBag },
    { id: 'labels', label: 'Etiquetado', icon: Printer },
    { id: 'analytics', label: 'Reportes', icon: BarChart3 },
    { id: 'settings', label: 'Configuración', icon: SettingsIcon },
  ];

  return (
    <div className="flex h-screen bg-stone-100 font-sans text-stone-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-stone-200 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-200">
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tight leading-none">Natura</h1>
            <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">Store Manager</span>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveModule(item.id as Module)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
                activeModule === item.id 
                  ? "bg-emerald-50 text-emerald-700 shadow-sm" 
                  : "text-stone-500 hover:bg-stone-50 hover:text-stone-800"
              )}
            >
              <item.icon className={cn("w-5 h-5", activeModule === item.id ? "text-emerald-600" : "text-stone-400")} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-stone-100">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-stone-400 hover:bg-red-50 hover:text-red-600 transition-all">
            <LogOut className="w-5 h-5" />
            Cerrar Sesión
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {/* Header */}
        <header className="h-16 bg-white border-b border-stone-200 px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="font-bold text-stone-800 capitalize">{activeModule}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm font-bold text-stone-800">Cajero Principal</div>
              <div className="text-[10px] font-bold text-stone-400 uppercase">Turno Mañana</div>
            </div>
            <div className="w-10 h-10 bg-stone-200 rounded-full border-2 border-white shadow-sm overflow-hidden">
              <img src="https://picsum.photos/seed/user/100/100" alt="User" referrerPolicy="no-referrer" />
            </div>
          </div>
        </header>

        {/* Module Content */}
        <div className="flex-1 overflow-y-auto">
          {activeModule === 'pos' && <POS />}
          {activeModule === 'inventory' && <Inventory />}
          {activeModule === 'analytics' && <Analytics />}
          {activeModule === 'suppliers' && <Suppliers />}
          {activeModule === 'categories' && <Categories />}
          {activeModule === 'labels' && <LabelDesigner />}
          {activeModule === 'customers' && <Customers />}
          {activeModule === 'purchases' && <PurchaseOrders />}
          {activeModule === 'cash' && <CashControl />}
          {activeModule === 'settings' && <Settings />}
        </div>
      </main>
    </div>
  );
}
