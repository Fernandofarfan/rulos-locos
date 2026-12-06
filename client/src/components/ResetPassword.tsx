import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Loader, CheckCircle, KeyRound } from 'lucide-react';
import client from '../services/api';
import { track } from '../utils/analytics';

interface ResetPasswordProps {
    token: string;
    onDone: () => void;
}

/** Pantalla para crear una nueva contraseña a partir del link de reseteo (#reset-password?token=). */
export const ResetPassword: React.FC<ResetPasswordProps> = ({ token, onDone }) => {
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState(false);

    const mismatch = confirm.length > 0 && password !== confirm;
    const valid = password.length >= 8 && password.length <= 128 && password === confirm;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!valid) return;
        setSubmitting(true);
        setError(null);
        try {
            await client.post('/auth/reset', { token, password });
            setDone(true);
            track('auth.reset', 'completed');
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
            setError(msg || 'Link inválido o expirado. Pedí uno nuevo.');
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass = 'w-full bg-slate-900/60 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors';

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-app p-4">
            <div className="w-full max-w-md glass-panel p-8 rounded-2xl">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                        <span className="text-xl">⚡</span>
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">Rulos Locos</h2>
                        <p className="text-xs text-slate-400">Nueva contraseña</p>
                    </div>
                </div>

                {done ? (
                    <div className="text-center space-y-4 py-4">
                        <CheckCircle size={40} className="mx-auto text-emerald-400" />
                        <h3 className="text-lg font-bold text-white">Contraseña actualizada</h3>
                        <p className="text-sm text-slate-400 leading-relaxed">
                            Tu contraseña cambió correctamente y cerramos todas tus sesiones anteriores.
                        </p>
                        <button
                            onClick={onDone}
                            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-xl transition-all"
                        >
                            Ir a iniciar sesión
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="text-center mb-4">
                            <KeyRound size={32} className="mx-auto text-indigo-400 mb-2" />
                            <h3 className="text-lg font-bold text-white">Creá una nueva contraseña</h3>
                            <p className="text-sm text-slate-400">Mínimo 8 caracteres.</p>
                        </div>

                        <div className="relative">
                            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type={showPass ? 'text' : 'password'}
                                placeholder="Nueva contraseña"
                                required
                                minLength={8}
                                maxLength={128}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                className={`${inputClass} pl-10 pr-10`}
                                autoFocus
                                aria-label="Nueva contraseña"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPass(s => !s)}
                                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors"
                            >
                                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>

                        <div className="relative">
                            <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                            <input
                                type={showPass ? 'text' : 'password'}
                                placeholder="Confirmar contraseña"
                                required
                                value={confirm}
                                onChange={e => setConfirm(e.target.value)}
                                className={`${inputClass} pl-10 ${mismatch ? 'border-red-500/60' : ''}`}
                                aria-label="Confirmar contraseña"
                            />
                        </div>
                        {mismatch && <p className="text-red-400 text-xs">Las contraseñas no coinciden.</p>}

                        {error && (
                            <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={submitting || !valid}
                            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-xl transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {submitting ? <Loader size={18} className="animate-spin" /> : 'Guardar contraseña'}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};
