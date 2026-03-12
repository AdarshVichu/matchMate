import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const submitReportApi = async (reportData) => {
    const { data } = await axios.post('http://localhost:5000/api/reports', reportData);
    return data;
};

const ReportModal = ({ isOpen, onClose, targetUserId, targetUserName }) => {
    const [type, setType] = useState('report');
    const [reason, setReason] = useState('inappropriate_content');
    const [message, setMessage] = useState('');
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: submitReportApi,
        onSuccess: () => {
            alert('Submitted successfully! Thank you for your feedback.');
            onClose();
            setMessage('');
            queryClient.invalidateQueries(['adminStats']);
        },
        onError: (err) => {
            console.error(err);
            alert('Failed to submit. Please try again.');
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        mutation.mutate({
            targetUserId,
            type,
            reason: type === 'report' ? reason : undefined,
            message
        });
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-[3rem] w-full max-w-md shadow-2xl shadow-black/10 border border-[#FC6C85]/20 overflow-hidden animate-in fade-in zoom-in duration-300 relative">
                {/* Decoration */}
                <div className="absolute top-0 left-0 w-32 h-32 bg-[#FC6C85]/5 rounded-full blur-3xl pointer-events-none"></div>

                <div className="p-8 border-b border-[#FC6C85]/10 flex justify-between items-center bg-gray-50/50">
                    <h2 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight">
                        {type === 'report' ? `Report: ${targetUserName}` : 'Feedback'}
                    </h2>
                    <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-[#FC6C85]/10 text-[#FC6C85] hover:bg-[#FC6C85] hover:text-white transition duration-300 font-bold">
                        ✕
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    <div className="flex gap-4 p-1.5 bg-gray-50 border border-[#FC6C85]/10 rounded-2xl">
                        <button
                            type="button"
                            onClick={() => setType('report')}
                            className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest rounded-xl transition-all duration-300 ${type === 'report' ? 'bg-[#FC6C85] text-white shadow-lg shadow-[#FC6C85]/10' : 'text-[#FC6C85]/40 hover:text-[#FC6C85]'}`}
                        >
                            Report User
                        </button>
                        <button
                            type="button"
                            onClick={() => setType('feedback')}
                            className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest rounded-xl transition-all duration-300 ${type === 'feedback' ? 'bg-[#FC6C85] text-white shadow-lg shadow-[#FC6C85]/20' : 'text-[#FC6C85]/40 hover:text-[#FC6C85]'}`}
                        >
                            Feedback
                        </button>
                    </div>

                    {type === 'report' && (
                        <div className="space-y-2">
                            <label className="block text-xs font-bold text-[#FC6C85] uppercase tracking-widest ml-4">Reason</label>
                            <div className="relative">
                                <select
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    className="w-full p-4 bg-gray-50 border border-[#FC6C85]/10 rounded-2xl text-[#444444] font-bold focus:border-[#FC6C85] outline-none transition appearance-none"
                                >
                                    <option value="inappropriate_content">Inappropriate Content</option>
                                    <option value="harassment">Harassment</option>
                                    <option value="fake_profile">Fake Profile</option>
                                    <option value="spam">Spam</option>
                                    <option value="other">Other</option>
                                </select>
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[#FC6C85]">
                                    ▼
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="block text-xs font-bold text-[#FC6C85] uppercase tracking-widest ml-4">
                            {type === 'report' ? 'Details' : 'Message'}
                        </label>
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                            placeholder={type === 'report' ? "Explain the breach of conduct..." : "Share your experience or suggestions..."}
                            className="w-full p-4 bg-gray-50 border border-[#FC6C85]/10 rounded-2xl text-[#444444] font-medium focus:border-[#FC6C85] outline-none transition min-h-[140px] resize-none"
                        ></textarea>
                    </div>

                    <button
                        type="submit"
                        disabled={mutation.isLoading}
                        className="w-full bg-[#444444] text-white font-black uppercase tracking-[0.2em] text-sm py-6 rounded-3xl hover:bg-[#FC6C85] transition shadow-2xl shadow-gray-200 disabled:opacity-50 active:scale-95"
                    >
                        {mutation.isLoading ? 'SUBMITTING...' : 'SUBMIT'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ReportModal;
