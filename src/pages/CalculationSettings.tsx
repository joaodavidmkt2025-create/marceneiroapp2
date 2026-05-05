import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getDocument, updateDocument } from '../lib/db';
import { CalculationSettings as SettingsType } from '../types';
import { Save, Info } from 'lucide-react';

export default function CalculationSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<SettingsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      const data = await getDocument(`users/${user.uid}/settings`, 'calculation');
      if (data) setSettings(data as SettingsType);
      setLoading(false);
    }
    loadData();
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let numericValue: string | number = value;
    
    if (type === 'number') {
      numericValue = value === '' ? 0 : Number(value);
    }
    
    setSettings(prev => prev ? { ...prev, [name]: numericValue } : null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !settings) return;
    setSaving(true);
    setMessage('');
    
    try {
      await updateDocument(`users/${user.uid}/settings`, 'calculation', {
        ...settings,
        updatedAt: Date.now()
      });
      setMessage('Configurações salvas com sucesso!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setMessage('Erro ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-white">Carregando...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Configuração para Cálculos</h1>
        <p className="text-[var(--color-text-sec)]">Defina os percentuais e custos padrão que serão carregados automaticamente em novos orçamentos.</p>
      </div>

      {message && (
        <div className={`px-4 py-3 rounded-md ${message.includes('Erro') ? 'bg-[var(--color-alert)]/20 text-[var(--color-alert)] border border-[var(--color-alert)]' : 'bg-[var(--color-success)]/20 text-[var(--color-success)] border border-[var(--color-success)]'}`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[var(--color-card-bg)] rounded-lg border border-gray-700 p-6 space-y-6">
        <div className="bg-[var(--color-background-main)] p-4 rounded-md border border-[var(--color-button-gray)] flex items-start gap-3">
          <Info className="text-[var(--color-neon)] shrink-0 mt-0.5" size={20} />
          <div className="text-sm text-gray-300 space-y-1">
            <p><strong>Margem de lucro:</strong> percentual que você deseja ganhar livre sobre os custos totais.</p>
            <p><strong>Perda de material:</strong> reserva para cortes, sobras e desperdícios (calculado sobre o custo do material).</p>
            <p><strong>Imposto e comissão:</strong> entram no cálculo automático de "encargos" para garantir a margem real.</p>
            <p className="text-[var(--color-neon)]">Estes dados poderão ser alterados individualmente em cada orçamento.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300">Margem de Lucro Sugerida (%) *</label>
            <input required type="number" step="0.01" min={0} max={99} name="profitMargin" value={settings?.profitMargin || 0} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Perda de Material Média (%) *</label>
            <input required type="number" step="0.01" min={0} name="materialLossPercentage" value={settings?.materialLossPercentage || 0} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Imposto Padrão (%)</label>
            <input required type="number" step="0.01" min={0} name="taxPercentage" value={settings?.taxPercentage || 0} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Comissão de Vendedor (%)</label>
            <input required type="number" step="0.01" min={0} name="commissionPercentage" value={settings?.commissionPercentage || 0} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Desconto Máximo Sugerido (%)</label>
            <input required type="number" step="0.01" min={0} max={100} name="maxDiscountPercentage" value={settings?.maxDiscountPercentage || 0} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300">Arredondamento Padrão</label>
            <select name="roundingType" value={settings?.roundingType || 'none'} onChange={handleChange} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none">
              <option value="none">Sem arredondamento (Ex: R$ 1.234,56)</option>
              <option value="up">Arredondar para cima (Ex: R$ 1.235,00)</option>
              <option value="multiple-10">Múltiplo de 10 (Ex: R$ 1.240,00)</option>
              <option value="multiple-50">Múltiplo de 50 (Ex: R$ 1.250,00)</option>
              <option value="multiple-100">Múltiplo de 100 (Ex: R$ 1.300,00)</option>
            </select>
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium py-2 px-6 rounded-md transition-colors disabled:opacity-50"
          >
            <Save size={20} />
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </button>
        </div>
      </form>
    </div>
  );
}
