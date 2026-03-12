import { motion, AnimatePresence } from 'framer-motion';

const ToastItem = ({ toast, onRemove }) => {
    return (
        <motion.div
            initial={{ opacity: 0, x: 100, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.9 }}
            className="bg-white/90 backdrop-blur-2xl border border-[#FC6C85]/20 p-5 rounded-[2rem] shadow-2xl shadow-black/5 flex items-center gap-4 w-80 relative overflow-hidden group"
        >
            {/* Top Glow */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#FC6C85]/20 to-transparent"></div>

            <div className="relative flex-shrink-0">
                <img
                    src={toast.photo ? `http://localhost:5000${toast.photo}` : 'https://via.placeholder.com/50'}
                    alt={toast.title}
                    className="w-12 h-12 rounded-2xl object-cover shadow-lg border border-white"
                />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
            </div>

            <div className="flex-1 min-w-0">
                <h4 className="text-xs font-black text-[#444444] uppercase tracking-tight truncate">{toast.title}</h4>
                <p className="text-xs font-medium text-gray-500 truncate mt-1 leading-relaxed">
                    {toast.message}
                </p>
                <div className="text-[8px] font-black text-[#FC6C85] uppercase tracking-widest mt-2">New Message</div>
            </div>

            <button
                onClick={() => onRemove(toast.id)}
                className="p-2 text-gray-300 hover:text-[#FC6C85] transition-colors"
            >
                ✕
            </button>
        </motion.div>
    );
};

const ToastContainer = ({ toasts, removeToast }) => {
    return (
        <div className="fixed top-12 right-8 z-[100] flex flex-col gap-4 pointer-events-none">
            <div className="pointer-events-auto flex flex-col gap-4">
                <AnimatePresence>
                    {toasts.map((toast) => (
                        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default ToastContainer;
