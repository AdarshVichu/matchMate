import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const fetchAdminStats = async () => {
    const { data } = await axios.get('http://localhost:5000/api/admin/stats');
    return data;
};

const fetchAdminUsers = async () => {
    const { data } = await axios.get('http://localhost:5000/api/admin/users');
    return data;
};

const fetchAdminReports = async () => {
    const { data } = await axios.get('http://localhost:5000/api/reports');
    return data;
};

const deleteUserApi = async (id) => {
    const { data } = await axios.delete(`http://localhost:5000/api/admin/users/${id}`);
    return data;
};

const updateReportStatusApi = async ({ id, status }) => {
    const { data } = await axios.put(`http://localhost:5000/api/reports/${id}`, { status });
    return data;
};

const toggleBlockApi = async (id) => {
    const { data } = await axios.put(`http://localhost:5000/api/admin/users/${id}/block`);
    return data;
};

const fetchAdminInterests = async () => {
    const { data } = await axios.get('http://localhost:5000/api/interests');
    return data;
};

const createInterestApi = async (interestData) => {
    const { data } = await axios.post('http://localhost:5000/api/interests', interestData, {
        headers: { 'x-auth-token': localStorage.getItem('token') }
    });
    return data;
};

const updateInterestApi = async ({ id, ...interestData }) => {
    const { data } = await axios.put(`http://localhost:5000/api/interests/${id}`, interestData, {
        headers: { 'x-auth-token': localStorage.getItem('token') }
    });
    return data;
};

const deleteInterestApi = async (id) => {
    const { data } = await axios.delete(`http://localhost:5000/api/interests/${id}`, {
        headers: { 'x-auth-token': localStorage.getItem('token') }
    });
    return data;
};

const AdminDashboard = () => {
    const queryClient = useQueryClient();
    const [searchTerm, setSearchTerm] = useState('');

    const { data: stats, isLoading: statsLoading } = useQuery({
        queryKey: ['adminStats'],
        queryFn: fetchAdminStats,
    });

    const { data: users, isLoading: usersLoading } = useQuery({
        queryKey: ['adminUsers'],
        queryFn: fetchAdminUsers,
    });

    const { data: reports, isLoading: reportsLoading } = useQuery({
        queryKey: ['adminReports'],
        queryFn: fetchAdminReports,
    });

    const { data: interests, isLoading: interestsLoading } = useQuery({
        queryKey: ['adminInterests'],
        queryFn: fetchAdminInterests,
    });

    const [isInterestModalOpen, setIsInterestModalOpen] = useState(false);
    const [editingInterest, setEditingInterest] = useState(null);
    const [interestForm, setInterestForm] = useState({ label: '', options: '' });

    const deleteMutation = useMutation({
        mutationFn: deleteUserApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['adminUsers']);
            queryClient.invalidateQueries(['adminStats']);
            alert('User deleted successfully');
        },
        onError: (err) => {
            console.error(err);
            alert('Failed to delete user');
        }
    });

    const statusMutation = useMutation({
        mutationFn: updateReportStatusApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['adminReports']);
        },
    });

    const blockMutation = useMutation({
        mutationFn: toggleBlockApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['adminUsers']);
        },
    });

    const createInterestMutation = useMutation({
        mutationFn: createInterestApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['adminInterests']);
            setIsInterestModalOpen(false);
            setInterestForm({ label: '', options: '' });
        },
    });

    const updateInterestMutation = useMutation({
        mutationFn: updateInterestApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['adminInterests']);
            setIsInterestModalOpen(false);
            setEditingInterest(null);
            setInterestForm({ label: '', options: '' });
        },
    });

    const deleteInterestMutation = useMutation({
        mutationFn: deleteInterestApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['adminInterests']);
        },
    });

    const filteredUsers = users?.filter(u =>
        u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleDelete = (id) => {
        if (window.confirm('Are you sure you want to delete this user?')) {
            deleteMutation.mutate(id);
        }
    };

    if (statsLoading || usersLoading || interestsLoading) return (
        <div className="flex justify-center items-center h-screen bg-[#FDFDFD]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FC6C85] shadow-[0_0_15px_rgba(252,108,133,0.3)]"></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#FDFDFD] p-8">
            <div className="max-w-7xl mx-auto space-y-12">
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 py-8 border-b border-[#FC6C85]/10">
                    <div>
                        <h1 className="text-4xl font-extrabold text-[#444444] tracking-tight uppercase">Admin <span className="text-[#FC6C85]">Command</span></h1>
                        <p className="text-xs font-bold text-[#FC6C85] uppercase tracking-[0.3em] mt-3">Monitoring ecosystem health & integrity</p>
                    </div>
                </header>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {[
                        { label: 'Total Members', value: stats?.userCount || 0, icon: '👥', color: 'bg-[#FC6C85]' },
                        { label: 'New Today', value: stats?.newUsersToday || 0, icon: '✨', color: 'bg-[#FC6C85]' },
                        { label: 'Connections', value: stats?.matchCount || 0, icon: '💖', color: 'bg-[#FC6C85]' },
                        { label: 'Matches Today', value: stats?.matchesToday || 0, icon: '🔥', color: 'bg-[#FFAAA7]' },
                    ].map((m, i) => (
                        <div key={i} className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-black/5 border border-[#FC6C85]/5 group hover:border-[#FC6C85]/20 transition-all duration-500">
                            <div className="flex items-start justify-between mb-6">
                                <div className={`${m.color} w-16 h-16 rounded-2xl flex items-center justify-center text-2xl shadow-2xl shadow-gray-200 group-hover:scale-110 transition-transform duration-500`}>
                                    {m.icon}
                                </div>
                                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Live</span>
                            </div>
                            <div className="text-4xl font-black text-[#444444] tracking-tighter mb-2">{m.value}</div>
                            <div className="text-[10px] font-bold text-[#444444]/40 uppercase tracking-[0.2em]">{m.label}</div>
                        </div>
                    ))}
                </div>

                {/* Interests Management Section */}
                <div className="bg-white rounded-[3rem] border border-[#FC6C85]/10 overflow-hidden shadow-xl shadow-black/5">
                    <div className="p-8 border-b border-[#FC6C85]/5 bg-gray-50/50 flex justify-between items-center">
                        <div>
                            <h2 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight">Interest <span className="text-[#FC6C85]">Taxonomy</span></h2>
                            <p className="text-[10px] font-bold text-[#FC6C85]/40 uppercase tracking-widest mt-1">Manage global user preferences</p>
                        </div>
                        <button
                            onClick={() => {
                                setEditingInterest(null);
                                setInterestForm({ label: '', options: '' });
                                setIsInterestModalOpen(true);
                            }}
                            className="bg-[#FC6C85] text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-[#FC6C85]/90 transition-all flex items-center gap-2 group"
                        >
                            <span className="text-lg group-hover:rotate-90 transition-transform">+</span>
                            Assign Category
                        </button>
                    </div>
                    <div className="p-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {interests?.map((interest) => (
                                <div key={interest._id} className="p-6 rounded-[2rem] border border-[#FC6C85]/10 bg-gray-50/30 hover:bg-[#FC6C85]/5 transition-all group">
                                    <div className="flex justify-between items-start mb-4">
                                        <h3 className="text-sm font-black text-[#444444] uppercase tracking-tight">{interest.label}</h3>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => {
                                                    setEditingInterest(interest);
                                                    setInterestForm({ label: interest.label, options: interest.options.join(', ') });
                                                    setIsInterestModalOpen(true);
                                                }}
                                                className="text-[10px] font-bold text-[#FC6C85] uppercase opacity-40 hover:opacity-100 transition-opacity"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => {
                                                    if (window.confirm(`Delete ${interest.label}?`)) {
                                                        deleteInterestMutation.mutate(interest._id);
                                                    }
                                                }}
                                                className="text-[10px] font-bold text-red-400 uppercase opacity-40 hover:opacity-100 transition-opacity"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {interest.options.map((opt, i) => (
                                            <span key={i} className="px-3 py-1 bg-white border border-[#FC6C85]/5 rounded-full text-[9px] font-bold text-[#444444]/60 uppercase tracking-widest">
                                                {opt}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    {/* User Management */}
                    <div className="bg-white rounded-[3rem] border border-[#FC6C85]/10 overflow-hidden shadow-xl shadow-black/5">
                        <div className="p-8 border-b border-[#FC6C85]/5 bg-gray-50/50 space-y-4">
                            <div className="flex justify-between items-center">
                                <h2 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight">User <span className="text-[#FC6C85]">Registry</span></h2>
                                <span className="bg-[#FC6C85]/10 text-[#FC6C85] px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest border border-[#FC6C85]/20">
                                    Total: {users?.length || 0}
                                </span>
                            </div>
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search by name or email..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full bg-white border border-[#FC6C85]/10 rounded-2xl px-6 py-3 text-sm focus:outline-none focus:border-[#FC6C85]/40 transition shadow-sm"
                                />
                                <span className="absolute right-6 top-1/2 -translate-y-1/2 opacity-30">🔍</span>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-gray-50/50 text-[#FC6C85] text-[10px] uppercase font-black tracking-widest">
                                    <tr className="border-b border-[#FC6C85]/10">
                                        <th className="px-8 py-6">Identity</th>
                                        <th className="px-8 py-6 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#FC6C85]/5">
                                    {filteredUsers?.map((u) => (
                                        <tr key={u._id} className={`hover:bg-[#FC6C85]/5 transition ${u.isBlocked ? 'bg-red-50/30' : ''}`}>
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${u.isBlocked ? 'bg-gray-200 text-gray-500' : 'bg-[#FC6C85]/10 text-[#FC6C85]'}`}>
                                                        {u.name?.[0]}
                                                    </div>
                                                    <div>
                                                        <div className={`font-bold tracking-tight ${u.isBlocked ? 'text-gray-400 line-through' : 'text-[#444444]'}`}>
                                                            {u.name} {u.isBlocked && <span className="text-[8px] font-black text-red-500 ml-2 uppercase tracking-widest border border-red-200 px-1.5 py-0.5 rounded">Blocked</span>}
                                                        </div>
                                                        <div className="text-[10px] font-bold text-[#444444]/40 uppercase tracking-widest">{u.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={() => blockMutation.mutate(u._id)}
                                                        disabled={blockMutation.isLoading || u.role === 'admin'}
                                                        className={`px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition active:scale-95 ${u.isBlocked ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-orange-500 text-white hover:bg-orange-600'}`}
                                                    >
                                                        {u.isBlocked ? 'Unblock' : 'Block'}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(u._id)}
                                                        disabled={deleteMutation.isLoading || u.role === 'admin'}
                                                        className="bg-[#444444] text-white px-4 py-2.5 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-red-600 transition disabled:opacity-30 active:scale-95"
                                                    >
                                                        Evict
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Reports Section */}
                    <div className="bg-white rounded-[3rem] border border-[#FC6C85]/10 overflow-hidden flex flex-col h-[700px] shadow-xl shadow-black/5">
                        <div className="p-8 border-b border-[#FC6C85]/5 flex justify-between items-center bg-gray-50/50">
                            <h2 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight">Incident <span className="text-[#FC6C85]">Signals</span></h2>
                            <span className="bg-[#FFAAA7]/10 text-[#FFAAA7] px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest border border-[#FFAAA7]/20">
                                New: {reports?.filter(r => r.status === 'pending').length || 0}
                            </span>
                        </div>
                        <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-hide">
                            {reportsLoading ? (
                                <div className="text-center py-20 text-[#FC6C85]/30 font-black uppercase tracking-widest text-xs">Processing signals...</div>
                            ) : reports?.length > 0 ? (
                                reports.map((report) => (
                                    <div key={report._id} className={`p-6 rounded-[2rem] border ${report.status === 'pending' ? 'bg-[#FC6C85]/5 border-[#FC6C85]/20' : 'bg-gray-50/50 border-[#FC6C85]/5 opacity-60'}`}>
                                        <div className="flex justify-between items-start mb-4">
                                            <span className={`text-[10px] uppercase font-black px-4 py-1.5 rounded-full tracking-widest ${report.type === 'report' ? 'bg-[#FC6C85] text-white' : 'bg-white text-[#FC6C85] border border-[#FC6C85]/20'}`}>
                                                {report.type}
                                            </span>
                                            <span className="text-[10px] text-gray-300 font-bold uppercase tracking-widest">
                                                {new Date(report.createdAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <div className="text-[10px] font-bold text-[#444444]/60 mb-2 uppercase tracking-tight">
                                            Origin: <span className="text-[#FC6C85]">{report.reporter?.name}</span>
                                        </div>
                                        {report.targetUser && (
                                            <div className="text-[10px] text-[#444444]/40 font-bold mb-4 uppercase tracking-[0.1em]">
                                                Target: {report.targetUser.name} • Cause: {report.reason}
                                            </div>
                                        )}
                                        <p className="text-sm text-[#444444]/80 bg-white/50 p-4 rounded-2xl border border-[#FC6C85]/5 mb-6 leading-relaxed">
                                            "{report.message}"
                                        </p>
                                        {report.status === 'pending' ? (
                                            <div className="flex gap-3">
                                                <button
                                                    onClick={() => statusMutation.mutate({ id: report._id, status: 'resolved' })}
                                                    className="flex-1 bg-[#444444] text-white py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-[#FC6C85] transition"
                                                >
                                                    Resolve
                                                </button>
                                                <button
                                                    onClick={() => statusMutation.mutate({ id: report._id, status: 'dismissed' })}
                                                    className="flex-1 bg-transparent border border-[#FC6C85]/20 text-[#FC6C85]/40 py-4 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-[#FC6C85]/5 hover:text-[#FC6C85] transition"
                                                >
                                                    Dismiss
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="text-[10px] font-black text-[#FC6C85]/20 text-center uppercase tracking-[0.3em] py-3 border-t border-[#FC6C85]/5">
                                                ARCHIVED: {report.status}
                                            </div>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-20 text-[#FC6C85]/10 font-black uppercase tracking-widest text-xs">No signals detected</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            {/* Interest Modal */}
            {isInterestModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsInterestModalOpen(false)}></div>
                    <div className="bg-white w-full max-w-md rounded-[3rem] p-10 relative shadow-2xl border border-[#FC6C85]/10 animate-in fade-in zoom-in duration-300">
                        <h2 className="text-2xl font-black text-[#444444] uppercase tracking-tight mb-8">
                            {editingInterest ? 'Refine' : 'Add'} <span className="text-[#FC6C85]">Category</span>
                        </h2>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            const optionsArray = interestForm.options.split(',').map(s => s.trim()).filter(s => s !== '');
                            if (editingInterest) {
                                updateInterestMutation.mutate({ id: editingInterest._id, label: interestForm.label, options: optionsArray });
                            } else {
                                createInterestMutation.mutate({ label: interestForm.label, options: optionsArray });
                            }
                        }} className="space-y-6">
                            <div className="space-y-2">
                                <label className="block text-[10px] font-black text-[#444444]/40 uppercase tracking-widest ml-4">Label Name</label>
                                <input
                                    type="text"
                                    value={interestForm.label}
                                    onChange={(e) => setInterestForm({ ...interestForm, label: e.target.value })}
                                    className="w-full bg-gray-50 border border-[#FC6C85]/10 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-[#FC6C85]/40 transition shadow-sm font-bold text-[#444444]"
                                    placeholder="e.g. 🎨 Arts & Crafts"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="block text-[10px] font-black text-[#444444]/40 uppercase tracking-widest ml-4">Options (comma separated)</label>
                                <textarea
                                    value={interestForm.options}
                                    onChange={(e) => setInterestForm({ ...interestForm, options: e.target.value })}
                                    className="w-full bg-gray-50 border border-[#FC6C85]/10 rounded-2xl px-6 py-4 text-sm focus:outline-none focus:border-[#FC6C85]/40 transition shadow-sm font-bold text-[#444444] min-h-[120px]"
                                    placeholder="Painting, Sculpture, Pottery..."
                                    required
                                />
                            </div>
                            <div className="pt-4 flex gap-4">
                                <button
                                    type="submit"
                                    className="flex-1 bg-[#444444] text-white py-4 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#FC6C85] transition-all"
                                >
                                    {editingInterest ? 'Update' : 'Launch'} Category
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsInterestModalOpen(false)}
                                    className="px-6 py-4 border border-[#FC6C85]/20 rounded-xl text-[10px] font-black uppercase tracking-widest text-[#FC6C85] hover:bg-[#FC6C85]/5 transition-all"
                                >
                                    Abort
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
