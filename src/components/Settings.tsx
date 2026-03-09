import React, { useState, useEffect } from 'react';
import { Database, Cloud, CheckCircle2, XCircle, Copy, Terminal, ExternalLink, ShieldCheck, Plus } from 'lucide-react';

export default function Settings() {
  const [supabaseStatus, setSupabaseStatus] = useState<'checking' | 'connected' | 'error'>('checking');
  const [errorMsg, setErrorMsg] = useState('');

  const checkSupabase = async () => {
    setSupabaseStatus('checking');
    try {
      const res = await fetch('/api/supabase/health');
      const data = await res.json();
      if (data.status === 'connected') {
        setSupabaseStatus('connected');
      } else {
        setSupabaseStatus('error');
        setErrorMsg(`${data.message}${data.hint ? ` - ${data.hint}` : ''}${data.code ? ` (Code: ${data.code})` : ''}`);
      }
    } catch (err) {
      setSupabaseStatus('error');
      setErrorMsg('No se pudo contactar con el servidor');
    }
  };

  useEffect(() => {
    checkSupabase();
  }, []);

  const [isSeeding, setIsSeeding] = useState(false);

  const seedSupabase = async () => {
    if (!confirm('¿Deseas insertar registros de ejemplo en Supabase? Esto requiere que ya hayas ejecutado el script SQL.')) return;
    
    setIsSeeding(true);
    try {
      const response = await fetch('/api/supabase/seed', { method: 'POST' });
      const result = await response.json();
      if (result.success) {
        alert('Registros de ejemplo insertados correctamente');
        checkSupabase();
      } else {
        alert('Error al insertar registros: ' + result.message);
      }
    } catch (err) {
      alert('Error de conexión al intentar poblar la base de datos');
    } finally {
      setIsSeeding(false);
    }
  };

  const sqlMigration = `-- Estructura SQL para Supabase (PostgreSQL)

-- Categorías
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL
);

-- Proveedores
CREATE TABLE suppliers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT,
  email TEXT
);

-- Productos
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE,
  name TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  cost DECIMAL(10,2) DEFAULT 0,
  unit_type TEXT CHECK(unit_type IN ('unit', 'weight')) NOT NULL,
  stock DECIMAL(10,2) DEFAULT 0,
  min_stock DECIMAL(10,2) DEFAULT 0,
  category_id INTEGER REFERENCES categories(id),
  supplier_id INTEGER REFERENCES suppliers(id)
);

-- Clientes
CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  points INTEGER DEFAULT 0
);

-- Ventas
CREATE TABLE sales (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(id),
  total DECIMAL(10,2) NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Detalle de Ventas
CREATE TABLE sale_items (
  id SERIAL PRIMARY KEY,
  sale_id INTEGER REFERENCES sales(id),
  product_id INTEGER REFERENCES products(id),
  quantity DECIMAL(10,2) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL
);

-- Órdenes de Compra
CREATE TABLE purchases (
  id SERIAL PRIMARY KEY,
  supplier_id INTEGER REFERENCES suppliers(id),
  total DECIMAL(10,2) NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Detalle de Compras
CREATE TABLE purchase_items (
  id SERIAL PRIMARY KEY,
  purchase_id INTEGER REFERENCES purchases(id),
  product_id INTEGER REFERENCES products(id),
  quantity DECIMAL(10,2) NOT NULL,
  cost DECIMAL(10,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL
);

-- Sesiones de Caja
CREATE TABLE cash_sessions (
  id SERIAL PRIMARY KEY,
  opening_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  closing_date TIMESTAMP WITH TIME ZONE,
  opening_balance DECIMAL(10,2) NOT NULL,
  closing_balance DECIMAL(10,2),
  expected_balance DECIMAL(10,2),
  status TEXT CHECK(status IN ('open', 'closed')) DEFAULT 'open'
);

-- Transacciones de Caja
CREATE TABLE cash_transactions (
  id SERIAL PRIMARY KEY,
  session_id INTEGER REFERENCES cash_sessions(id),
  type TEXT CHECK(type IN ('income', 'expense', 'initial')) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(sqlMigration);
    alert('SQL copiado al portapapeles');
  };

  return (
    <div className="p-6 space-y-6 bg-stone-50 min-h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Configuración del Sistema</h1>
          <p className="text-stone-500">Gestión de base de datos y conexiones externas</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Supabase Connection Status */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100 space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <Cloud className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-800">Conexión con Supabase</h2>
              <p className="text-sm text-stone-500">Sincronización en la nube activa</p>
            </div>
          </div>

          <div className={cn(
            "p-4 rounded-2xl border flex items-center justify-between",
            supabaseStatus === 'connected' ? "bg-emerald-50 border-emerald-100 text-emerald-700" :
            supabaseStatus === 'checking' ? "bg-stone-50 border-stone-100 text-stone-600" :
            "bg-red-50 border-red-100 text-red-700"
          )}>
            <div className="flex items-center gap-3">
              {supabaseStatus === 'connected' ? <CheckCircle2 className="w-5 h-5" /> :
               supabaseStatus === 'checking' ? <Terminal className="w-5 h-5 animate-pulse" /> :
               <XCircle className="w-5 h-5" />}
              <span className="font-bold">
                {supabaseStatus === 'connected' ? 'Conectado Correctamente' :
                 supabaseStatus === 'checking' ? 'Verificando Conexión...' :
                 'Error de Conexión'}
              </span>
            </div>
            <button 
              onClick={checkSupabase}
              className="text-xs font-bold uppercase hover:underline"
            >
              Reintentar
            </button>
          </div>

          {supabaseStatus === 'error' && (
            <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-sm">
              <p className="font-bold mb-1">Detalle del error:</p>
              <p className="opacity-80">{errorMsg}</p>
              <p className="mt-2 text-xs">Asegúrate de haber ejecutado el script SQL en el editor de Supabase.</p>
            </div>
          )}

          <div className="space-y-4 pt-4">
            <div className="flex items-center gap-2 text-sm text-stone-600">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>URL: <code className="bg-stone-100 px-1 rounded">ttajycasjpjupdpgeadi.supabase.co</code></span>
            </div>
            <div className="flex items-center gap-2 text-sm text-stone-600">
              <Database className="w-4 h-4 text-blue-500" />
              <span>Proyecto: <code className="bg-stone-100 px-1 rounded">ttajycasjpjupdpgeadi</code></span>
            </div>
            <button 
              onClick={seedSupabase}
              disabled={isSeeding || supabaseStatus !== 'connected'}
              className="w-full mt-4 py-3 bg-emerald-50 text-emerald-700 rounded-xl font-bold border border-emerald-100 hover:bg-emerald-100 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> {isSeeding ? 'Insertando...' : 'Insertar Registros de Ejemplo'}
            </button>
          </div>
        </div>

        {/* Migration Guide */}
        <div className="bg-stone-900 p-6 rounded-3xl text-white shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/10 rounded-xl">
                <Terminal className="w-5 h-5 text-blue-400" />
              </div>
              <h2 className="font-bold">Migración SQL</h2>
            </div>
            <button 
              onClick={copyToClipboard}
              className="flex items-center gap-2 text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition-all"
            >
              <Copy className="w-4 h-4" /> Copiar Script
            </button>
          </div>

          <p className="text-sm text-stone-400 leading-relaxed">
            Para que la aplicación funcione con Supabase, debes copiar el siguiente script y pegarlo en el 
            <span className="text-blue-400 font-bold"> SQL Editor</span> de tu panel de Supabase.
          </p>

          <div className="bg-black/50 p-4 rounded-2xl font-mono text-[10px] text-stone-300 overflow-x-auto max-h-[300px] border border-white/5">
            <pre>{sqlMigration}</pre>
          </div>

          <a 
            href="https://supabase.com/dashboard/project/ttajycasjpjupdpgeadi/sql" 
            target="_blank" 
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all"
          >
            Abrir SQL Editor en Supabase <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
