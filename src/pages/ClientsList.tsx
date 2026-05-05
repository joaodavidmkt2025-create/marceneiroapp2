import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { listDocuments, createDocument, updateDocument, deleteDocument, addDocument } from '../lib/db';
import { Client } from '../types';
import { Plus, Edit2, Trash2, Search, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';
import useDebounce from '../hooks/useDebounce';

export default function ClientsList() {
  const { user } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Client>>({
    name: '', phone: '', whatsapp: '', email: '', document: '', address: '', city: '', state: '', notes: '', status: 'Ativo'
  });

  const loadData = async () => {
    if (!user) return;
    const data = await listDocuments(`users/${user.uid}/clients`);
    if (data) setClients(data as Client[]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const filteredClients = useMemo(() => {
    return clients.filter(c => {
      const term = debouncedSearch.toLowerCase();
      return c.name.toLowerCase().includes(term) || 
             (c.phone && c.phone.includes(term)) || 
             (c.document && c.document.includes(term));
    });
  }, [clients, debouncedSearch]);

  const handleOpenModal = (client?: Client) => {
    if (client) {
      setEditingId(client.id!);
      setFormData(client);
    } else {
      setEditingId(null);
      setFormData({ name: '', phone: '', whatsapp: '', email: '', document: '', address: '', city: '', state: '', notes: '', status: 'Ativo' });
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = Date.now();
    if (editingId) {
      await updateDocument(`users/${user.uid}/clients`, editingId, { ...formData, updatedAt: now });
    } else {
      await addDocument(`users/${user.uid}/clients`, { ...formData, createdAt: now, updatedAt: now });
    }
    setShowModal(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!user || !window.confirm('Tem certeza que deseja excluir ESTE CLIENTE? Ele perderá todos os vínculos com orçamentos futuros.')) return;
    await deleteDocument(`users/${user.uid}/clients`, id);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Clientes</h1>
          <p className="text-[var(--color-text-sec)]">Gerencie seus clientes e veja o histórico de orçamentos.</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium py-2 px-4 rounded-md transition-colors whitespace-nowrap">
          <Plus size={20} /> Novo Cliente
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input type="text" placeholder="Buscar cliente por nome, telefone..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-[var(--color-card-bg)] border border-gray-700 rounded-md text-white focus:border-[var(--color-neon)] outline-none" />
      </div>

      {loading ? (
        <div className="text-gray-400">Carregando...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClients.map(client => (
            <div key={client.id} className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg p-5 flex flex-col">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-white line-clamp-1" title={client.name}>{client.name}</h3>
                <span className={`px-2 py-0.5 rounded text-xs whitespace-nowrap ${client.status === 'Ativo' ? 'bg-[var(--color-success)]/20 text-[var(--color-success)]' : 'bg-gray-600 text-gray-300'}`}>
                  {client.status}
                </span>
              </div>
              
              <div className="text-sm text-gray-400 space-y-1 mb-4 flex-1">
                {client.phone && <p>📞 {client.phone}</p>}
                {client.whatsapp && <p>💬 {client.whatsapp} (WhatsApp)</p>}
                {client.city && <p>📍 {client.city} {client.state ? `- ${client.state}` : ''}</p>}
                {!client.phone && !client.whatsapp && !client.city && <p className="italic text-gray-500">Sem contato cadastrado principal</p>}
              </div>
              
              <div className="pt-4 border-t border-gray-700 flex justify-between items-center mt-auto">
                <div className="flex gap-2">
                  <button onClick={() => handleOpenModal(client)} className="p-2 text-blue-400 hover:bg-blue-400/10 rounded transition-colors" title="Editar">
                    <Edit2 size={18} />
                  </button>
                  <button onClick={() => handleDelete(client.id!)} className="p-2 text-[var(--color-alert)] hover:bg-[var(--color-alert)]/10 rounded transition-colors" title="Excluir">
                    <Trash2 size={18} />
                  </button>
                </div>
                {/* We can route to a new quote with this client ID */}
                <Link to={`/quotes/new?client=${client.id}`} className="flex items-center gap-1 text-sm text-[var(--color-neon)] hover:underline border border-[var(--color-neon)] px-3 py-1.5 rounded">
                  <FileText size={16} /> Orçamento
                </Link>
              </div>
            </div>
          ))}
          {filteredClients.length === 0 && (
            <div className="col-span-full py-10 text-center text-gray-400 border border-dashed border-gray-700 rounded-lg">
              Nenhum cliente encontrado.
            </div>
          )}
        </div>
      )}

      {/* Modal for Client */}
       {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-xl font-bold text-white mb-4">{editingId ? 'Editar Cliente' : 'Novo Cliente'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-300">Nome completo / Empresa *</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Telefone</label>
                  <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">WhatsApp</label>
                  <input type="text" value={formData.whatsapp} onChange={e => setFormData({...formData, whatsapp: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Documento (CPF/CNPJ)</label>
                  <input type="text" value={formData.document} onChange={e => setFormData({...formData, document: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">E-mail</label>
                  <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                
                <div className="md:col-span-2 mt-2">
                  <h3 className="text-sm font-semibold text-[var(--color-neon)] border-b border-gray-700 pb-1 mb-3">Endereço</h3>
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-300">Rua, Número, Bairro</label>
                  <input type="text" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Cidade</label>
                  <input type="text" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Estado (UF)</label>
                  <input type="text" maxLength={2} value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none uppercase" />
                </div>

                <div className="md:col-span-2 mt-2">
                  <label className="block text-sm font-medium text-gray-300">Observações adicionais</label>
                  <textarea rows={2} value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
              </div>
              
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-700 mt-6">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border border-gray-600 rounded-md text-white hover:bg-gray-700">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium rounded-md">Salvar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
