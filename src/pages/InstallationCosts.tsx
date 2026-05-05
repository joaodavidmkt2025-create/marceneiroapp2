import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { listDocuments, updateDocument, deleteDocument, addDocument } from '../lib/db';
import { InstallationCost } from '../types';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';

export default function InstallationCosts() {
  const { user } = useAuth();
  const [costs, setCosts] = useState<InstallationCost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<InstallationCost>>({
    name: '', type: 'Diária de montador', value: 0, unit: 'Por dia', notes: '', active: true
  });

  const loadData = async () => {
    if (!user) return;
    const data = await listDocuments(`users/${user.uid}/installationCosts`);
    if (data) setCosts(data as InstallationCost[]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const types = ['Diária de montador', 'Ajudante', 'Deslocamento', 'Frete', 'Alimentação', 'Hospedagem', 'Taxa fixa', 'Outro'];
  const units = ['Fixo', 'Por dia', 'Por km', 'Por hora', 'Por instalação'];

  const handleOpenModal = (cost?: InstallationCost) => {
    if (cost) {
      setEditingId(cost.id!);
      setFormData(cost);
    } else {
      setEditingId(null);
      setFormData({ name: '', type: 'Diária de montador', value: 0, unit: 'Por dia', notes: '', active: true });
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = Date.now();
    if (editingId) {
      await updateDocument(`users/${user.uid}/installationCosts`, editingId, { ...formData, updatedAt: now });
    } else {
      await addDocument(`users/${user.uid}/installationCosts`, { ...formData, createdAt: now, updatedAt: now });
    }
    setShowModal(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!user || !window.confirm('Excluir este custo base?')) return;
    await deleteDocument(`users/${user.uid}/installationCosts`, id);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Custos de Instalação e Serviços</h1>
          <p className="text-[var(--color-text-sec)]">Catálogo de custos extras e fretes comuns para orçamentos.</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium py-2 px-4 rounded-md transition-colors whitespace-nowrap">
          <Plus size={20} /> Novo Custo
        </button>
      </div>

      {loading ? (
        <div className="text-gray-400">Carregando...</div>
      ) : (
        <div className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-[var(--color-background-sec)] text-gray-400 uppercase font-medium">
              <tr>
                <th className="px-6 py-4">Nome do Custo</th>
                <th className="px-6 py-4">Tipo</th>
                <th className="px-6 py-4">Valor Base</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {costs.map(c => (
                <tr key={c.id} className="hover:bg-[var(--color-background-main)]">
                  <td className="px-6 py-4 font-medium text-white">{c.name}</td>
                  <td className="px-6 py-4">{c.type}</td>
                  <td className="px-6 py-4 text-white font-mono">{formatCurrency(c.value)} <span className="text-gray-500 text-xs font-sans">/ {c.unit}</span></td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs ${c.active ? 'bg-[var(--color-success)]/20 text-[var(--color-success)]' : 'bg-gray-600 text-gray-300'}`}>
                      {c.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right flex items-center justify-end gap-3">
                    <button onClick={() => handleOpenModal(c)} className="text-blue-400 hover:text-blue-300">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(c.id!)} className="text-[var(--color-alert)] hover:text-red-400">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
              {costs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                    Nenhum custo base cadastrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-white mb-4">{editingId ? 'Editar Custo Base' : 'Novo Custo Base'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300">Nome *</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-300">Tipo *</label>
                  <select required value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none">
                    {types.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Unidade (Cobrança) *</label>
                  <select required value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none">
                    {units.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Valor Base (R$) *</label>
                  <input required type="number" step="0.01" min={0} value={formData.value} onChange={e => setFormData({...formData, value: Number(e.target.value)})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
              </div>
              
              <div className="flex items-center mt-2">
                <input type="checkbox" id="active" checked={formData.active} onChange={e => setFormData({...formData, active: e.target.checked})} className="mr-2 h-4 w-4 rounded border-gray-600 focus:ring-[var(--color-neon)]" />
                <label htmlFor="active" className="text-sm text-gray-300">Disponível nos orçamentos</label>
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
