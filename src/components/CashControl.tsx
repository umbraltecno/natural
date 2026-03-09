import React, { useState, useEffect } from 'react';
import { Wallet, Plus, Minus, History, Lock, Unlock, AlertCircle, TrendingUp, TrendingDown, Clock, DollarSign, FileText } from 'lucide-react';
import { cn } from '../lib/utils';

interface CashTransaction {
  id: number;
  type: 'income' | 'expense' | 'initial';
  amount: number;
  description: string;
  date: string;
}

interface CashSession {
  id: number;
  opening_date: string;
  closing_date: string | null;
  opening_balance: number;
  closing_balance: number | null;
  expected_balance: number | null;
  status: 'open' | 'closed';
  transactions: CashTransaction[];
}

export default function CashControl() {
  const [currentSession, setCurrentSession] = useState<CashSession | null>(null);
  const [history, setHistory] = useState<CashSession[]>([]);
  const [isOpening, setIsOpening] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isAddingTransaction, setIsAddingTransaction] = useState(false);
  
  // Form States
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [closingBalance, setClosingBalance] = useState<number>(0);
  const [transactionData, setTransactionData] = useState({
    type: 'expense' as 'income' | 'expense',
    amount: 0,
    description: ''
  });

  const fetchData = async () => {
    try {
      const [currRes, histRes] = await Promise.all([
        fetch('/api/cash/current'),
        fetch('/api/cash/history')
      ]);
      
      if (currRes.ok) {
        const contentType = currRes.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await currRes.json();
          setCurrentSession(data);
        }
      }
      
      if (histRes.ok) {
        const contentType = histRes.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const data = await histRes.json();
          setHistory(data);
        }
      }
    } catch (err) {
      console.error('Error fetching cash data:', err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const balance = openingBalance || 0;
    
    try {
      const response = await fetch('/api/cash/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opening_balance: balance })
      });
      
      const contentType = response.headers.get('content-type');
      let result;
      if (contentType && contentType.includes('application/json')) {
        result = await response.json();
      } else {
        const text = await response.text();
        throw new Error(`Respuesta no válida del servidor (${response.status}): ${text.substring(0, 100)}`);
      }
      
      if (response.ok) {
        setIsOpening(false);
        setOpeningBalance(0);
        await fetchData();
      } else {
        alert('Error al abrir caja: ' + (result.error || result.message || 'Error desconocido'));
      }
    } catch (err) {
      alert('Error de conexión al abrir caja');
      console.error(err);
    }
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSession) return;
    const response = await fetch('/api/cash/transaction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: currentSession.id,
        ...transactionData
      })
    });
    if (response.ok) {
      setIsAddingTransaction(false);
      setTransactionData({ type: 'expense', amount: 0, description: '' });
      fetchData();
    }
  };

  const handleCloseSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentSession) return;
    
    const expected = currentSession.transactions.reduce((sum, t) => {
      if (t.type === 'expense') return sum - t.amount;
      return sum + t.amount;
    }, 0);

    const response = await fetch('/api/cash/close', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        session_id: currentSession.id,
        closing_balance: closingBalance,
        expected_balance: expected
      })
    });
    if (response.ok) {
      setIsClosing(false);
      fetchData();
    }
  };

  const calculateExpected = () => {
    if (!currentSession) return 0;
    return currentSession.transactions.reduce((sum, t) => {
      if (t.type === 'expense') return sum - t.amount;
      return sum + t.amount;
    }, 0);
  };

  return (
    <div className="p-6 space-y-6 bg-stone-50 min-h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Control de Caja</h1>
          <p className="text-stone-500">Gestión de ingresos, egresos y arqueo diario</p>
        </div>
        {!currentSession ? (
          <button 
            onClick={() => setIsOpening(true)}
            className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
          >
            <Unlock className="w-5 h-5" /> Abrir Caja
          </button>
        ) : (
          <div className="flex gap-3">
            <button 
              onClick={() => setIsAddingTransaction(true)}
              className="bg-stone-800 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-stone-900 transition-all shadow-lg shadow-stone-100"
            >
              <Plus className="w-5 h-5" /> Registrar Movimiento
            </button>
            <button 
              onClick={() => setIsClosing(true)}
              className="bg-red-600 text-white px-4 py-2 rounded-xl font-bold flex items-center gap-2 hover:bg-red-700 transition-all shadow-lg shadow-red-100"
            >
              <Lock className="w-5 h-5" /> Cerrar Caja
            </button>
          </div>
        )}
      </div>

      {currentSession ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Summary Cards */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-stone-100">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl">
                  <Wallet className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold text-stone-400 uppercase">Saldo Esperado</div>
                  <div className="text-3xl font-black text-stone-800">${calculateExpected().toFixed(2)}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-stone-50">
                <div>
                  <div className="text-[10px] font-bold text-stone-400 uppercase">Apertura</div>
                  <div className="font-bold text-stone-600">${currentSession.opening_balance.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-stone-400 uppercase">Ventas/Ingresos</div>
                  <div className="font-bold text-emerald-600">
                    +${currentSession.transactions
                      .filter(t => t.type === 'income')
                      .reduce((sum, t) => sum + t.amount, 0)
                      .toFixed(2)}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[10px] font-bold text-stone-400 uppercase">Gastos/Egresos</div>
                  <div className="font-bold text-red-500">
                    -${currentSession.transactions
                      .filter(t => t.type === 'expense')
                      .reduce((sum, t) => sum + t.amount, 0)
                      .toFixed(2)}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-stone-800 p-6 rounded-3xl text-white shadow-xl">
              <div className="flex items-center gap-2 mb-4 opacity-60">
                <Clock className="w-4 h-4" />
                <span className="text-xs font-bold uppercase">Sesión Actual</span>
              </div>
              <div className="space-y-1">
                <div className="text-sm font-medium">Iniciada el:</div>
                <div className="text-lg font-bold">{new Date(currentSession.opening_date).toLocaleString()}</div>
              </div>
              <div className="mt-6 p-4 bg-white/10 rounded-2xl flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-emerald-400" />
                <p className="text-xs opacity-80 leading-relaxed">
                  Recuerda registrar todos los gastos de caja chica para que el arqueo final sea exacto.
                </p>
              </div>
            </div>
          </div>

          {/* Transactions List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-sm border border-stone-100 overflow-hidden">
              <div className="p-6 border-b border-stone-50 flex justify-between items-center">
                <h2 className="font-bold text-stone-800 flex items-center gap-2">
                  <History className="w-5 h-5 text-stone-400" /> Movimientos de Hoy
                </h2>
              </div>
              <div className="overflow-y-auto max-h-[600px]">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-stone-50/50 text-[10px] font-bold text-stone-400 uppercase">
                      <th className="p-4">Hora</th>
                      <th className="p-4">Descripción</th>
                      <th className="p-4 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                    {currentSession.transactions.map(t => (
                      <tr key={t.id} className="hover:bg-stone-50/50 transition-colors">
                        <td className="p-4 text-xs text-stone-400">
                          {new Date(t.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "p-2 rounded-lg",
                              t.type === 'income' ? "bg-emerald-50 text-emerald-600" : 
                              t.type === 'expense' ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                            )}>
                              {t.type === 'income' ? <TrendingUp className="w-4 h-4" /> : 
                               t.type === 'expense' ? <TrendingDown className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </div>
                            <span className="text-sm font-medium text-stone-700">{t.description}</span>
                          </div>
                        </td>
                        <td className={cn(
                          "p-4 text-right font-bold",
                          t.type === 'income' ? "text-emerald-600" : 
                          t.type === 'expense' ? "text-red-600" : "text-blue-600"
                        )}>
                          {t.type === 'expense' ? '-' : '+'}${t.amount.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 rounded-3xl shadow-sm border border-stone-100 text-center max-w-2xl mx-auto">
          <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="w-10 h-10 text-stone-400" />
          </div>
          <h2 className="text-2xl font-bold text-stone-800 mb-2">Caja Cerrada</h2>
          <p className="text-stone-500 mb-8">Para comenzar a registrar ventas y movimientos, debes realizar la apertura de caja con el saldo inicial.</p>
          <button 
            onClick={() => setIsOpening(true)}
            className="bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100"
          >
            Realizar Apertura de Caja
          </button>
        </div>
      )}

      {/* History Table */}
      <div className="mt-12">
        <h2 className="text-xl font-bold text-stone-800 mb-6 flex items-center gap-2">
          <History className="w-6 h-6 text-stone-400" /> Historial de Cierres
        </h2>
        <div className="bg-white rounded-3xl shadow-sm border border-stone-100 overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-stone-50 text-[10px] font-bold text-stone-400 uppercase">
                <th className="p-4">Fecha Apertura</th>
                <th className="p-4">Fecha Cierre</th>
                <th className="p-4 text-right">Apertura</th>
                <th className="p-4 text-right">Esperado</th>
                <th className="p-4 text-right">Real</th>
                <th className="p-4 text-right">Diferencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {history.map(h => (
                <tr key={h.id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="p-4 text-sm text-stone-600">{new Date(h.opening_date).toLocaleDateString()}</td>
                  <td className="p-4 text-sm text-stone-600">{h.closing_date ? new Date(h.closing_date).toLocaleDateString() : 'En curso'}</td>
                  <td className="p-4 text-sm text-right font-medium">${h.opening_balance.toFixed(2)}</td>
                  <td className="p-4 text-sm text-right font-medium">${h.expected_balance?.toFixed(2) || '-'}</td>
                  <td className="p-4 text-sm text-right font-bold text-stone-800">${h.closing_balance?.toFixed(2) || '-'}</td>
                  <td className={cn(
                    "p-4 text-sm text-right font-bold",
                    (h.closing_balance || 0) - (h.expected_balance || 0) >= 0 ? "text-emerald-600" : "text-red-600"
                  )}>
                    {h.closing_balance ? `$${(h.closing_balance - (h.expected_balance || 0)).toFixed(2)}` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Opening Modal */}
      {isOpening && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 bg-emerald-600 text-white">
              <h2 className="text-xl font-bold">Apertura de Caja</h2>
              <p className="text-emerald-100 text-sm">Ingresa el saldo inicial disponible en efectivo.</p>
            </div>
            <form onSubmit={handleOpenSession} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500 uppercase">Saldo Inicial ($)</label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5" />
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full pl-10 p-3 rounded-xl bg-stone-100 border-none focus:ring-2 focus:ring-emerald-500 text-lg font-bold"
                    value={openingBalance || ''}
                    onChange={e => {
                      const val = parseFloat(e.target.value);
                      setOpeningBalance(isNaN(val) ? 0 : val);
                    }}
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsOpening(false)} className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-xl font-bold">Cancelar</button>
                <button type="submit" className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold shadow-lg shadow-emerald-100">Abrir Caja</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      {isAddingTransaction && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 bg-stone-800 text-white">
              <h2 className="text-xl font-bold">Registrar Movimiento</h2>
              <p className="text-stone-400 text-sm">Registra ingresos o egresos manuales de caja.</p>
            </div>
            <form onSubmit={handleAddTransaction} className="p-6 space-y-4">
              <div className="flex bg-stone-100 p-1 rounded-xl">
                <button 
                  type="button"
                  onClick={() => setTransactionData({ ...transactionData, type: 'expense' })}
                  className={cn("flex-1 py-2 rounded-lg text-xs font-bold transition-all", transactionData.type === 'expense' ? "bg-white text-red-600 shadow-sm" : "text-stone-500")}
                >
                  Egreso / Gasto
                </button>
                <button 
                  type="button"
                  onClick={() => setTransactionData({ ...transactionData, type: 'income' })}
                  className={cn("flex-1 py-2 rounded-lg text-xs font-bold transition-all", transactionData.type === 'income' ? "bg-white text-emerald-600 shadow-sm" : "text-stone-500")}
                >
                  Ingreso Extra
                </button>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500 uppercase">Monto ($)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  className="w-full p-3 rounded-xl bg-stone-100 border-none focus:ring-2 focus:ring-stone-500 font-bold"
                  value={transactionData.amount}
                  onChange={e => setTransactionData({ ...transactionData, amount: parseFloat(e.target.value) })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500 uppercase">Descripción / Motivo</label>
                <textarea
                  required
                  className="w-full p-3 rounded-xl bg-stone-100 border-none focus:ring-2 focus:ring-stone-500 text-sm"
                  rows={3}
                  placeholder="Ej: Pago de flete, compra de artículos de limpieza..."
                  value={transactionData.description}
                  onChange={e => setTransactionData({ ...transactionData, description: e.target.value })}
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsAddingTransaction(false)} className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-xl font-bold">Cancelar</button>
                <button type="submit" className="flex-1 py-3 bg-stone-800 text-white rounded-xl font-bold">Guardar Movimiento</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Closing Modal */}
      {isClosing && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 bg-red-600 text-white">
              <h2 className="text-xl font-bold">Cierre de Caja (Arqueo)</h2>
              <p className="text-red-100 text-sm">Cuenta el dinero físico y compáralo con el sistema.</p>
            </div>
            <form onSubmit={handleCloseSession} className="p-6 space-y-6">
              <div className="bg-stone-50 p-4 rounded-2xl flex justify-between items-center">
                <span className="text-sm text-stone-500 font-bold uppercase">Saldo en Sistema:</span>
                <span className="text-xl font-black text-stone-800">${calculateExpected().toFixed(2)}</span>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-500 uppercase">Efectivo Real en Caja ($)</label>
                <input
                  required
                  type="number"
                  step="0.01"
                  className="w-full p-3 rounded-xl bg-stone-100 border-none focus:ring-2 focus:ring-red-500 text-lg font-bold"
                  value={closingBalance}
                  onChange={e => setClosingBalance(parseFloat(e.target.value))}
                />
              </div>
              <div className={cn(
                "p-4 rounded-2xl flex justify-between items-center",
                closingBalance - calculateExpected() >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
              )}>
                <span className="text-xs font-bold uppercase">Diferencia:</span>
                <span className="font-black">${(closingBalance - calculateExpected()).toFixed(2)}</span>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsClosing(false)} className="flex-1 py-3 bg-stone-100 text-stone-600 rounded-xl font-bold">Cancelar</button>
                <button type="submit" className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold shadow-lg shadow-red-100">Confirmar Cierre</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
