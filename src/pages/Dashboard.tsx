import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { listDocuments } from '../lib/db';
import { Users, FileText, Handshake, TrendingUp, Package, Hammer } from 'lucide-react';
import { formatCurrency } from '../utils/calculations';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalClients: 0,
    totalMaterials: 0,
    createdQuotes: 0,
    approvedQuotes: 0,
    negotiatingQuotes: 0,
    totalQuotedValue: 0,
    totalApprovedValue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      if (!user) return;
      try {
        const [clientsData, materialsData, quotesData] = await Promise.all([
          listDocuments(`users/${user.uid}/clients`),
          listDocuments(`users/${user.uid}/materials`),
          listDocuments(`users/${user.uid}/quotes`),
        ]);

        const clients = clientsData || [];
        const materials = materialsData || [];
        const quotes = (quotesData as any[]) || [];

        const approvedQuotes = quotes.filter(q => q.status === 'Aprovado');
        const negotiatingQuotes = quotes.filter(q => q.status === 'Em negociação');
        
        const totalQuotedValue = quotes?.reduce((acc, curr) => acc + (curr.finalValue || 0), 0) || 0;
        const totalApprovedValue = approvedQuotes.reduce((acc, curr) => acc + (curr.finalValue || 0), 0) || 0;

        setStats({
          totalClients: clients?.length || 0,
          totalMaterials: materials?.length || 0,
          createdQuotes: quotes?.length || 0,
          approvedQuotes: approvedQuotes.length,
          negotiatingQuotes: negotiatingQuotes.length,
          totalQuotedValue,
          totalApprovedValue,
        });
      } catch (error) {
        console.error('Error fetching dashboard stats:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, [user]);

  const statCards = [
    { title: 'Total de clientes', value: stats.totalClients, icon: Users, color: 'text-blue-400' },
    { title: 'Total de materiais', value: stats.totalMaterials, icon: Package, color: 'text-purple-400' },
    { title: 'Orçamentos criados', value: stats.createdQuotes, icon: FileText, color: 'text-gray-300' },
    { title: 'Orçamentos aprovados', value: stats.approvedQuotes, icon: TrendingUp, color: 'text-[var(--color-success)]' },
    { title: 'Em negociação', value: stats.negotiatingQuotes, icon: Handshake, color: 'text-[var(--color-warning)]' },
    { 
      title: 'Ticket médio (Aprovados)', 
      value: formatCurrency(stats.approvedQuotes > 0 ? stats.totalApprovedValue / stats.approvedQuotes : 0), 
      icon: Hammer, 
      color: 'text-[var(--color-neon)]' 
    },
    { title: 'Valor total orçado', value: formatCurrency(stats.totalQuotedValue), icon: FileText, color: 'text-gray-300' },
    { title: 'Valor total aprovado', value: formatCurrency(stats.totalApprovedValue), icon: TrendingUp, color: 'text-[var(--color-success)]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard do Marceneiro</h1>
          <p className="text-[var(--color-text-sec)] mt-1">Bem-vindo, aqui está o resumo do seu negócio.</p>
        </div>
      </div>
      
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-[var(--color-card-bg)] h-32 rounded-lg border border-gray-700"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((stat, index) => (
            <div key={index} className="bg-[var(--color-card-bg)] p-6 rounded-lg border border-gray-700 flex flex-col items-center text-center">
              <stat.icon className={`h-8 w-8 mb-3 ${stat.color}`} />
              <p className="text-[var(--color-text-sec)] text-sm font-medium">{stat.title}</p>
              <p className={`text-2xl font-bold mt-1 ${index === 5 || index === 7 ? 'text-[var(--color-neon)]' : 'text-white'}`}>{stat.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
