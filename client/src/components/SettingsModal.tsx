import React from 'react';
import { X, Save, Shield, Percent, Globe, Moon, Sun, Trash2, AlertTriangle, Loader } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '../hooks/useTheme';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAuth } from '../hooks/useAuth';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
    const [bankFee, setBankFee] = React.useState(0.6);
    const { theme, toggleTheme } = useTheme();
    const { user, deleteAccount } = useAuth();
    const [confirmDelete, setConfirmDelete] = React.useState(false);
    const [deleteInput, setDeleteInput] = React.useState('');
    const [deleting, setDeleting] = React.useState(false);
    const [deleteError, setDeleteError] = React.useState<string | null>(null);
    const dialogRef = React.useRef<HTMLDivElement>(null);
    useFocusTrap(isOpen, dialogRef, onClose);

    if (!isOpen) return null;

    const handleSave = () => {
        toast.success('Configuración guardada', {
            description: 'Tus preferencias han sido actualizadas.'
        });
        onClose();
    };

    const handleDeleteAccount = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!deleteInput.trim() || deleting) return;
        setDeleting(true);
        setDeleteError(null);
        const payload = deleteInput.trim() === 'ELIMINAR'
            ? { confirm: 'ELIMINAR' }
            : { password: deleteInput };
        const result = await deleteAccount(payload);
        setDeleting(false);
        if (result.ok) {
            toast.success('Cuenta eliminada', { description: 'Todos tus datos fueron borrados.' });
            onClose();
        } else {
            setDeleteError(result.error || 'No se pudo eliminar la cuenta.');
        }
    };

    return (
        <div ref={dialogRef} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in" role="dialog" aria-modal="true" aria-label="Configuración">
            <div className="glass-panel w-full max-w-md p-0 overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                    <h3 className="text-lg font-bold text-white">Configuración</h3>
                    <button onClick={onClose} aria-label="Cerrar" className="text-slate-400 hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-6">
                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-accent-primary uppercase tracking-widest flex items-center gap-2">
                            <Shield size={14} /> General
                        </h4>

                        <div className="space-y-2">
                            <p className="text-sm text-slate-300">Tema de la aplicación</p>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    onClick={() => theme === 'light' && toggleTheme()}
                                    className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-2 ${theme === 'dark'
                                            ? 'bg-accent-primary/20 border-accent-primary text-white'
                                            : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                                        }`}
                                >
                                    <Moon size={14} />
                                    Dark Pro
                                </button>
                                <button
                                    onClick={() => theme === 'dark' && toggleTheme()}
                                    className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all flex items-center justify-center gap-2 ${theme === 'light'
                                            ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                                            : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                                        }`}
                                >
                                    <Sun size={14} />
                                    Light
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h4 className="text-xs font-bold text-accent-secondary uppercase tracking-widest flex items-center gap-2">
                            <Percent size={14} /> Valores por Defecto
                        </h4>

                        <div className="space-y-2">
                            <label htmlFor="settings-bank-fee" className="text-sm text-slate-300 flex justify-between">
                                Comisión Bancaria
                                <span className="text-xs text-slate-500">Impuesto al cheque, etc.</span>
                            </label>
                            <div className="relative">
                                <input
                                    id="settings-bank-fee"
                                    type="number"
                                    value={bankFee}
                                    onChange={(e) => setBankFee(parseFloat(e.target.value))}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2 pl-3 pr-8 text-white focus:border-accent-primary/50 outline-none transition-colors"
                                />
                                <span className="absolute right-3 top-2 text-slate-500 text-sm">%</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-sm text-slate-300 flex justify-between">
                                Idioma
                            </p>
                            <div className="flex items-center gap-2 p-2 bg-white/5 rounded-lg border border-white/5 text-slate-400 text-sm">
                                <Globe size={16} />
                                Español (Argentina)
                            </div>
                        </div>
                    </div>

                    {/* Zona de peligro: eliminar cuenta */}
                    {user && (
                        <div className="space-y-3 pt-2 border-t border-red-500/10">
                            <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest flex items-center gap-2">
                                <AlertTriangle size={14} /> Zona de peligro
                            </h4>
                            {!confirmDelete ? (
                                <button
                                    onClick={() => setConfirmDelete(true)}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-sm font-medium transition-all"
                                >
                                    <Trash2 size={14} />
                                    Eliminar cuenta
                                </button>
                            ) : (
                                <form onSubmit={handleDeleteAccount} className="space-y-3 p-3 rounded-xl bg-red-500/5 border border-red-500/20">
                                    <p className="text-xs text-slate-300 leading-relaxed">
                                        Esta acción es <strong className="text-red-400">permanente</strong>: se borran tu cuenta,
                                        portfolio, alertas y claves de exchange.
                                    </p>
                                    <label className="block text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                                        Ingresá tu contraseña para confirmar
                                        <span className="block font-normal normal-case text-slate-600 mt-0.5">
                                            ¿Cuenta de Google sin contraseña? Escribí ELIMINAR.
                                        </span>
                                    </label>
                                    <input
                                        type="password"
                                        value={deleteInput}
                                        onChange={e => setDeleteInput(e.target.value)}
                                        placeholder="Contraseña o ELIMINAR"
                                        required
                                        aria-label="Confirmación para eliminar cuenta"
                                        className="w-full bg-white/5 border border-red-500/30 rounded-lg py-2 px-3 text-sm text-white focus:border-red-500/60 outline-none transition-colors placeholder-slate-600"
                                    />
                                    {deleteError && (
                                        <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                                            {deleteError}
                                        </p>
                                    )}
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => { setConfirmDelete(false); setDeleteInput(''); setDeleteError(null); }}
                                            className="flex-1 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/5 border border-white/10 transition-colors"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={!deleteInput.trim() || deleting}
                                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-500 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {deleting ? <Loader size={12} className="animate-spin" /> : <Trash2 size={12} />}
                                            Eliminar definitivamente
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-white/5 bg-white/[0.02] flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 rounded-lg text-sm font-bold bg-accent-primary hover:bg-blue-600 text-white shadow-lg shadow-blue-500/20 transition-all flex items-center gap-2"
                    >
                        <Save size={16} />
                        Guardar Cambios
                    </button>
                </div>
            </div>
        </div>
    );
};
