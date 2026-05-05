import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { listDocuments, updateDocument } from '../lib/db';
import { Quote } from '../types';
import { Search, MapPin, Handshake, CheckCircle } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';
import { Link } from 'react-router-dom';

export default function Negotiations() {
  const { user } = useAuth();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    if (!user) return;
    const data = await listDocuments(`users/${user.uid}/quotes`);
    if (data) {
      // Only show quotes that are actively in negotiation or recently approved/refused
      const relevant = (data as Quote[]).filter(q => ['Enviado', 'Em negociação', 'Aprovado'].includes(q.status));
      setQuotes(relevant.sort((a, b) => b.updatedAt - a.updatedAt));
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const updateStatus = async (quote: Quote, newStatus: string) => {
    if (!user) return;
    await updateDocument(`users/${user.uid}/quotes`, quote.id!, { 
       status: newStatus,
       updatedAt: Date.now()
    });
    loadData();
  };

  const filtered = quotes.filter(q => q.clientName.toLowerCase().includes(search.toLowerCase()) || q.projectName.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Negociações Abertas</h1>
        <p className="text-[var(--color-text-sec)]">Acompanhe e avance os orçamentos que você já enviou.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input type="text" placeholder="Buscar por cliente ou projeto..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-[var(--color-card-bg)] border border-gray-700 rounded-md text-white focus:border-[var(--color-neon)] outline-none" />
      </div>

      {loading ? (
        <div className="text-gray-400">Carregando...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(q => (
            <div key={q.id} className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg p-5 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg text-white">{q.clientName}</h3>
                  <p className="text-sm text-[var(--color-neon)] font-mono">#{q.quoteNumber.toString().padStart(4, '0')} - {q.projectName}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-xs whitespace-nowrap ${q.status === 'Aprovado' ? 'bg-[var(--color-success)]/20 text-[var(--color-success)]' : 'bg-blue-500/20 text-blue-400'}`}>
                  {q.status}
                </span>
              </div>
              
              <div className="bg-[var(--color-background-main)] p-3 rounded border border-gray-700 flex justify-between items-center mb-4">
                <span className="text-sm text-gray-400">Valor Final:</span>
                <span className="font-bold text-white text-lg">{formatCurrency(q.finalValue)}</span>
              </div>
              
              <div className="flex gap-2 mt-auto">
                {q.status !== 'Aprovado' && (
                  <>
                    <button onClick={() => updateStatus(q, 'Em negociação')} className="flex-1 text-xs py-2 bg-[var(--color-button-gray)] hover:bg-gray-500 text-white rounded transition-colors text-center">
                      Em negociação
                    </button>
                    <button onClick={() => updateStatus(q, 'Aprovado')} className="flex-1 text-xs py-2 bg-[var(--color-neon)] text-black hover:bg-[#8AE515] font-bold rounded transition-colors text-center flex items-center justify-center gap-1">
                      <CheckCircle size={14} /> Fechar
                    </button>
                  </>
                )}
                {q.status === 'Aprovado' && (
                   <span className="w-full text-center text-sm py-2 text-[var(--color-success)] font-medium">✨ Projeto Fechado</span>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full py-10 text-center text-gray-400 border border-dashed border-gray-700 rounded-lg">
              Nenhuma negociação em andamento. Envie um orçamento para começar!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
