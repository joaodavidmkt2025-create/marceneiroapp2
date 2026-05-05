import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getDocument, updateDocument } from '../lib/db';
import { Workshop } from '../types';
import { Save } from 'lucide-react';

export default function WorkshopSettings() {
  const { user } = useAuth();
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      const data = await getDocument(`users/${user.uid}/workshop`, 'main');
      if (data) setWorkshop(data as Workshop);
      setLoading(false);
    }
    loadData();
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setWorkshop(prev => prev ? { ...prev, [name]: value } : null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !workshop) return;
    setSaving(true);
    setMessage('');
    
    try {
      await updateDocument(`users/${user.uid}/workshop`, 'main', {
        ...workshop,
        updatedAt: Date.now()
      });
      setMessage('Dados salvos com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setMessage('Erro ao salvar dados.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-white">Carregando...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Dados da Marcenaria</h1>
        <p className="text-[var(--color-text-sec)]">Informações que aparecerão nos orçamentos e PDFs.</p>
      </div>

      {message && (
        <div className={`px-4 py-3 rounded-md ${message.includes('Erro') ? 'bg-[var(--color-alert)]/20 text-[var(--color-alert)] border border-[var(--color-alert)]' : 'bg-[var(--color-success)]/20 text-[var(--color-success)] border border-[var(--color-success)]'}`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[var(--color-card-bg)] rounded-lg border border-gray-700 p-6 space-y-6">
        <h2 className="text-xl font-semibold text-[var(--color-neon)] border-b border-gray-600 pb-2">Informações Principais</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300">Nome da Marcenaria *</label>
            <input required type="text" name="name" value={workshop?.name || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Responsável *</label>
            <input required type="text" name="responsibleName" value={workshop?.responsibleName || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">CPF / CNPJ</label>
            <input type="text" name="document" value={workshop?.document || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
             <label className="block text-sm font-medium text-gray-300">Chave Pix</label>
            <input type="text" name="pix" value={workshop?.pix || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
        </div>

        <h2 className="text-xl font-semibold text-[var(--color-neon)] border-b border-gray-600 pb-2 pt-4">Contato</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300">Telefone</label>
            <input type="text" name="phone" value={workshop?.phone || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">WhatsApp</label>
            <input type="text" name="whatsapp" value={workshop?.whatsapp || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">E-mail</label>
            <input type="email" name="email" value={workshop?.email || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
        </div>

        <h2 className="text-xl font-semibold text-[var(--color-neon)] border-b border-gray-600 pb-2 pt-4">Localização</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-300">Endereço (Rua, Número, Bairro)</label>
            <input type="text" name="address" value={workshop?.address || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Cidade</label>
            <input type="text" name="city" value={workshop?.city || ''} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Estado (UF)</label>
            <input type="text" name="state" value={workshop?.state || ''} onChange={handleChange} maxLength={2} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none uppercase" />
          </div>
        </div>

        <h2 className="text-xl font-semibold text-[var(--color-neon)] border-b border-gray-600 pb-2 pt-4">Padrões Comerciais</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div>
            <label className="block text-sm font-medium text-gray-300">Prazo de Entrega Padrão</label>
            <input type="text" name="defaultDeliveryTime" value={workshop?.defaultDeliveryTime || ''} onChange={handleChange} placeholder="Ex: 15 dias úteis" className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Garantia Padrão</label>
            <input type="text" name="defaultWarranty" value={workshop?.defaultWarranty || ''} onChange={handleChange} placeholder="Ex: 90 dias" className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-300">Termos Padrão (Contrato simples para preencher orçamentos)</label>
            <textarea name="defaultTerms" value={workshop?.defaultTerms || ''} onChange={handleChange} rows={3} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium py-2 px-6 rounded-md transition-colors disabled:opacity-50"
          >
            <Save size={20} />
            {saving ? 'Salvando...' : 'Salvar Dados'}
          </button>
        </div>
      </form>
    </div>
  );
}
