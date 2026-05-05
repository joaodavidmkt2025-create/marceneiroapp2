import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getDocument, listDocuments, addDocument, updateDocument } from '../lib/db';
import { Quote, Client, QuoteItem, QuoteAdditionalCost, Material, InstallationCost, InstallmentRate, CalculationSettings, Workshop } from '../types';
import { calculateQuote } from '../utils/calculations';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Save, FileText, ChevronRight, ChevronLeft, Plus, Trash2, Smartphone } from 'lucide-react';
import { formatCurrency, formatPercentage } from '../utils/calculations';
import { v4 as uuidv4 } from 'uuid';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Main Editor State
export default function QuoteEditor() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const clientIdParam = searchParams.get('client');
  const { user } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);

  // Reference Data
  const [clients, setClients] = useState<Client[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [costTypes, setCostTypes] = useState<InstallationCost[]>([]);
  const [rates, setRates] = useState<InstallmentRate[]>([]);
  const [settings, setSettings] = useState<CalculationSettings | null>(null);
  const [workshop, setWorkshop] = useState<Workshop | null>(null);

  // Quote State
  const [quote, setQuote] = useState<Partial<Quote>>({
    quoteNumber: 0,
    clientId: clientIdParam || '',
    clientName: '',
    date: Date.now(),
    validUntil: Date.now() + (15 * 24 * 60 * 60 * 1000), // 15 days default
    projectName: '',
    environment: 'Não especificado',
    description: '',
    status: 'Rascunho',
    deliveryTime: '',
    warranty: '',
    notes: '',
    terms: '',
    
    profitMarginPercentage: 30,
    materialLossPercentage: 10,
    taxPercentage: 0,
    commissionPercentage: 0,
    discountValue: 0,
    
    paymentMethod: 'Pix',
    installments: 1,
    
    items: [],
    additionalCosts: [],
  });

  // Selected payment rate for simple linking
  const [selectedRateId, setSelectedRateId] = useState('');

  useEffect(() => {
    async function init() {
      if (!user) return;
      try {
        const [
          clientsData, materialsData, costsData, ratesData,
          settingsData, workshopData, allQuotes
        ] = await Promise.all([
          listDocuments(`users/${user.uid}/clients`),
          listDocuments(`users/${user.uid}/materials`),
          listDocuments(`users/${user.uid}/installationCosts`),
          listDocuments(`users/${user.uid}/installmentRates`),
          getDocument(`users/${user.uid}/settings`, 'calculation'),
          getDocument(`users/${user.uid}/workshop`, 'main'),
          listDocuments(`users/${user.uid}/quotes`)
        ]);

        setClients((clientsData as Client[]) || []);
        setMaterials((materialsData as Material[])?.filter(m => m.active) || []);
        setCostTypes((costsData as InstallationCost[])?.filter(c => c.active) || []);
        setRates((ratesData as InstallmentRate[])?.filter(r => r.active) || []);
        
        const setts = settingsData as CalculationSettings;
        setSettings(setts);
        const ws = workshopData as Workshop;
        setWorkshop(ws);

        if (id) {
          const loadedQuote = await getDocument(`users/${user.uid}/quotes`, id);
          if (loadedQuote) {
            setQuote(loadedQuote as Quote);
          }
        } else {
          // Defaults for new quote
          const nextNumber = (allQuotes?.length || 0) + 1;
          
          let clientName = '';
          if (clientIdParam) {
            const c = (clientsData as Client[]).find(x => x.id === clientIdParam);
            if (c) clientName = c.name;
          }

          setQuote(prev => ({
            ...prev,
            quoteNumber: nextNumber,
            clientName,
            deliveryTime: ws?.defaultDeliveryTime || '',
            warranty: ws?.defaultWarranty || '',
            terms: ws?.defaultTerms || '',
            profitMarginPercentage: setts?.profitMargin || 30,
            materialLossPercentage: setts?.materialLossPercentage || 10,
            taxPercentage: setts?.taxPercentage || 0,
            commissionPercentage: setts?.commissionPercentage || 0,
          }));
        }
      } catch (e) {
        console.error("Initialization error: ", e);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [user, id, clientIdParam]);

  const updateField = (field: keyof Quote, value: any) => {
    setQuote(prev => ({ ...prev, [field]: value }));
  };

  // Perform Calculations
  const calculated = React.useMemo(() => {
    const itemsSubtotal = quote.items?.reduce((acc, curr) => acc + curr.subtotal, 0) || 0;
    const additionalCostsTotal = quote.additionalCosts?.reduce((acc, curr) => acc + curr.subtotal, 0) || 0;
    
    // Find rate details
    let ratePerc = 0;
    let rateFix = 0;
    if (selectedRateId) {
       const r = rates.find(x => x.id === selectedRateId);
       if (r) {
         ratePerc = r.percentageRate;
         rateFix = r.fixedRate;
       }
    } else {
       // match by text
       const r = rates.find(x => x.paymentMethod === quote.paymentMethod && x.installments === quote.installments);
       if (r) {
         ratePerc = r.percentageRate;
         rateFix = r.fixedRate;
       }
    }

    return calculateQuote(
      itemsSubtotal,
      additionalCostsTotal,
      quote.materialLossPercentage || 0,
      quote.taxPercentage || 0,
      quote.commissionPercentage || 0,
      quote.profitMarginPercentage || 0,
      quote.discountValue || 0,
      ratePerc,
      rateFix,
      quote.installments || 1,
      settings?.roundingType || 'none'
    );
  }, [quote, selectedRateId, rates, settings]);

  const handleSave = async (redirectAfter = false) => {
    if (!user) return;
    setSaving(true);
    
    const finalData = {
      ...quote,
      subtotalItems: calculated.totalItems,
      additionalCostsTotal: calculated.totalAdditionalCosts,
      costTotal: calculated.costTotal,
      materialLossValue: calculated.lossValue,
      taxValue: calculated.taxValue,
      commissionValue: calculated.commissionValue,
      profitMarginValue: calculated.valueWithMargin - calculated.baseWithCharges,
      paymentFeeValue: calculated.paymentFeeValue,
      finalValue: calculated.finalValue,
      installmentValue: calculated.installmentValue,
      updatedAt: Date.now()
    };

    try {
      if (id) {
        await updateDocument(`users/${user.uid}/quotes`, id, finalData);
      } else {
        const result = await addDocument(`users/${user.uid}/quotes`, { ...finalData, createdAt: Date.now() });
        if (result && redirectAfter) {
          navigate(`/quotes`);
          return;
        } else if (result) {
           navigate(`/quotes/${result.id}`, { replace: true });
        }
      }
      if (redirectAfter) navigate('/quotes');
      else alert('Salvo com sucesso!');
    } catch (e) {
      alert('Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor('#2F2F2F');
    doc.text(workshop?.name || 'Marcenaria', 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor('#5F5F5F');
    doc.text(`Orçamento Nº: ${quote.quoteNumber?.toString().padStart(4, '0')}`, 14, 30);
    if(workshop?.phone) doc.text(`Telefone: ${workshop.phone}`, 14, 35);
    if(workshop?.email) doc.text(`Email: ${workshop.email}`, 14, 40);

    // Client
    doc.setFontSize(12);
    doc.setTextColor('#2F2F2F');
    doc.text('Dados do Cliente', 14, 50);
    doc.setFontSize(10);
    doc.setTextColor('#5F5F5F');
    doc.text(`Nome: ${quote.clientName}`, 14, 56);
    doc.text(`Projeto: ${quote.projectName}`, 14, 61);

    autoTable(doc, {
      startY: 70,
      head: [['Item', 'Ambiente', 'Qtd', 'Unid', 'Valor Un.', 'Total']],
      body: (quote.items || []).map(item => [
        item.name,
        item.environment,
        item.quantity.toString(),
        item.unit,
        formatCurrency(item.unitValue),
        formatCurrency(item.subtotal)
      ]),
    });

    const finalY = (doc as any).lastAutoTable.finalY + 10;
    
    doc.setFontSize(14);
    doc.setTextColor('#2F2F2F');
    doc.text(`Valor Final: ${formatCurrency(calculated.finalValue)}`, 14, finalY);
    
    doc.setFontSize(10);
    doc.text(`Forma de Pagamento: ${quote.paymentMethod} em ${quote.installments}x`, 14, finalY + 6);
    if (quote.installments && quote.installments > 1) {
       doc.text(`Valor Parcela: ${formatCurrency(calculated.installmentValue)}`, 14, finalY + 11);
    }
    
    doc.save(`Orcamento_${quote.clientName}_${quote.quoteNumber}.pdf`);
  };

  const handleWhatsApp = () => {
    const text = `Olá, ${quote.clientName}! Tudo bem?\n\nSegue o orçamento do seu projeto de móveis planejados:\n\nOrçamento nº ${quote.quoteNumber?.toString().padStart(4,'0')}\nProjeto: ${quote.projectName}\nValor: ${formatCurrency(calculated.finalValue)}\nValidade: ${new Date(quote.validUntil || Date.now()).toLocaleDateString('pt-BR')}\n\nQualquer dúvida, fico à disposição.`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  if (loading) return <div className="text-white">Carregando editor...</div>;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Orçamento #{quote.quoteNumber?.toString().padStart(4, '0')}</h1>
          <p className="text-[var(--color-text-sec)]">Criando proposta comercial.</p>
        </div>
        <div className="flex gap-2">
           <button onClick={() => handleSave(true)} disabled={saving} className="bg-[var(--color-button-gray)] hover:bg-gray-500 text-white px-4 py-2 rounded font-medium">
             Sair
           </button>
           <button onClick={() => handleSave(false)} disabled={saving} className="bg-[var(--color-neon)] hover:bg-[#8AE515] text-black px-4 py-2 rounded font-medium flex items-center gap-2">
             <Save size={18} /> Salvar Orçamento
           </button>
        </div>
      </div>

      {/* Stepper Header */}
      <div className="flex overflow-x-auto border-b border-gray-700 bg-[var(--color-background-sec)] rounded-t-lg">
        {['Principais', 'Itens', 'Custos', 'Margens', 'Pagamento', 'Resumo'].map((label, idx) => (
          <button 
            key={label}
            onClick={() => setStep(idx + 1)}
            className={`px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${step === idx + 1 ? 'border-b-2 border-[var(--color-neon)] text-[var(--color-neon)]' : 'text-gray-400 hover:text-white'}`}
          >
            {idx + 1}. {label}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="bg-[var(--color-card-bg)] border border-gray-700 rounded-b-lg p-6 min-h-[500px]">
        {step === 1 && (
          <div className="space-y-4 animate-in fade-in">
            <h2 className="text-xl font-bold text-white mb-4">Dados Principais</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-300">Cliente *</label>
                <select 
                  className="mt-1 w-full bg-[var(--color-background-sec)] border border-gray-600 rounded px-3 py-2 text-white"
                  value={quote.clientId}
                  onChange={(e) => {
                    const c = clients.find(x => x.id === e.target.value);
                    updateField('clientId', e.target.value);
                    if (c) updateField('clientName', c.name);
                  }}
                >
                  <option value="">Selecione o cliente...</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-300">Nome do Projeto *</label>
                <input type="text" className="mt-1 w-full bg-[var(--color-background-sec)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.projectName || ''} onChange={e => updateField('projectName', e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm text-gray-300">Descrição Comercial (Aparece no PDF)</label>
                <textarea rows={3} className="mt-1 w-full bg-[var(--color-background-sec)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.description || ''} onChange={e => updateField('description', e.target.value)} />
              </div>
              <div>
                <label className="block text-sm text-gray-300">Status</label>
                <select className="mt-1 w-full bg-[var(--color-background-sec)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.status} onChange={e => updateField('status', e.target.value)}>
                  <option value="Rascunho">Rascunho</option>
                  <option value="Enviado">Enviado</option>
                  <option value="Em negociação">Em negociação</option>
                  <option value="Aprovado">Aprovado</option>
                  <option value="Recusado">Recusado</option>
                  <option value="Cancelado">Cancelado</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-300">Prazo de Entrega</label>
                  <input type="text" className="mt-1 w-full bg-[var(--color-background-sec)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.deliveryTime || ''} onChange={e => updateField('deliveryTime', e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm text-gray-300">Garantia</label>
                  <input type="text" className="mt-1 w-full bg-[var(--color-background-sec)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.warranty || ''} onChange={e => updateField('warranty', e.target.value)} />
                </div>
              </div>
              <div className="md:col-span-2">
                 <label className="block text-sm text-gray-300">Termos</label>
                <textarea rows={2} className="mt-1 w-full bg-[var(--color-background-sec)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.terms || ''} onChange={e => updateField('terms', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-in fade-in">
             <div className="flex justify-between items-center mb-4">
               <h2 className="text-xl font-bold text-white">Itens do Projeto</h2>
               <button onClick={() => {
                 const newItem: QuoteItem = { id: uuidv4(), itemType: 'Material', materialId: '', name: 'Novo Item', environment: 'Geral', width: 0, height: 0, depth: 0, quantity: 1, unit: 'Unidade', unitValue: 0, lossPercentage: 0, area: 0, subtotal: 0, notes: ''};
                 updateField('items', [...(quote.items || []), newItem]);
               }} className="text-[var(--color-neon)] hover:underline flex items-center gap-1 text-sm"><Plus size={16}/> Adicionar Item</button>
             </div>
             
             {quote.items?.map((item, index) => (
                <div key={item.id} className="bg-[var(--color-background-sec)] p-4 rounded border border-gray-600 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-3">
                    <label className="block text-xs text-gray-400">Nome / Material</label>
                    <select className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={item.materialId} onChange={e => {
                        const m = materials.find(x => x.id === e.target.value);
                        const newItems = [...(quote.items || [])];
                        newItems[index] = { ...item, materialId: e.target.value, name: m ? m.name : item.name, unit: m ? m.unit : item.unit, unitValue: m ? m.unitCost : item.unitValue, subtotal: (m ? m.unitCost : item.unitValue) * item.quantity };
                        updateField('items', newItems);
                    }}>
                      <option value="">(Item Manual)</option>
                      {materials.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    {!item.materialId && <input type="text" placeholder="Nome do item manual" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={item.name} onChange={e => {
                       const newItems = [...(quote.items || [])];
                       newItems[index] = { ...item, name: e.target.value };
                       updateField('items', newItems);
                    }}/>}
                  </div>
                  <div className="md:col-span-2">
                     <label className="block text-xs text-gray-400">Ambiente</label>
                     <input type="text" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={item.environment} onChange={e => {
                       const newItems = [...(quote.items || [])];
                       newItems[index] = { ...item, environment: e.target.value };
                       updateField('items', newItems);
                     }}/>
                  </div>
                  <div className="md:col-span-2">
                     <label className="block text-xs text-gray-400">Qtd / Unid.</label>
                     <div className="flex gap-1 mt-1">
                       <input type="number" min={1} className="w-1/2 bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={item.quantity} onChange={e => {
                         const newItems = [...(quote.items || [])];
                         const q = Number(e.target.value);
                         newItems[index] = { ...item, quantity: q, subtotal: q * item.unitValue };
                         updateField('items', newItems);
                       }}/>
                       <input type="text" className="w-1/2 bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={item.unit} readOnly={!!item.materialId} onChange={e => {
                         const newItems = [...(quote.items || [])];
                         newItems[index] = { ...item, unit: e.target.value };
                         updateField('items', newItems);
                       }}/>
                     </div>
                  </div>
                  <div className="md:col-span-2">
                     <label className="block text-xs text-gray-400">V. Unit.</label>
                     <input type="number" step="0.01" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={item.unitValue} onChange={e => {
                         const newItems = [...(quote.items || [])];
                         const val = Number(e.target.value);
                         newItems[index] = { ...item, unitValue: val, subtotal: item.quantity * val };
                         updateField('items', newItems);
                     }}/>
                  </div>
                  <div className="md:col-span-2 text-right">
                     <label className="block text-xs text-gray-400">Subtotal</label>
                     <div className="mt-2 text-white font-mono">{formatCurrency(item.subtotal)}</div>
                  </div>
                  <div className="md:col-span-1 text-right">
                    <button onClick={() => {
                        const newItems = quote.items?.filter((_, i) => i !== index);
                        updateField('items', newItems);
                    }} className="text-[var(--color-alert)] hover:text-red-400 p-2 mt-4"><Trash2 size={18}/></button>
                  </div>
                </div>
             ))}
             {quote.items?.length === 0 && <div className="text-gray-400 text-center py-4">Nenhum item.</div>}
          </div>
        )}

        {step === 3 && (
           <div className="space-y-4 animate-in fade-in">
             <div className="flex justify-between items-center mb-4">
               <h2 className="text-xl font-bold text-white">Custos Adicionais</h2>
               <button onClick={() => {
                 const newCost: QuoteAdditionalCost = { id: uuidv4(), name: 'Novo Custo', type: 'Outro', quantity: 1, unitValue: 0, subtotal: 0, notes: ''};
                 updateField('additionalCosts', [...(quote.additionalCosts || []), newCost]);
               }} className="text-[var(--color-neon)] hover:underline flex items-center gap-1 text-sm"><Plus size={16}/> Adicionar Custo</button>
             </div>

             {quote.additionalCosts?.map((cost, index) => (
                <div key={cost.id} className="bg-[var(--color-background-sec)] p-4 rounded border border-gray-600 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                   <div className="md:col-span-4">
                     <label className="block text-xs text-gray-400">Tipo Base</label>
                     <select className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value="" onChange={e => {
                        const base = costTypes.find(x => x.id === e.target.value);
                        if(base) {
                          const newCosts = [...(quote.additionalCosts || [])];
                          newCosts[index] = { ...cost, name: base.name, type: base.type, unitValue: base.value, subtotal: cost.quantity * base.value };
                          updateField('additionalCosts', newCosts);
                        }
                     }}>
                      <option value="">Selecione para preencher automaticamente...</option>
                      {costTypes.map(c => <option key={c.id} value={c.id!}>{c.name}</option>)}
                     </select>
                   </div>
                   <div className="md:col-span-3">
                     <label className="block text-xs text-gray-400">Descrição / Nome do Custo</label>
                     <input type="text" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={cost.name} onChange={e => {
                       const newCosts = [...(quote.additionalCosts || [])];
                       newCosts[index] = { ...cost, name: e.target.value };
                       updateField('additionalCosts', newCosts);
                     }}/>
                   </div>
                   <div className="md:col-span-1">
                     <label className="block text-xs text-gray-400">Qtd</label>
                     <input type="number" min={1} className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={cost.quantity} onChange={e => {
                       const newCosts = [...(quote.additionalCosts || [])];
                       const q = Number(e.target.value);
                       newCosts[index] = { ...cost, quantity: q, subtotal: q * cost.unitValue };
                       updateField('additionalCosts', newCosts);
                     }}/>
                   </div>
                   <div className="md:col-span-2">
                     <label className="block text-xs text-gray-400">Unitário</label>
                     <input type="number" step="0.01" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-700 rounded p-1.5 text-white text-sm" value={cost.unitValue} onChange={e => {
                         const newCosts = [...(quote.additionalCosts || [])];
                         const val = Number(e.target.value);
                         newCosts[index] = { ...cost, unitValue: val, subtotal: cost.quantity * val };
                         updateField('additionalCosts', newCosts);
                     }}/>
                   </div>
                   <div className="md:col-span-1 text-right">
                     <label className="block text-xs text-gray-400">Subtotal</label>
                     <div className="mt-2 text-white font-mono">{formatCurrency(cost.subtotal)}</div>
                  </div>
                  <div className="md:col-span-1 text-right">
                    <button onClick={() => {
                        const newCosts = quote.additionalCosts?.filter((_, i) => i !== index);
                        updateField('additionalCosts', newCosts);
                    }} className="text-[var(--color-alert)] hover:text-red-400 p-2 mt-4"><Trash2 size={18}/></button>
                  </div>
                </div>
             ))}
             {quote.additionalCosts?.length === 0 && <div className="text-gray-400 text-center py-4">Nenhum custo.</div>}
           </div>
        )}

        {step === 4 && (
          <div className="space-y-4 animate-in fade-in">
             <h2 className="text-xl font-bold text-white mb-4">Margens e Variáveis Inseridas sobre o Custo</h2>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[var(--color-background-sec)] p-6 rounded border border-gray-600">
               <div>
                  <label className="block text-sm text-[var(--color-neon)] font-medium">Margem de Lucro Sugerida (%)</label>
                  <input type="number" step="0.01" max={99} className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.profitMarginPercentage || 0} onChange={e => updateField('profitMarginPercentage', Number(e.target.value))} />
               </div>
               <div>
                  <label className="block text-sm text-[var(--color-neon)] font-medium">Desconto Concedido (R$)</label>
                  <input type="number" step="0.01" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-600 rounded px-3 py-2 text-[var(--color-alert)] focus:border-[var(--color-alert)]" value={quote.discountValue || 0} onChange={e => updateField('discountValue', Number(e.target.value))} />
               </div>
               <div>
                  <label className="block text-sm text-gray-300">Perda de Material / Setup (%)</label>
                  <input type="number" step="0.01" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.materialLossPercentage || 0} onChange={e => updateField('materialLossPercentage', Number(e.target.value))} />
               </div>
               <div>
                  <label className="block text-sm text-gray-300">Imposto Adicionado (%)</label>
                  <input type="number" step="0.01" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.taxPercentage || 0} onChange={e => updateField('taxPercentage', Number(e.target.value))} />
               </div>
               <div>
                  <label className="block text-sm text-gray-300">Comissão de Venda (%)</label>
                  <input type="number" step="0.01" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.commissionPercentage || 0} onChange={e => updateField('commissionPercentage', Number(e.target.value))} />
               </div>
             </div>
          </div>
        )}

        {step === 5 && (
           <div className="space-y-4 animate-in fade-in">
             <h2 className="text-xl font-bold text-white mb-4">Pagamento e Parcelamento</h2>
             
             <div className="bg-[var(--color-background-sec)] p-6 rounded border border-gray-600 space-y-4">
                <label className="block text-sm text-gray-300">Condições sugeridas cadastradas</label>
                <select className="w-full bg-[var(--color-card-bg)] border border-[var(--color-neon)] rounded px-3 py-3 text-white font-medium" 
                   value={selectedRateId} 
                   onChange={e => {
                     setSelectedRateId(e.target.value);
                     const r = rates.find(x => x.id === e.target.value);
                     if (r) {
                       updateField('paymentMethod', r.paymentMethod);
                       updateField('installments', r.installments);
                     }
                   }}>
                  <option value="">(Preencher manualmente abaixo)</option>
                  {rates.map(r => <option key={r.id} value={r.id!}>{r.name} - {r.percentageRate}% fixo {r.fixedRate}</option>)}
                </select>
                
                <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-gray-700">
                  <div>
                    <label className="block text-sm text-gray-300">Forma de Pagamento</label>
                    <input type="text" className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.paymentMethod || ''} onChange={e => updateField('paymentMethod', e.target.value)} />
                  </div>
                   <div>
                    <label className="block text-sm text-gray-300">Número de parcelas (x)</label>
                    <input type="number" min={1} className="mt-1 w-full bg-[var(--color-card-bg)] border border-gray-600 rounded px-3 py-2 text-white" value={quote.installments || 1} onChange={e => updateField('installments', Number(e.target.value))} />
                  </div>
                </div>
             </div>
           </div>
        )}

        {step === 6 && (
          <div className="space-y-6 animate-in fade-in">
             <h2 className="text-xl font-bold text-white">Resumo Financeiro</h2>
             
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               <div className="bg-[var(--color-background-sec)] rounded border border-gray-700 p-5 space-y-3">
                 <h3 className="text-gray-400 font-medium mb-4 uppercase text-xs tracking-wider">Detalhamento Interno (Oculto no PDF)</h3>
                 
                 <div className="flex justify-between text-sm">
                   <span className="text-gray-300">Total de Itens</span>
                   <span className="text-white font-mono">{formatCurrency(calculated.totalItems)}</span>
                 </div>
                 <div className="flex justify-between text-sm border-b border-gray-700 pb-2">
                   <span className="text-gray-300">Custos de Instalação</span>
                   <span className="text-white font-mono">{formatCurrency(calculated.totalAdditionalCosts)}</span>
                 </div>
                 <div className="flex justify-between text-sm font-bold pt-1">
                   <span className="text-white">Custo Total Base</span>
                   <span className="text-[var(--color-warning)] font-mono">{formatCurrency(calculated.costTotal)}</span>
                 </div>
                 
                 <div className="pt-2 flex justify-between text-sm">
                   <span className="text-gray-400">+ Margem de Perda ({quote.materialLossPercentage}%)</span>
                   <span className="text-gray-300 font-mono">{formatCurrency(calculated.lossValue)}</span>
                 </div>
                 <div className="flex justify-between text-sm">
                   <span className="text-gray-400">+ Impostos ({quote.taxPercentage}%)</span>
                   <span className="text-gray-300 font-mono">{formatCurrency(calculated.taxValue)}</span>
                 </div>
                  <div className="flex justify-between text-sm border-b border-gray-700 pb-2">
                   <span className="text-gray-400">+ Comissão ({quote.commissionPercentage}%)</span>
                   <span className="text-gray-300 font-mono">{formatCurrency(calculated.commissionValue)}</span>
                 </div>

                 <div className="pt-2 flex justify-between text-sm font-medium">
                   <span className="text-[var(--color-neon)]">LUCRO ESTIMADO ({quote.profitMarginPercentage}%)</span>
                   <span className="text-[var(--color-neon)] font-mono">{formatCurrency(calculated.valueWithMargin - calculated.baseWithCharges)}</span>
                 </div>
                 
                  <div className="flex justify-between text-sm border-t border-gray-700 mt-2 pt-2">
                   <span className="text-[var(--color-alert)]">- Desconto (R$)</span>
                   <span className="text-[var(--color-alert)] font-mono">{formatCurrency(quote.discountValue || 0)}</span>
                 </div>
               </div>

               <div className="bg-[var(--color-card-bg)] rounded border border-[var(--color-neon)] p-6 space-y-4 shadow-[0_0_15px_rgba(156,255,26,0.1)] flex flex-col justify-center">
                  <h3 className="text-center text-gray-300 font-medium uppercase text-sm tracking-wider mb-2">Visão do Cliente</h3>
                  
                  <div className="text-center">
                    <span className="block text-[var(--color-neon)] text-5xl font-bold font-mono tracking-tight mb-2">
                      {formatCurrency(calculated.finalValue)}
                    </span>
                    <span className="block text-gray-400 text-sm">
                      {quote.paymentMethod} • {quote.installments}x de <strong className="text-white">{formatCurrency(calculated.installmentValue)}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-8">
                     <button onClick={handleGeneratePDF} className="flex flex-col items-center justify-center p-3 border border-gray-600 rounded hover:bg-gray-700 transition-colors">
                       <FileText size={24} className="text-gray-300 mb-1" />
                       <span className="text-xs text-gray-400">Baixar PDF</span>
                     </button>
                     <button onClick={handleWhatsApp} className="flex flex-col items-center justify-center p-3 border border-[var(--color-success)] rounded bg-[var(--color-success)]/10 hover:bg-[var(--color-success)]/20 transition-colors">
                       <Smartphone size={24} className="text-[var(--color-success)] mb-1" />
                       <span className="text-xs text-[var(--color-success)]">WhatsApp</span>
                     </button>
                  </div>
               </div>
             </div>
          </div>
        )}
      </div>

      <div className="flex justify-between mt-4 relative z-10">
        <button 
          onClick={() => setStep(step - 1)} 
          disabled={step === 1}
          className="flex items-center gap-2 px-4 py-2 border border-gray-600 bg-[var(--color-card-bg)] text-white rounded disabled:opacity-50"
        >
          <ChevronLeft size={16} /> Anterior
        </button>
        <button 
          onClick={() => step < 6 ? setStep(step + 1) : handleSave(true)}
          className="flex items-center gap-2 px-6 py-2 bg-[var(--color-neon)] text-black font-bold rounded hover:bg-[#8AE515]"
        >
          {step === 6 ? 'Finalizar e Salvar' : 'Avançar'} {step < 6 && <ChevronRight size={16} />}
        </button>
      </div>

    </div>
  );
}
