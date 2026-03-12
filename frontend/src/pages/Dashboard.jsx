import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import ReportModal from '../components/ReportModal';
import { motion, AnimatePresence } from 'framer-motion';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';

const fetchFeed = async () => {
    const { data } = await axios.get('http://localhost:5000/api/matches/feed');
    return data;
};

const fetchUserStats = async () => {
    const { data } = await axios.get('http://localhost:5000/api/users/stats');
    return data;
};

const fetchMatches = async () => {
    const { data } = await axios.get('http://localhost:5000/api/matches');
    return data;
};

const swipeApi = async ({ targetUserId, action }) => {
    const { data } = await axios.post('http://localhost:5000/api/matches/swipe', {
        targetUserId,
        action
    });
    return data;
};

const undoApi = async () => {
    const { data } = await axios.post('http://localhost:5000/api/matches/undo');
    return data;
};

const boostApi = async () => {
    const { data } = await axios.post('http://localhost:5000/api/matches/boost');
    return data;
};



const Dashboard = () => {
    const { user } = useSelector((state) => state.auth);
    const navigate = useNavigate();

    useEffect(() => {
        if (user?.role === 'admin') {
            navigate('/admin');
        }
    }, [user, navigate]);

    const queryClient = useQueryClient();
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
    const [lastTapTime, setLastTapTime] = useState(0);
    const [isDoubleTapped, setIsDoubleTapped] = useState(false);
    const [isInterestsExpanded, setIsInterestsExpanded] = useState(false);
    const [swipeX, setSwipeX] = useState(0);
    const [swipeY, setSwipeY] = useState(0);
    const { showToast } = useToast();
    const { uniqueUnreadUsersCount } = useNotifications();

    const { data: feed, isLoading: feedLoading, refetch } = useQuery({
        queryKey: ['feed'],
        queryFn: fetchFeed,
        staleTime: 0,
    });

    const { data: stats } = useQuery({
        queryKey: ['userStats'],
        queryFn: fetchUserStats,
    });

    const { data: matches } = useQuery({
        queryKey: ['matches'],
        queryFn: fetchMatches,
    });

    // Reset media index when user changes
    useEffect(() => {
        setIsInterestsExpanded(false);
        setCurrentMediaIndex(0);
        setIsDoubleTapped(false);
    }, [feed?.[0]?._id]);

    const activeUser = feed && feed.length > 0 ? feed[0] : null;

    // Combine media for easier pagination
    const allMedia = activeUser ? [
        ...(activeUser.videos || []).map(v => ({ type: 'video', url: v })),
        ...(activeUser.photos || []).map(p => ({ type: 'photo', url: p }))
    ] : [];



    // remove all the super like functionality

    const resetFeedMutation = useMutation({
        mutationFn: async () => {
            const { data } = await axios.post('http://localhost:5000/api/matches/reset-feed');
            return data;
        },
        onSuccess: () => {
            showToast('Feed Reset', 'You can now explore profiles again!', '✨');
            refetch();
        },
        onError: () => {
            showToast('Error', 'Failed to reset feed', '❌');
        }
    });

    const handleMediaNext = () => {
        if (currentMediaIndex < allMedia.length - 1) {
            setCurrentMediaIndex(prev => prev + 1);
        }
    };

    const handleMediaPrev = () => {
        if (currentMediaIndex > 0) {
            setCurrentMediaIndex(prev => prev - 1);
        }
    };

    const handleDoubleTap = () => {
        const now = Date.now();
        if (now - lastTapTime < 300) {
            setIsDoubleTapped(true);
            setTimeout(() => setIsDoubleTapped(false), 3000); // Reset after 3 seconds
        }
        setLastTapTime(now);
    };

    const [showLimitModal, setShowLimitModal] = useState(false);

    const swipeMutation = useMutation({
        mutationFn: swipeApi,
        onSuccess: (data) => {
            queryClient.invalidateQueries(['userStats']);
            if (data.match) {
                showToast('Match!', `It's a Match with ${activeUser?.name}!`, '❤️');
                queryClient.invalidateQueries(['matches']);
            }
        },
        onError: (err) => {
            if (err.response?.status === 403) {
                if (err.response?.data?.limitReached) {
                    setShowLimitModal(true);
                }
            }
        }
    });
    
    const rewindMutation = useMutation({
        mutationFn: undoApi,
        onSuccess: (data) => {
            queryClient.invalidateQueries(['feed']);
            queryClient.invalidateQueries(['userStats']);
        },
        onError: (err) => {
            showToast('Error', err.response?.data?.message || 'Cannot undo', '❌');
        }
    });
    

    const boostMutation = useMutation({
        mutationFn: boostApi,
        onSuccess: (data) => {
            showToast('Boost Active!', 'Your profile is now at the top for 30 mins', '⚡');
            queryClient.invalidateQueries(['userStats']);
        },
        onError: (err) => {
            showToast('Error', err.response?.data?.message || 'Cannot boost', '❌');
        }
    });

    const isSubscribed = user?.subscriptionType !== 'none' && new Date(user?.subscriptionEndDate) > new Date();
    const isBoosted = stats?.boostUntil && new Date(stats.boostUntil) > new Date();

    const handleSwipe = async (dir) => {
        if (!activeUser) return;

        let action = dir === 'right' ? 'like' : 'pass';
        swipeMutation.mutate({
            targetUserId: activeUser._id,
            action
        });
        queryClient.setQueryData(['feed'], (oldFeed) => oldFeed ? oldFeed.slice(1) : []);
    };

    const handleRewind = () => {
        if (!isSubscribed) {
            showToast('Premium Feature', 'Upgrade to rewind your swipes!', '⭐');
            navigate('/subscription');
            return;
        }
        rewindMutation.mutate();
    };



    if (feedLoading) return (
        <div className="flex justify-center items-center h-screen bg-[#FDFDFD]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FC6C85] shadow-[0_0_15px_rgba(252,108,133,0.3)]"></div>
        </div>
    );

    return (
        <div className="min-h-[calc(100vh-64px)] bg-[#FDFDFD] flex flex-col lg:flex-row">
            {/* Sidebar / Stats Panel */}
            <div className="w-full lg:w-80 bg-white border-r border-[#FC6C85]/10 p-8 flex flex-col gap-10 shrink-0 relative overflow-hidden shadow-xl shadow-black/5">
                {/* Decoration */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#FC6C85]/5 rounded-full blur-3xl"></div>

                <div className="flex items-center gap-5 relative z-10">
                    <div className="relative">
                        <img
                            src={stats?.user?.photos?.[0] ? `http://localhost:5000${stats.user.photos[0]}` : 'https://via.placeholder.com/60'}
                            className="w-20 h-20 rounded-[2rem] object-cover border-2 border-[#FC6C85] p-1 shadow-2xl shadow-[#FC6C85]/10"
                            alt="Profile"
                        />
                        <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 border-4 border-white rounded-full"></div>
                    </div>
                    <div>
                        <h2 className="font-bold text-gray-900 text-xl tracking-tight uppercase">{stats?.user?.name || 'User'}</h2>
                        <div className="flex items-center gap-1.5 mt-1">
                            <span className="w-2 h-2 bg-[#FC6C85] rounded-full animate-pulse"></span>
                            <span className="text-xs font-extrabold text-[#FC6C85] uppercase tracking-widest bg-[#FC6C85]/10 px-3 py-1 rounded-md">
                                {isSubscribed ? `${user.subscriptionType} Member` : 'Verified Member'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Premium Banner */}
                {!isSubscribed && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-gradient-to-br from-[#FC6C85] to-[#FFAAA7] p-6 rounded-[2rem] text-white relative overflow-hidden group cursor-pointer shadow-lg shadow-[#FC6C85]/20"
                        onClick={() => navigate('/subscription')}
                    >
                        <div className="relative z-10">
                            <h3 className="font-black uppercase tracking-tighter text-lg leading-tight">Go Premium</h3>
                            <p className="text-[10px] font-bold opacity-80 uppercase tracking-widest mt-1">Unlock Unlimited Likes</p>
                        </div>
                        <span className="absolute -bottom-2 -right-2 text-6xl opacity-20 group-hover:scale-110 transition-transform">💎</span>
                    </motion.div>
                )}

                {/* Profile Completeness */}
                <div className="relative z-10">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-xs font-extrabold text-[#444444]/60 uppercase tracking-[0.2em]">Profile Strength</span>
                        <span className="text-sm font-bold text-[#FC6C85]">{stats?.completeness || 0}%</span>
                    </div>
                    <div className="h-2.5 w-full bg-gray-50 rounded-full overflow-hidden border border-[#FC6C85]/10">
                        <div
                            className="h-full bg-gradient-to-r from-[#FC6C85] to-[#FFAAA7] transition-all duration-1000 shadow-sm"
                            style={{ width: `${stats?.completeness || 0}%` }}
                        ></div>
                    </div>
                    {stats?.completeness < 100 && (
                        <p className="text-xs text-gray-600 mt-4 font-bold uppercase tracking-tight">Complete your profile to find better matches</p>
                    )}
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-2 gap-4 relative z-10">
                    <div className="bg-gray-50 p-5 rounded-3xl border border-[#FC6C85]/10 hover:border-[#FC6C85]/30 transition group">
                        <div className="text-3xl font-bold text-[#444444] group-hover:text-[#FC6C85] transition">{stats?.matchCount || 0}</div>
                        <div className="text-xs uppercase font-extrabold text-[#444444]/30 tracking-widest mt-2">Matches</div>
                    </div>
                    <div className="bg-gray-50 p-5 rounded-3xl border border-[#FC6C85]/10 hover:border-[#FC6C85]/30 transition group cursor-pointer" onClick={() => navigate('/chat')}>
                        <div className="text-3xl font-bold text-[#444444] group-hover:text-[#FC6C85] transition">{uniqueUnreadUsersCount || 0}</div>
                        <div className="text-xs uppercase font-extrabold text-[#444444]/30 tracking-widest mt-2">New Chats</div>
                    </div>
                </div>



                {/* Navigation Links */}
                <nav className="flex flex-col gap-3 mt-auto relative z-10">
                    <button
                        onClick={() => navigate('/chat')}
                        className="relative flex items-center gap-4 p-5 text-white bg-[#444444] hover:bg-[#FC6C85] rounded-2xl transition font-black uppercase tracking-[0.1em] text-[10px] shadow-xl shadow-black/5 border border-transparent group"
                    >
                        <span className="text-xl group-hover:scale-110 transition-transform">💬</span> Chat Center
                        {uniqueUnreadUsersCount > 0 && (
                            <span className="absolute -top-1 -right-1 bg-[#FC6C85] text-white text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-white animate-bounce shadow-lg shadow-[#FC6C85]/30">
                                {uniqueUnreadUsersCount}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => setIsFeedbackOpen(true)}
                        className="flex items-center gap-4 p-5 text-[#444444] hover:text-[#FC6C85] hover:bg-[#FC6C85]/5 rounded-2xl transition font-bold uppercase tracking-widest text-xs border border-transparent hover:border-[#FC6C85]/10"
                    >
                        <span className="text-xl">💬</span> Give Feedback
                    </button>
                </nav>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col items-center justify-center p-6 lg:p-12 bg-[#FAF9F6] overflow-hidden relative">
                {/* Background Texture */}
                <div className="absolute inset-0 opacity-[0.05] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #FC6C85 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>

                <AnimatePresence mode="wait">
                    {activeUser ? (
                        <motion.div
                            key={activeUser._id}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.02, transition: { duration: 0.3 } }}
                            className="w-full max-w-6xl h-[85vh] lg:h-[80vh] flex flex-col lg:flex-row bg-white rounded-[4rem] overflow-hidden shadow-2xl shadow-black/5 border-2 border-[#FC6C85]/10 transition-all duration-700 relative"
                        >
                            {/* Left Pane: Paginated Immersive Media */}
                            <div
                                className="w-full lg:w-1/2 h-[50vh] lg:h-full relative overflow-hidden group/image bg-black"
                                onClick={handleDoubleTap}
                            >
                                {/* Media Progress Bars */}
                                <div className="absolute top-4 inset-x-4 flex gap-1 z-50">
                                    {allMedia.map((_, i) => (
                                        <div key={i} className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: i < currentMediaIndex ? '100%' : i === currentMediaIndex ? '100%' : '0%' }}
                                                transition={{ duration: i === currentMediaIndex ? 5 : 0.3 }}
                                                className={`h-full bg-white`}
                                            ></motion.div>
                                        </div>
                                    ))}
                                </div>

                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={`${activeUser._id}-${currentMediaIndex}`}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        className="w-full h-full"
                                    >
                                        {allMedia[currentMediaIndex]?.type === 'video' ? (
                                            <video
                                                src={`http://localhost:5000${allMedia[currentMediaIndex].url}`}
                                                className="w-full h-full object-cover"
                                                autoPlay
                                                loop
                                                muted
                                                playsInline
                                            />
                                        ) : allMedia[currentMediaIndex]?.type === 'photo' ? (
                                            <img
                                                src={`http://localhost:5000${allMedia[currentMediaIndex].url}`}
                                                className="w-full h-full object-cover"
                                                alt={activeUser.name}
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                                <img src="https://placehold.co/800x1200" className="w-full h-full object-cover opacity-50" alt="Placeholder" />
                                            </div>
                                        )}
                                    </motion.div>
                                </AnimatePresence>

                                {/* Navigation Arrows */}
                                <div className="absolute inset-y-0 inset-x-0 flex items-center justify-between px-4 z-40 opacity-0 group-hover/image:opacity-100 transition-opacity">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleMediaPrev(); }}
                                        className={`w-12 h-12 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 flex items-center justify-center text-white hover:bg-white/40 transition-all ${currentMediaIndex === 0 ? 'invisible' : ''}`}
                                    >
                                        <span className="text-xl">←</span>
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleMediaNext(); }}
                                        className={`w-12 h-12 rounded-full bg-white/20 backdrop-blur-xl border border-white/30 flex items-center justify-center text-white hover:bg-white/40 transition-all ${currentMediaIndex === allMedia.length - 1 ? 'invisible' : ''}`}
                                    >
                                        <span className="text-xl">→</span>
                                    </button>
                                </div>

                                {/* Persistent Top Overlay: Name & Age */}
                                <div className="absolute top-8 left-8 z-20 pointer-events-none flex flex-col gap-3">
                                    <div className="bg-black/20 backdrop-blur-xl border border-white/20 px-8 py-4 rounded-[2rem] shadow-2xl transition-colors duration-700">
                                        <h2 className="text-4xl font-black text-white tracking-tighter flex items-end gap-3">
                                            {activeUser.name}
                                            <span className="text-xl font-medium text-white/70 mb-1">/ {activeUser.age}</span>
                                        </h2>
                                    </div>
                                </div>


                                {/* Swipe Indicators */}
                                <AnimatePresence>
                                    {(Math.abs(swipeX) > 20) && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{
                                                opacity: Math.min(Math.abs(swipeX) / 100, 1),
                                                scale: 0.8 + Math.min(Math.abs(swipeX) / 500, 0.2),
                                                rotate: swipeX > 0 ? 15 : -15
                                            }}
                                            exit={{ opacity: 0, scale: 0.5 }}
                                            className={`absolute top-20 ${swipeX < 0 ? 'left-20' : 'right-20'} z-50 pointer-events-none`}
                                        >
                                            <div className={`px-8 py-4 rounded-2xl border-4 font-black text-4xl uppercase tracking-widest ${swipeX > 0 ? 'border-rose-500 text-rose-500 bg-white/10 backdrop-blur-md' : 'border-gray-400 text-gray-400 bg-white/10 backdrop-blur-md'}`}>
                                                {swipeX > 0 ? 'LIKE' : 'PASS'}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Paginated Information Overlays - Only Bio now as others moved to right pane */}
                                <div className="absolute bottom-36 left-8 z-30 pointer-events-auto max-w-[85%]">
                                    <AnimatePresence mode="wait">
                                        {currentMediaIndex === 0 ? (
                                            <motion.div
                                                key="bio-overlay"
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -10 }}
                                                className="flex flex-col gap-3"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Biography</span>
                                                    <div className="h-px w-8 bg-white/20"></div>
                                                </div>
                                                <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-[2rem] shadow-2xl">
                                                    <p className="text-white text-sm font-medium leading-relaxed tracking-tight max-w-sm">
                                                        {activeUser.bio || "This member prefers to keep a bit of mystery. No bio provided yet."}
                                                    </p>
                                                </div>
                                            </motion.div>
                                        ) : null}
                                    </AnimatePresence>
                                </div>
                                {/* Bottom Action Buttons */}
                                <div className="absolute bottom-10 left-0 right-0 flex items-center justify-center gap-6 z-40 py-4 px-8">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleRewind(); }}
                                        className="w-12 h-12 bg-white/20 backdrop-blur-xl border border-white/30 rounded-full flex items-center justify-center text-amber-400 hover:bg-amber-400 hover:text-white transition-all duration-500 active:scale-90 group/btn"
                                        title="Rewind Last Swipe"
                                    >
                                        <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover/btn:-rotate-45">
                                            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                                            <polyline points="3 3 3 8 8 8"></polyline>
                                        </svg>
                                    </button>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleSwipe('left'); }}
                                        className="w-14 h-14 bg-black/10 backdrop-blur-xl border border-white/20 rounded-full flex items-center justify-center text-white hover:bg-gray-500 hover:border-gray-400 transition-all duration-500 active:scale-90 group/btn"
                                    >
                                        <span className="text-xl transition-transform group-hover/btn:rotate-12">✕</span>
                                    </button>

                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleSwipe('right'); }}
                                        className="w-14 h-14 bg-[#FC6C85] shadow-2xl shadow-[#FC6C85]/30 rounded-full flex items-center justify-center text-white hover:bg-white hover:text-[#FC6C85] transition-all duration-500 hover:scale-110 active:scale-95 group/btn border-2 border-white/20"
                                    >
                                        <span className="text-2xl transition-transform group-hover/btn:scale-125">❤️</span>
                                    </button>
                                    {/* Bio removed from image overlay */}
                                </div>
                            </div>

                            {/* Right Pane: About & Interests */}
                            <div className="w-full lg:w-1/2 h-full bg-[#FAFAFA] flex flex-col overflow-y-auto no-scrollbar border-l border-[#FC6C85]/10">
                                <div className="p-10 space-y-12 pb-32">
                                    <section className="bg-white p-8 rounded-[3rem] border border-[#FC6C85]/5 shadow-sm">
                                        <div className="flex items-center justify-between mb-8">
                                            <div className="space-y-1">
                                                <h3 className="text-lg font-bold text-[#FC6C85]">About Connection</h3>
                                                <div className="h-1 w-6 bg-[#FC6C85] rounded-full"></div>
                                            </div>
                                            <span className="bg-gray-50 text-[#444444]/60 text-[10px] font-bold uppercase tracking-widest px-5 py-2 rounded-full border border-gray-100">
                                                {activeUser.gender}
                                            </span>
                                        </div>

                                        {/* Looking For Section */}
                                        {activeUser.lookingFor && (
                                            <div className="mb-10">
                                                <p className="text-[10px] font-black text-[#444444]/40 uppercase tracking-[0.2em] mb-4">Looking for</p>
                                                <div className="inline-flex items-center gap-3 bg-[#FC6C85]/5 border border-[#FC6C85]/10 px-6 py-4 rounded-[1.5rem] group hover:bg-[#FC6C85] transition-all duration-500 cursor-default">
                                                    <span className="text-2xl group-hover:scale-110 transition-transform">
                                                        {activeUser.lookingFor === 'Long-term partner' && '💍'}
                                                        {activeUser.lookingFor === 'New friends' && '🤝'}
                                                        {activeUser.lookingFor === 'Short-term fun' && '🔥'}
                                                        {activeUser.lookingFor === 'Still figuring it out' && '🤔'}
                                                    </span>
                                                    <span className="text-sm font-black text-[#FC6C85] group-hover:text-white uppercase tracking-widest transition-colors">
                                                        {activeUser.lookingFor}
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        <div className="mt-8 p-6 bg-gray-50/50 rounded-2xl border border-[#FC6C85]/10 shadow-inner">
                                            <p className="text-[10px] font-black text-[#FC6C85] uppercase tracking-[0.2em] mb-3">About {activeUser.name}</p>
                                            <p className="text-sm text-[#444444] font-medium leading-relaxed tracking-tight">
                                                {activeUser.bio || "This member prefers to keep a bit of mystery. No bio provided yet."}
                                            </p>
                                        </div>
                                    </section>

                                    {/* Interests Section */}
                                    {activeUser.interests?.length > 0 && (
                                        <section className="bg-white p-8 rounded-[3rem] border border-[#FC6C85]/5 shadow-sm">
                                            <div className="space-y-1 mb-8">
                                                <h3 className="text-lg font-bold text-[#FC6C85]">Interests</h3>
                                                <div className="h-1 w-6 bg-[#FC6C85] rounded-full"></div>
                                            </div>
                                            <div className="flex flex-wrap gap-3">
                                                {activeUser.interests.map((interest, i) => (
                                                    <span key={i} className="bg-gray-50 text-[#444444]/80 border border-[#FC6C85]/10 px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:border-[#FC6C85]/40 hover:text-[#FC6C85] transition-all active:scale-95 cursor-default">
                                                        {interest}
                                                    </span>
                                                ))}
                                            </div>
                                        </section>
                                    )}

                                    {/* Moments/Posts Section */}
                                    {activeUser.posts?.length > 0 && (
                                        <section className="bg-white p-8 rounded-[3rem] border border-[#FC6C85]/5 shadow-sm">
                                            <div className="space-y-1 mb-8">
                                                <h3 className="text-lg font-bold text-[#FC6C85]">Moments</h3>
                                                <div className="h-1 w-6 bg-[#FC6C85] rounded-full"></div>
                                            </div>
                                            <div className="space-y-4">
                                                {activeUser.posts.map((post, i) => (
                                                    <div key={i} className="p-6 bg-gray-50/50 rounded-2xl border border-[#FC6C85]/5 relative group overflow-hidden">
                                                        <div className="absolute top-0 left-0 w-1 h-full bg-[#FC6C85]/20 group-hover:bg-[#FC6C85] transition-colors"></div>
                                                        <p className="text-sm text-[#444444] font-medium leading-relaxed tracking-tight mb-2">
                                                            {post.content}
                                                        </p>
                                                        <span className="text-[10px] font-bold text-[#FC6C85]/40 uppercase tracking-widest">
                                                            {new Date(post.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </section>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-white rounded-[4rem] p-24 text-center border border-[#FC6C85]/10 shadow-xl shadow-black/5 relative overflow-hidden group max-w-2xl"
                        >
                            <span className="text-6xl mb-10 block animate-bounce">💖</span>
                            <h2 className="text-3xl font-extrabold text-[#444444] mb-4 tracking-tight uppercase">More people <span className="text-[#FC6C85]">Coming Soon</span></h2>
                            <p className="text-[#444444]/40 max-w-sm mx-auto font-bold uppercase tracking-widest text-xs leading-loose">You've explored everyone for now. Check back soon for more vibrant connections.</p>
                            <button
                                onClick={() => resetFeedMutation.mutate()}
                                disabled={resetFeedMutation.isPending}
                                className="mt-10 bg-[#444444] text-white px-8 py-4 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-[#FC6C85] transition-all disabled:opacity-50"
                            >
                                {resetFeedMutation.isPending ? 'Resetting...' : 'Refresh Feed'}
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <ReportModal
                isOpen={isFeedbackOpen}
                onClose={() => setIsFeedbackOpen(false)}
            />



            {/* Like Limit Modal */}
            <AnimatePresence>
                {showLimitModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                            onClick={() => setShowLimitModal(false)}
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-[3rem] p-12 max-w-md w-full relative z-10 text-center border border-[#FC6C85]/20 shadow-2xl"
                        >
                            <span className="text-6xl mb-8 block">🛑</span>
                            <h2 className="text-3xl font-black text-[#444444] uppercase tracking-tighter mb-4">Limit Reached!</h2>
                            <p className="text-[#444444]/60 font-medium leading-relaxed mb-8">
                                You've reached your daily like limit. Upgrade to Premium for <span className="text-[#FC6C85] font-bold">Unlimited Likes</span> and see who's already swiped right on you!
                            </p>
                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={() => navigate('/subscription')}
                                    className="w-full bg-[#FC6C85] text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-[#444444] transition-all"
                                >
                                    View Premium Plans
                                </button>
                                <button
                                    onClick={() => setShowLimitModal(false)}
                                    className="w-full text-[#444444]/40 font-bold uppercase tracking-widest text-[10px] py-2"
                                >
                                    Maybe later
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </div >
    );
};

export default Dashboard;
