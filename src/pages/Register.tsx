import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register, signInWithGoogle, checkAndInitializeProfile } from '../services/authService';
import { Hammer } from 'lucide-react';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [workshopName, setWorkshopName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('As senhas não coincidem.');
    }
    setError('');
    setLoading(true);
    try {
      await register(email, password, fullName, workshopName);
      navigate('/');
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('O registro por e-mail e senha não está ativado. Use "Criar com Google" ou ative-o no console do Firebase.');
      } else {
        setError(err.message || 'Falha ao criar conta.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await signInWithGoogle();
      const user = result.user;
      const finalFullName = fullName.trim() !== '' ? fullName.trim() : (user.displayName || 'Marceneiro');
      const finalWorkshopName = workshopName.trim() !== '' ? workshopName.trim() : 'Minha Marcenaria';
      await checkAndInitializeProfile(user.uid, user.email, finalFullName, finalWorkshopName);
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError('Falha ao autenticar com Google: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-background-main)] px-4 py-8">
      <div className="max-w-md w-full bg-[var(--color-card-bg)] p-8 rounded-xl shadow-2xl border border-gray-700">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4 text-[var(--color-neon)]">
            <Hammer size={40} />
          </div>
          <h2 className="text-2xl font-bold text-white">Criar Conta</h2>
        </div>
        
        {error && <div className="bg-[var(--color-alert)]/20 border border-[var(--color-alert)] text-[var(--color-alert)] px-4 py-3 rounded mb-6 text-sm">{error}</div>}
        
        <div className="space-y-4">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full flex justify-center items-center py-3 px-4 border border-gray-600 rounded-md shadow-sm text-sm font-medium text-white bg-gray-800 hover:bg-gray-700 focus:outline-none transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Criar com Google
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-600"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-[var(--color-card-bg)] text-gray-400">Ou crie com e-mail</span>
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleEmailSubmit}>
            <div>
              <label className="block text-sm font-medium text-gray-300">Nome completo</label>
              <input
                type="text"
                required
                className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:outline-none focus:border-[var(--color-neon)]"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">Nome da marcenaria</label>
              <input
                type="text"
                required
                className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:outline-none focus:border-[var(--color-neon)]"
                value={workshopName}
                onChange={(e) => setWorkshopName(e.target.value)}
              />
            </div>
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
            <div>
              <label className="block text-sm font-medium text-gray-300">Senha</label>
              <input
                type="password"
                required
                minLength={6}
                className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:outline-none focus:border-[var(--color-neon)]"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300">Confirmar senha</label>
              <input
                type="password"
                required
                minLength={6}
                className="mt-1 block w-full bg-[var(--color-background-sec)] border border-gray-600 rounded-md py-2 px-3 text-white focus:outline-none focus:border-[var(--color-neon)]"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-black bg-[var(--color-neon)] hover:bg-[#8AE515] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--color-background-main)] focus:ring-[var(--color-neon)] transition-colors disabled:opacity-50"
            >
              {loading ? 'Criando conta...' : 'Criar com E-mail'}
            </button>
            
            <div className="text-center mt-4 pt-4 border-t border-gray-700">
              <span className="text-gray-400 text-sm">Já tem uma conta? </span>
              <Link to="/login" className="text-sm text-[var(--color-neon)] hover:underline">
                Entrar
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
