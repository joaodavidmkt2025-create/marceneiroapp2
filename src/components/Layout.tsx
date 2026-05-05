import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Home, Users, Settings, Wrench, Wallet, Layers, 
  FileText, Handshake, LogOut, Menu, X, Hammer
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { clsx } from 'clsx';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const location = useLocation();
  const { signOut } = useAuth();

  const navigation = [
    { name: 'Dashboard', href: '/', icon: Home },
    { name: 'Orçamentos', href: '/quotes', icon: FileText },
    { name: 'Clientes', href: '/clients', icon: Users },
    { name: 'Materiais', href: '/materials', icon: Layers },
    { name: 'Negociações', href: '/negotiations', icon: Handshake },
    { name: 'Marcenaria', href: '/workshop', icon: Hammer },
    { name: 'Taxas de Parcelamento', href: '/rates', icon: Wallet },
    { name: 'Custos de Instalação', href: '/costs', icon: Wrench },
    { name: 'Configurações', href: '/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-background-main)] flex flex-col md:flex-row">
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between p-4 bg-[var(--color-background-sec)] border-b border-gray-700">
        <div className="text-[var(--color-neon)] font-bold text-xl flex items-center gap-2">
          <Hammer size={24} />
          FLEP Lite
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-gray-300">
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <div className={clsx(
        "md:w-64 bg-[var(--color-background-sec)] flex-col border-r border-gray-700 transition-all duration-300 z-50",
        mobileMenuOpen ? "flex absolute inset-y-0 left-0 w-64 shadow-2xl" : "hidden md:flex relative"
      )}>
        <div className="hidden md:flex p-6 items-center gap-2 text-[var(--color-neon)] font-bold text-2xl border-b border-gray-700">
          <Hammer size={28} />
          FLEP Lite
        </div>
        
        <div className="flex-1 overflow-y-auto py-4">
          <nav className="space-y-1 px-3">
            {navigation.map((item) => {
              const current = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={clsx(
                    current ? 'bg-[var(--color-card-bg)] text-[var(--color-neon)]' : 'text-gray-300 hover:bg-[var(--color-button-gray)]',
                    'group flex items-center px-3 py-3 text-sm font-medium rounded-md transition-colors'
                  )}
                >
                  <item.icon
                    className={clsx(
                      current ? 'text-[var(--color-neon)]' : 'text-gray-400',
                      'mr-3 flex-shrink-0 h-5 w-5'
                    )}
                    aria-hidden="true"
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-gray-700">
          <button
            onClick={() => signOut()}
            className="flex items-center w-full px-3 py-2 text-sm font-medium text-gray-300 rounded-md hover:bg-[var(--color-button-gray)] transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5 text-gray-400" />
            Sair
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </main>
      </div>
      
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </div>
  );
};
