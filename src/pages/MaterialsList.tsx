import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { listDocuments, createDocument, updateDocument, deleteDocument, addDocument } from '../lib/db';
import { Material } from '../types';
import { Plus, Edit2, Trash2, Search, Copy } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';
import useDebounce from '../hooks/useDebounce';

export default function MaterialsList() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<Material>>({
    name: '', category: 'MDF', unit: 'Chapa', unitCost: 0, supplier: '', sku: '', color: '', thickness: '', notes: '', active: true
  });

  const loadData = async () => {
    if (!user) return;
    const data = await listDocuments(`users/${user.uid}/materials`);
    if (data) setMaterials(data as Material[]);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const categories = ["MDF", "Compensado", "Fita de borda", "Dobradiça", "Corrediça", "Puxador", "Parafuso", "Cola", "Vidro", "Perfil", "Acessório", "Serviço terceirizado", "Outro"];
  const units = ["Chapa", "Metro", "Metro quadrado", "Unidade", "Kit", "Kg", "Litro"];

  const filteredMaterials = useMemo(() => {
    return materials.filter(m => {
      const matchSearch = m.name.toLowerCase().includes(debouncedSearch.toLowerCase()) || (m.sku && m.sku.toLowerCase().includes(debouncedSearch.toLowerCase()));
      const matchCategory = categoryFilter ? m.category === categoryFilter : true;
      return matchSearch && matchCategory;
    });
  }, [materials, debouncedSearch, categoryFilter]);

  const handleOpenModal = (material?: Material) => {
    if (material) {
      setEditingId(material.id!);
      setFormData(material);
    } else {
      setEditingId(null);
      setFormData({ name: '', category: 'MDF', unit: 'Chapa', unitCost: 0, supplier: '', sku: '', color: '', thickness: '', notes: '', active: true });
    }
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = Date.now();
    if (editingId) {
      await updateDocument(`users/${user.uid}/materials`, editingId, { ...formData, updatedAt: now });
    } else {
      await addDocument(`users/${user.uid}/materials`, { ...formData, createdAt: now, updatedAt: now });
    }
    setShowModal(false);
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!user || !window.confirm('Tem certeza que deseja excluir este material?')) return;
    await deleteDocument(`users/${user.uid}/materials`, id);
    loadData();
  };

  const handleDuplicate = async (material: Material) => {
    if (!user) return;
    const { id, ...rest } = material;
    await addDocument(`users/${user.uid}/materials`, { ...rest, name: `${rest.name} (Cópia)`, createdAt: Date.now(), updatedAt: Date.now() });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Materiais</h1>
          <p className="text-[var(--color-text-sec)]">Gerencie seu catálogo de materiais e insumos.</p>
        </div>
        <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-[var(--color-neon)] hover:bg-[#8AE515] text-black font-medium py-2 px-4 rounded-md transition-colors whitespace-nowrap">
          <Plus size={20} /> Novo Material
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input type="text" placeholder="Buscar material por nome ou SKU..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-[var(--color-card-bg)] border border-gray-700 rounded-md text-white focus:border-[var(--color-neon)] outline-none" />
        </div>
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="md:w-64 py-2 px-3 bg-[var(--color-card-bg)] border border-gray-700 rounded-md text-white focus:border-[var(--color-neon)] outline-none">
          <option value="">Todas as categorias</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="text-gray-400">Carregando...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMaterials.map(m => (
            <div key={m.id} className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg p-5 flex flex-col hover:border-gray-500 transition-colors">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg text-white break-words">
                  {m.name} {m.color && <span className="text-gray-400 text-sm">({m.color})</span>}
                </h3>
                <span className={`px-2 py-0.5 rounded text-xs whitespace-nowrap ml-2 ${m.active ? 'bg-[var(--color-success)]/20 text-[var(--color-success)]' : 'bg-gray-600 text-gray-300'}`}>
                  {m.active ? 'Ativo' : 'Inativo'}
                </span>
              </div>
              
              <div className="space-y-1 mb-4 flex-1">
                <p className="text-sm text-gray-300"><span className="text-gray-500">Categoria:</span> {m.category}</p>
                <p className="text-sm text-gray-300"><span className="text-gray-500">Custo:</span> <span className="font-mono">{formatCurrency(m.unitCost)}</span> <span className="text-xs text-gray-500">/{m.unit}</span></p>
                {m.sku && <p className="text-xs text-gray-400 mt-2">SKU: {m.sku}</p>}
              </div>

              <div className="pt-4 border-t border-gray-700 flex justify-end gap-2 mt-auto">
                <button onClick={() => handleDuplicate(m)} className="p-2 text-gray-400 hover:text-white bg-gray-800 rounded transition-colors" title="Duplicar">
                  <Copy size={18} />
                </button>
                <button onClick={() => handleOpenModal(m)} className="p-2 text-blue-400 hover:bg-blue-400/10 bg-gray-800 rounded transition-colors" title="Editar">
                  <Edit2 size={18} />
                </button>
                <button onClick={() => handleDelete(m.id!)} className="p-2 text-[var(--color-alert)] hover:bg-[var(--color-alert)]/10 bg-gray-800 rounded transition-colors" title="Excluir">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          {filteredMaterials.length === 0 && (
            <div className="col-span-full py-10 text-center text-gray-400 border border-dashed border-gray-700 rounded-lg">
              Nenhum material encontrado.
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-[var(--color-card-bg)] border border-gray-700 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-xl font-bold text-white mb-4">{editingId ? 'Editar Material' : 'Novo Material'}</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-300">Nome do material *</label>
                  <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Categoria *</label>
                  <select required value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none">
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Unidade de medida *</label>
                  <select required value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none">
                    {units.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Custo unitário (R$) *</label>
                  <input required type="number" step="0.01" min={0} value={formData.unitCost} onChange={e => setFormData({...formData, unitCost: Number(e.target.value)})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">SKU / Código</label>
                  <input type="text" value={formData.sku} onChange={e => setFormData({...formData, sku: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Cor</label>
                  <input type="text" value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300">Espessura</label>
                  <input type="text" value={formData.thickness} onChange={e => setFormData({...formData, thickness: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-300">Fornecedor</label>
                  <input type="text" value={formData.supplier} onChange={e => setFormData({...formData, supplier: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-300">Observações</label>
                  <input type="text" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:border-[var(--color-neon)] outline-none" />
                </div>
                <div className="md:col-span-2 flex items-center mt-2">
                  <input type="checkbox" id="active" checked={formData.active} onChange={e => setFormData({...formData, active: e.target.checked})} className="mr-2 h-4 w-4 rounded border-gray-600 text-[var(--color-neon)] focus:ring-[var(--color-neon)] bg-[var(--color-background-sec)]" />
                  <label htmlFor="active" className="text-sm text-gray-300">Material ativo no sistema</label>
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
