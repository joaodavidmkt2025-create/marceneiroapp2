import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { listDocuments, deleteDocument } from '../lib/db';
import { Quote } from '../types';
import { Plus, Search, Edit2, FileText, Trash2, Copy, Send } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatCurrency } from '../utils/calculations';
import { format } from 'date-fns';
import useDebounce from '../hooks/useDebounce';

export default function QuotesList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');

  const loadData = async () => {
    if (!user) return;
    const data = await listDocuments(`users/${user.uid}/quotes`);
    if (data) {
      // Sort by descending quoteNumber
      const sorted = (data as Quote[]).sort((a, b) => b.quoteNumber - a.quoteNumber);
      setQuotes(sorted);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const filteredQuotes = useMemo(() => {
    return quotes.filter(q => {
      const term = debouncedSearch.toLowerCase();
      const matchSearch = q.clientName.toLowerCase().includes(term) || q.projectName.toLowerCase().includes(term) || q.quoteNumber.toString().includes(term);
      const matchStatus = statusFilter ? q.status === statusFilter : true;
      return matchSearch && matchStatus;
    });
  }, [quotes, debouncedSearch, statusFilter]);

  const handleDelete = async (id: string) => {
    if (!user || !window.confirm('Tem certeza que deseja excluir ESTE ORÇAMENTO eternamente?')) return;
    await deleteDocument(`users/${user.uid}/quotes`, id);
    loadData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Rascunho': return 'bg-gray-600 text-gray-200';
      case 'Enviado': return 'bg-blue-500/20 text-blue-400';
      case 'Em negociação': return 'bg-[var(--color-warning)]/20 text-[var(--color-warning)]';
      case 'Aprovado': return 'bg-[var(--color-success)]/20 text-[var(--color-success)]';
      case 'Recusado':
      case 'Cancelado': return 'bg-[var(--color-alert)]/20 text-[var(--color-alert)]';
      default: return 'bg-gray-600 text-white';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Orçamentos</h1>
          <p className="text-[var(--color-text-sec)]">Gerencie, crie e envie projetos para seus clientes.</p>
        </div>
        <Link to="/quotes/new" className="flex items-center gap-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium py-2 px-4 rounded-md transition-colors whitespace-nowrap w-fit">
          <Plus size={20} /> Novo Orçamento
        </Link>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input type="text" placeholder="Buscar por número, cliente ou projeto..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-[var(--color-card-bg)] border border-gray-700 rounded-md text-white focus:border-[var(--color-neon)] outline-none" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="md:w-64 py-2 px-3 bg-[var(--color-card-bg)] border border-gray-700 rounded-md text-white focus:border-[var(--color-neon)] outline-none">
          <option value="">Todos os status</option>
          <option value="Rascunho">Rascunho</option>
          <option value="Enviado">Enviado</option>
          <option value="Em negociação">Em negociação</option>
          <option value="Aprovado">Aprovado</option>
          <option value="Recusado">Recusado</option>
          <option value="Cancelado">Cancelado</option>
        </select>
      </div>

      {loading ? (
        <div className="text-gray-400">Carregando...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredQuotes.map(quote => (
            <div key={quote.id} className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-gray-500 transition-colors">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-[var(--color-neon)] font-mono font-bold text-lg">#{quote.quoteNumber.toString().padStart(4, '0')}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${getStatusColor(quote.status)}`}>
                    {quote.status}
                  </span>
                  <span className="text-gray-400 text-sm ml-auto md:ml-0">{format(quote.date, 'dd/MM/yyyy')}</span>
                </div>
                <h3 className="font-bold text-xl text-white">{quote.clientName}</h3>
                <p className="text-[var(--color-text-sec)]">{quote.projectName}</p>
              </div>

              <div className="flex flex-col md:items-end justify-center md:px-6">
                <span className="text-sm text-gray-400">Valor Final</span>
                <span className="text-2xl font-bold text-white">{formatCurrency(quote.finalValue)}</span>
              </div>

              <div className="pt-4 mt-2 border-t border-gray-700 md:pt-0 md:mt-0 md:border-t-0 md:border-l md:pl-6 flex gap-2 justify-end self-end md:self-center">
                <button onClick={() => {}} className="p-2 text-gray-400 hover:text-white bg-gray-800 rounded transition-colors" title="PDF">
                  <FileText size={18} />
                </button>
                <button onClick={() => navigate(`/quotes/${quote.id}`)} className="p-2 text-blue-400 hover:bg-blue-400/10 bg-gray-800 rounded transition-colors" title="Editar">
                  <Edit2 size={18} />
                </button>
                <button onClick={() => handleDelete(quote.id!)} className="p-2 text-[var(--color-alert)] hover:bg-[var(--color-alert)]/10 bg-gray-800 rounded transition-colors" title="Excluir">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          
          {filteredQuotes.length === 0 && (
            <div className="py-10 text-center text-gray-400 border border-dashed border-gray-700 rounded-lg">
              Nenhum orçamento encontrado. Use o botão acima para criar o primeiro!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
