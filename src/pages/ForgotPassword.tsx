import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { resetPassword } from '../services/authService';
import { Hammer } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await resetPassword(email);
      setMessage('E-mail de recuperação enviado! Verifique sua caixa de entrada.');
    } catch (err: any) {
      setError('Falha ao enviar e-mail. Verifique se o endereço está correto.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-background-main)] px-4">
      <div className="max-w-md w-full bg-[var(--color-card-bg)] p-8 rounded-xl shadow-2xl border border-gray-700">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4 text-[var(--color-neon)]">
            <Hammer size={40} />
          </div>
          <h2 className="text-2xl font-bold text-white">Recuperar Senha</h2>
          <p className="mt-2 text-sm text-[var(--color-text-sec)]">Enviaremos um link para redefinir sua senha.</p>
        </div>
        
        {error && <div className="bg-[var(--color-alert)]/20 border border-[var(--color-alert)] text-[var(--color-alert)] px-4 py-3 rounded mb-4">{error}</div>}
        {message && <div className="bg-[var(--color-success)]/20 border border-[var(--color-success)] text-[var(--color-success)] px-4 py-3 rounded mb-4">{message}</div>}
        
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-300">E-mail</label>
            <input
              type="email"
              required
              className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:outline-none focus:border-[var(--color-neon)]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-black bg-[var(--color-neon)] hover:bg-[#8AE515] transition-colors disabled:opacity-50"
          >
            {loading ? 'Enviando...' : 'Enviar Link'}
          </button>
          
          <div className="text-center mt-4 pt-4 border-t border-gray-700">
            <Link to="/login" className="text-sm text-[var(--color-neon)] hover:underline">
              Voltar ao login
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
