import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useToast } from '../context/ToastContext';
// Inline SVG Icons for premium look without extra dependencies
const IconUser = () => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>;
const IconMessage = () => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>;
const IconX = () => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const IconStar = ({ fill = "none" }) => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill={fill} strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>;
const IconHeart = ({ fill = "none" }) => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill={fill} strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>;
const IconZap = ({ fill = "none" }) => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill={fill} strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>;
const IconHome = () => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>;
const IconSearch = () => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;
const IconMapPin = () => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>;
const IconRewind = () => <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><polyline points="3 3 3 8 8 8"></polyline></svg>;

const ModernDiscovery = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user } = useSelector(state => state.auth);
    const { showToast } = useToast();
    const [currentIndex, setCurrentIndex] = useState(0);
    // remove all the super like functionality
    const [exitDirection, setExitDirection] = useState(null);

    const [history, setHistory] = useState([]);
    const [isRewinding, setIsRewinding] = useState(false);

    const isSubscribed = user?.subscriptionType !== 'none' && user?.subscriptionEndDate && new Date(user.subscriptionEndDate) > new Date();

    const { data: profiles, isLoading: profilesLoading } = useQuery({
        queryKey: ['feed'],
        queryFn: async () => {
            const { data } = await axios.get('http://localhost:5000/api/matches/feed');
            return data;
        },
    });

    const { data: stats, refetch: refetchStats } = useQuery({
        queryKey: ['userStats'],
        queryFn: async () => {
            const { data } = await axios.get('http://localhost:5000/api/users/stats');
            return data;
        },
    });

    const swipeMutation = useMutation({
        mutationFn: async ({ targetUserId, action, isPriority }) => {
            const { data } = await axios.post('http://localhost:5000/api/matches/swipe', {
                targetUserId,
                action,
                isPriority
            });
            return data;
        },
        onSuccess: (data) => {
            if (data.match) {
                showToast('Match!', 'It\'s a Match!', '❤️');
            }
            refetchStats();
        },
        onError: (err) => {
            if (err.response?.status === 403) {
                if (err.response?.data?.outOfPriority) {
                    showToast('Out of Stars', 'Get more Priority Likes to jump the queue!', '⭐');
                    navigate('/subscription');
                } else {
                    showToast('Limit Reached', 'Daily limit reached!', '🛑');
                    navigate('/subscription');
                }
            }
        }
    });


    const rewindMutation = useMutation({
        mutationFn: async () => {
            const { data } = await axios.post('http://localhost:5000/api/matches/undo');
            return data;
        },
        onSuccess: () => {
            refetchStats();
        },
        onError: (err) => {
            showToast('Error', err.response?.data?.message || 'Cannot undo', '❌');
            setIsRewinding(false);
        }
    });

    const boostMutation = useMutation({
        mutationFn: async () => {
            const { data } = await axios.post('http://localhost:5000/api/matches/boost');
            return data;
        },
        onSuccess: () => {
            showToast('Boost Active!', 'You\'re at the top for 30 mins', '⚡');
            refetchStats();
        },
        onError: (err) => {
            showToast('Error', err.response?.data?.message || 'Cannot boost', '❌');
        }
    });

    const isBoosted = stats?.boostUntil && new Date(stats.boostUntil) > new Date();

    const activeProfile = profiles ? profiles[currentIndex] : null;

    const x = useMotionValue(0);
    const rotate = useTransform(x, [-200, 200], [-25, 25]);
    const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0, 1, 1, 1, 0]);
    const likeOpacity = useTransform(x, [50, 150], [0, 1]);
    const dislikeOpacity = useTransform(x, [-50, -150], [0, 1]);


    const handleSwipe = (direction) => {
        if (!activeProfile || isRewinding) return;

        let action = direction === 'left' ? 'pass' : 'like';

        setExitDirection(direction);
        setHistory(prev => [...prev, currentIndex]);

        swipeMutation.mutate({
            targetUserId: activeProfile._id,
            action
        });

        setTimeout(() => {
            setCurrentIndex(prev => prev + 1);
            x.set(0);
            setExitDirection(null);
        }, 300);
    };

    const handleRewind = () => {
        if (!isSubscribed) {
            showToast('Premium Feature', 'Upgrade to rewind your swipes!', '⭐');
            navigate('/subscription');
            return;
        }

        if (history.length === 0 || isRewinding) return;

        setIsRewinding(true);
        const lastIndex = history[history.length - 1];
        
        rewindMutation.mutate();
        
        // Reverse animation and restoration
        setExitDirection('rewind');
        setTimeout(() => {
            setCurrentIndex(lastIndex);
            setHistory(prev => prev.slice(0, -1));
            setExitDirection(null);
            setIsRewinding(false);
        }, 300);
    };


    return (
        <div className="fixed inset-0 bg-gradient-to-br from-[#FF9A8B] via-[#FF6A88] to-[#D967FF] flex flex-col font-['Outfit'] overflow-hidden">

            {/* Top Navigation */}
            <header className="px-6 pt-8 pb-4 flex items-center justify-between z-50">
                <motion.div 
                    whileTap={{ scale: 0.9 }} 
                    className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/30 shadow-xl shadow-black/5 cursor-pointer"
                    onClick={() => navigate('/profile')}
                >
                    <IconUser />
                </motion.div>
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg">
                        <div className="w-4 h-4 bg-gradient-to-tr from-[#FF6A88] to-[#D967FF] rounded-full" />
                    </div>
                    <span className="text-white font-black text-xl tracking-tighter uppercase">Lumina</span>
                </div>
                <motion.div 
                    whileTap={{ scale: 0.9 }} 
                    className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/30 shadow-xl shadow-black/5 cursor-pointer"
                    onClick={() => navigate('/chat')}
                >
                    <IconMessage />
                </motion.div>
            </header>

            {/* Main Content: Swipe Area */}
            <main className="flex-1 relative px-6 py-4 flex flex-col justify-center">
                <AnimatePresence mode="popLayout">
                    {activeProfile ? (
                        <motion.div
                            key={currentIndex}
                            style={{ x, rotate, opacity }}
                            drag={isRewinding ? false : "x"}
                            dragConstraints={{ left: 0, right: 0 }}
                            onDragEnd={(_, info) => {
                                if (info.offset.x > 100) handleSwipe('right');
                                else if (info.offset.x < -100) handleSwipe('left');
                            }}
                            initial={exitDirection === 'rewind' ? { x: -500, opacity: 0, scale: 1.1 } : { scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ x: 0, scale: 1, opacity: 1, y: 0 }}
                            exit={{
                                x: exitDirection === 'left' ? -500 : (exitDirection === 'right' ? 500 : 0),
                                y: exitDirection === 'up' ? -800 : 0,
                                scale: exitDirection === 'rewind' ? 0.8 : 1,
                                opacity: 0,
                                transition: { duration: 0.4, ease: "easeIn" }
                            }}
                            className="w-full aspect-[3/4] max-h-[70vh] bg-white rounded-[3rem] shadow-2xl shadow-black/20 overflow-hidden relative touch-none cursor-grab active:cursor-grabbing border-4 border-white/50 mx-auto"
                        >
                            {/* Profile Image */}
                            <img
                                src={activeProfile.photos?.[0] ? `http://localhost:5000${activeProfile.photos[0]}` : 'https://via.placeholder.com/1000'}
                                alt={activeProfile.name}
                                className="w-full h-full object-cover pointer-events-none select-none"
                            />

                            {/* Swipe Indicators */}
                            <motion.div style={{ opacity: likeOpacity }} className="absolute top-10 left-10 border-4 border-green-400 text-green-400 px-4 py-2 rounded-xl font-black text-3xl rotate-[-20deg] pointer-events-none">
                                LIKE
                            </motion.div>
                            <motion.div style={{ opacity: dislikeOpacity }} className="absolute top-10 right-10 border-4 border-rose-500 text-rose-500 px-4 py-2 rounded-xl font-black text-3xl rotate-[20deg] pointer-events-none">
                                NOPE
                            </motion.div>

                            {/* Information Overlays */}
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-8 pt-32">
                                <div className="flex items-end justify-between mb-4">
                                    <div>
                                        <h2 className="text-4xl font-black text-white tracking-tighter drop-shadow-lg">
                                            {activeProfile.name}, <span className="font-medium opacity-80">{activeProfile.age}</span>
                                        </h2>
                                        <div className="flex items-center gap-2 text-white/70 text-[10px] mt-2 font-black uppercase tracking-widest">
                                            <div className="text-rose-400 w-3 h-3"><IconMapPin /></div> {activeProfile.location || "Nearby"}
                                        </div>
                                    </div>
                                </div>

                                {/* Interests & Status */}
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {activeProfile.interests?.slice(0, 3).map((interest, i) => (
                                        <span key={i} className="px-4 py-2 bg-white/10 backdrop-blur-xl rounded-2xl text-white text-[9px] font-black uppercase tracking-widest border border-white/20 shadow-lg">
                                            {interest}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="w-full aspect-[3/4] max-h-[70vh] bg-white/10 backdrop-blur-2xl rounded-[3rem] border border-white/20 flex flex-col items-center justify-center text-center p-12 mx-auto"
                        >
                            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mb-8 animate-pulse text-4xl">
                                ✨
                            </div>
                            <h2 className="text-3xl font-black text-white mb-4 uppercase tracking-tighter">You're all caught up!</h2>
                            <p className="text-white/60 font-bold uppercase tracking-widest text-[10px] leading-loose max-w-[200px]">
                                There are no more profiles in your area right now. Check back later!
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>

            {/* Floating Action Buttons */}
            <div className="px-6 pb-24 flex items-center justify-center gap-4 z-50">
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={handleRewind}
                    className={`w-12 h-12 bg-white backdrop-blur-xl border border-white/30 rounded-full flex items-center justify-center ${history.length > 0 || !isSubscribed ? 'text-amber-400' : 'text-gray-300 opacity-50'} shadow-xl shadow-black/10 text-xl`}
                    disabled={history.length === 0 && isSubscribed}
                    title="Rewind"
                >
                    <IconRewind />
                </motion.button>
                
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleSwipe('left')}
                    className="w-16 h-16 bg-white backdrop-blur-xl border border-white/30 rounded-full flex items-center justify-center text-rose-500 shadow-xl shadow-black/10 text-2xl"
                >
                    <IconX />
                </motion.button>

                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => handleSwipe('right')}
                    className="w-18 h-18 bg-white rounded-full flex items-center justify-center text-green-400 shadow-xl shadow-black/10 text-3xl p-5"
                >
                    <IconHeart fill="currentColor" />
                </motion.button>
                
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => boostMutation.mutate()}
                    className={`w-14 h-14 bg-white backdrop-blur-xl border border-white/30 rounded-full flex items-center justify-center ${isBoosted ? 'text-purple-600 animate-pulse' : 'text-purple-400'} shadow-xl shadow-black/10 text-xl`}
                    title="Boost"
                >
                    <IconZap fill={isBoosted ? "currentColor" : "none"} />
                </motion.button>
            </div>

            {/* Bottom Navigation */}
            <nav className="fixed bottom-0 inset-x-0 h-20 bg-white/70 backdrop-blur-2xl border-t border-white/50 flex items-center justify-around px-4 rounded-t-[2.5rem] z-[60]">
                {[
                    { Icon: IconHome, active: true, path: '/' },
                    { Icon: IconSearch, path: '/discovery' },
                    { Icon: IconHeart, path: '/liked-me' },
                    { Icon: IconMessage, path: '/chat' },
                    { Icon: IconUser, path: '/profile' }
                ].map((item, i) => (
                    <motion.div
                        key={i}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => navigate(item.path)}
                        className={`p-3 rounded-2xl cursor-pointer ${item.active ? 'text-[#FF6A88] bg-rose-50 shadow-inner' : 'text-gray-400'}`}
                    >
                        <item.Icon className="text-2xl" />
                    </motion.div>
                ))}
            </nav>

        </div>
    );
};

export default ModernDiscovery;
