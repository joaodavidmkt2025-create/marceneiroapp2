import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { listDocuments, updateDocument, deleteDocument, addDocument } from '../lib/db';
import { InstallmentRate } from '../types';
import { Plus, Edit2, Trash2, Copy } from 'lucide-react';

export default function InstallmentRates() {
  const { user } = useAuth();
  const [rates, setRates] = useState<InstallmentRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<InstallmentRate>>({
    name: '', paymentMethod: 'Cartão de crédito', installments: 1, percentageRate: 0, fixedRate: 0, active: true
  });

  const loadData = async () => {
    if (!user) return;
    const data = await listDocuments(`users/${user.uid}/installmentRates`);
    if (data) setRates(data as InstallmentRate[]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const methods = ['Pix', 'Dinheiro', 'Cartão de crédito', 'Cartão de débito', 'Boleto', 'Transferência'];

  const handleOpenModal = (rate?: InstallmentRate) => {
    if (rate) {
      setEditingId(rate.id!);
      setFormData(rate);
    } else {
      setEditingId(null);
      setFormData({ name: '', paymentMethod: 'Cartão de crédito', installments: 1, percentageRate: 0, fixedRate: 0, active: true });
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = Date.now();
    if (editingId) {
      await updateDocument(`users/${user.uid}/installmentRates`, editingId, { ...formData, updatedAt: now });
    } else {
      await addDocument(`users/${user.uid}/installmentRates`, { ...formData, createdAt: now, updatedAt: now });
    }
    setShowModal(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!user || !window.confirm('Excluir esta taxa?')) return;
    await deleteDocument(`users/${user.uid}/installmentRates`, id);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Taxas de Parcelamento</h1>
          <p className="text-[var(--color-text-sec)]">Cadastre as taxas cobradas pelas maquininhas ou bancos.</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium py-2 px-4 rounded-md transition-colors whitespace-nowrap">
          <Plus size={20} /> Nova Taxa
        </button>
      </div>

      {loading ? (
        <div className="text-gray-400">Carregando...</div>
      ) : (
        <div className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-[var(--color-background-sec)] text-gray-400 uppercase font-medium">
              <tr>
                <th className="px-6 py-4">Nome da Condição</th>
                <th className="px-6 py-4">Forma de Pgto</th>
                <th className="px-6 py-4">Parcelas</th>
                <th className="px-6 py-4">Taxa %</th>
                <th className="px-6 py-4">Taxa Fixo (R$)</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {rates.map(r => (
                <tr key={r.id} className="hover:bg-[var(--color-background-main)]">
                  <td className="px-6 py-4 font-medium text-white">{r.name}</td>
                  <td className="px-6 py-4">{r.paymentMethod}</td>
                  <td className="px-6 py-4 text-white text-center">{r.installments}x</td>
                  <td className="px-6 py-4 text-white">{r.percentageRate.toFixed(2).replace('.', ',')}%</td>
                  <td className="px-6 py-4 text-white">R$ {r.fixedRate.toFixed(2).replace('.', ',')}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded text-xs ${r.active ? 'bg-[var(--color-success)]/20 text-[var(--color-success)]' : 'bg-gray-600 text-gray-300'}`}>
                      {r.active ? 'Ativa' : 'Inativa'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right flex items-center justify-end gap-3">
                    <button onClick={() => handleOpenModal(r)} className="text-blue-400 hover:text-blue-300">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDelete(r.id!)} className="text-[var(--color-alert)] hover:text-red-400">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold text-white mb-4">{editingId ? 'Editar Taxa' : 'Nova Taxa'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300">Nome da condição *</label>
                <input required type="text" placeholder="Ex: Cartão 3x Máquina Y" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300">Forma de Pgto *</label>
                  <select required value={formData.paymentMethod} onChange={e => setFormData({...formData, paymentMethod: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none">
                    {methods.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Parcelas *</label>
                  <input required type="number" min={1} max={48} value={formData.installments} onChange={e => setFormData({...formData, installments: Number(e.target.value)})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Taxa Percentual (%)</label>
                  <input required type="number" step="0.01" min={0} value={formData.percentageRate} onChange={e => setFormData({...formData, percentageRate: Number(e.target.value)})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Taxa Fixa (R$)</label>
                  <input required type="number" step="0.01" min={0} value={formData.fixedRate} onChange={e => setFormData({...formData, fixedRate: Number(e.target.value)})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
              </div>
              
              <div className="flex items-center mt-2">
                <input type="checkbox" id="active" checked={formData.active} onChange={e => setFormData({...formData, active: e.target.checked})} className="mr-2 h-4 w-4 rounded border-gray-600 focus:ring-[var(--color-neon)]" />
                <label htmlFor="active" className="text-sm text-gray-300">Taxa disponível ativa</label>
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
