import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logout } from '../store/authSlice';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { useState, useRef, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SocketContext } from '../context/SocketContext';
import { useNotifications } from '../context/NotificationContext';

const fetchWhoLikedMe = async () => {
    const { data } = await axios.get('http://localhost:5000/api/matches/liked-me');
    return data;
};

const Navbar = () => {
    const { user, isAuthenticated } = useSelector((state) => state.auth);
    const dispatch = useDispatch();
    const location = useLocation();
    const navigate = useNavigate();
    const [isLikesOpen, setIsLikesOpen] = useState(false);
    const { uniqueUnreadUsersCount, clearAllNotifications } = useNotifications();
    const { socket } = useContext(SocketContext);
    const likesRef = useRef(null);
    const { token } = useSelector(state => state.auth);

    const handleLikeBack = async (targetUserId) => {
        try {
            const { data } = await axios.post('http://localhost:5000/api/matches/swipe',
                { targetUserId, action: 'like' },
                { headers: { 'x-auth-token': token } }
            );

            if (data.match) {
                setIsLikesOpen(false);
                navigate('/chat', { state: { selectedMatchId: data.matchData._id } });
            }
        } catch (err) {
            console.error('Error liking back:', err);
        }
    };

    const { data: likers } = useQuery({
        queryKey: ['liked-me'],
        queryFn: fetchWhoLikedMe,
        enabled: isAuthenticated && user?.role === 'user',
        refetchInterval: 30000, // Refetch every 30s
    });


    useEffect(() => {
        const handleClickOutside = (event) => {
            if (likesRef.current && !likesRef.current.contains(event.target)) {
                setIsLikesOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        dispatch(logout());
    };

    if (!isAuthenticated) return null;

    const navItems = [
        { label: 'Discover', path: '/dashboard', icon: '🔥' },
        { label: 'Like', path: '#likes', icon: '', isSpecial: true },
        { label: 'Chat', path: '/chat', icon: '💬', showBadge: uniqueUnreadUsersCount > 0, unreadCount: uniqueUnreadUsersCount },
        { label: 'Profile', path: '/profile', icon: '👤' },
    ];

    const isAdmin = user?.role === 'admin';
    const isSubscribed = user?.subscriptionType !== 'none' && user?.subscriptionEndDate && new Date(user.subscriptionEndDate) > new Date();

    return (
        <>
            {/* Top Desktop Navbar */}
            <nav className="hidden md:flex bg-white/80 border-b border-[#FC6C85]/10 p-4 justify-between items-center sticky top-0 z-50 backdrop-blur-xl">
                <Link to={isAdmin ? '/admin' : '/dashboard'} className="group flex items-center h-12">
                    <img src="/logo.svg" alt="MatchMate" className="h-full w-auto group-hover:scale-105 transition-transform duration-500" />
                </Link>

                <div className="flex items-center space-x-8">
                    {!isAdmin && !isSubscribed && (
                        <Link
                            to="/subscription"
                            className={`text-[10px] font-black uppercase tracking-[0.2em] px-4 py-2 rounded-full border-2 border-[#FC6C85] transition-all hover:bg-[#FC6C85] hover:text-white ${location.pathname === '/subscription' ? 'bg-[#FC6C85] text-white' : 'text-[#FC6C85]'}`}
                        >
                            💎 Get Premium
                        </Link>
                    )}
                    {navItems.filter(i => !i.isSpecial).map((item) => (
                        (!isAdmin || item.path === '/profile') && (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={item.path === '/chat' ? () => clearAllNotifications() : undefined}
                                className={`relative text-sm font-black uppercase tracking-[0.2em] transition-all hover:scale-105 ${location.pathname === item.path ? 'text-[#FC6C85]' : 'text-[#444444]/60 hover:text-[#FC6C85]'}`}
                            >
                                {item.label}
                                {item.showBadge && (
                                    item.path === '/chat' ? (
                                        <span className="absolute -top-2 -right-4 bg-[#FC6C85] text-white text-[10px] font-black w-4 h-4 flex items-center justify-center rounded-full border-2 border-white animate-bounce">
                                            {item.unreadCount}
                                        </span>
                                    ) : (
                                        <span className="absolute -top-1 -right-2 w-2 h-2 bg-[#FC6C85] rounded-full animate-pulse"></span>
                                    )
                                )}
                            </Link>
                        )
                    ))}

                    {/* Who Liked Me Dropdown - Only for Premium */}
                    {!isAdmin && isSubscribed && (
                        <div className="relative" ref={likesRef}>
                            <button
                                onClick={() => setIsLikesOpen(!isLikesOpen)}
                                className="relative p-2 hover:scale-105 transition-transform group flex items-center"
                            >
                                <span className="text-sm font-black uppercase tracking-[0.2em] text-[#444444]/60 group-hover:text-[#FC6C85] transition-colors">Like</span>
                                {likers?.likers?.length > 0 && (
                                    <span className="absolute -top-1 -right-1 bg-[#FC6C85] text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white animate-bounce">
                                        {likers.likers.length}
                                    </span>
                                )}
                            </button>

                            <AnimatePresence>
                                {isLikesOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        className="absolute right-0 mt-4 w-80 bg-white rounded-[2.5rem] shadow-2xl shadow-black/10 border border-[#FC6C85]/10 overflow-hidden z-[60]"
                                    >
                                        <div className="p-6 border-b border-[#FC6C85]/5 bg-gradient-to-r from-[#FC6C85]/5 to-transparent">
                                            <h3 className="text-[10px] font-black text-[#FC6C85] uppercase tracking-[0.3em]">Recent Interests</h3>
                                        </div>
                                        <div className="max-h-96 overflow-y-auto no-scrollbar p-2">
                                            {likers?.likers ? likers.likers.map((liker) => (
                                                <div
                                                    key={liker._id}
                                                    className="flex items-center gap-4 p-4 hover:bg-[#FC6C85]/5 rounded-3xl transition-all group cursor-pointer border border-transparent hover:border-[#FC6C85]/10"
                                                    onClick={() => handleLikeBack(liker._id)}
                                                >
                                                    <div className="relative">
                                                        <img
                                                            src={liker.photos?.[0] ? `http://localhost:5000${liker.photos[0]}` : 'https://via.placeholder.com/50'}
                                                            className={`w-12 h-12 rounded-2xl object-cover shadow-lg group-hover:scale-105 transition-transform ${liker.isMasked ? 'blur-md' : ''}`}
                                                            alt={liker.name}
                                                        />
                                                        {liker.isMasked && (
                                                            <div className="absolute inset-0 flex items-center justify-center">
                                                                <span className="text-white text-xs">🔒</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-sm font-black text-gray-900 uppercase tracking-tight">
                                                            {liker.isMasked ? 'Premium Member' : `${liker.name}, ${liker.age}`}
                                                        </div>
                                                        <div className="flex items-center gap-1.5 mt-0.5">
                                                            <div className="text-[9px] font-bold text-[#FC6C85] uppercase tracking-widest">
                                                                {liker.isMasked ? 'Upgrade to Reveal' : 'Wants to connect!'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )) : (
                                                likers?.map((liker) => (
                                                    // Handle legacy data structure if needed, or just use the new one
                                                    <div key={liker._id} className="text-xs p-4">Loading...</div>
                                                ))
                                            )}
                                            {(!likers || likers.length === 0) && (
                                                <div className="py-12 text-center text-[#444444]/30">
                                                    <span className="text-3xl block mb-2">✨</span>
                                                    <span className="text-[10px] font-black uppercase tracking-widest">No new interests yet</span>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}

                    {isAdmin && (
                        <Link to="/admin" className={`text-base font-extrabold uppercase tracking-widest transition-colors ${location.pathname === '/admin' ? 'text-[#FC6C85]' : 'text-[#444444] hover:text-[#FC6C85]'}`}>
                            Admin
                        </Link>
                    )}

                    <button
                        onClick={handleLogout}
                        className="bg-[#444444] text-white px-6 py-3 rounded-xl font-bold text-[10px] uppercase tracking-[0.2em] hover:bg-[#FC6C85] transition-all shadow-xl shadow-black/5 active:scale-95"
                    >
                        Sign Out
                    </button>
                </div>
            </nav>

            {/* Mobile Bottom Navigation */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-2xl border-t border-[#FC6C85]/10 h-20 px-6 flex items-center justify-between z-50 pb-2">
                {navItems.map((item) => (
                    (!isAdmin || item.path === '/profile') && (
                        item.isSpecial ? (
                            <button
                                key={item.path}
                                onClick={() => setIsLikesOpen(!isLikesOpen)}
                                className={`flex flex-col items-center justify-center gap-1 group relative min-w-[60px] ${!isSubscribed ? 'hidden' : ''}`}
                            >
                                {likers?.likers?.length > 0 && (
                                    <span className="absolute -top-1 right-2 bg-[#FC6C85] text-white text-[8px] font-black w-4 h-4 flex items-center justify-center rounded-full border border-white z-10">
                                        {likers.likers.length}
                                    </span>
                                )}
                                <span className={`text-[10px] font-black uppercase tracking-widest ${isLikesOpen ? 'text-[#FC6C85]' : 'text-gray-400'}`}>
                                    {item.label}
                                </span>
                            </button>
                        ) : (
                            item.path === '/chat' ? (
                                <Link
                                    key={item.path}
                                    to="/chat"
                                    onClick={() => clearAllNotifications()}
                                    className="flex flex-col items-center justify-center gap-1 group relative min-w-[60px]"
                                >
                                    {uniqueUnreadUsersCount > 0 && (
                                        <span className="absolute -top-1 right-2 bg-[#FC6C85] text-white text-[8px] font-black w-4 h-4 flex items-center justify-center rounded-full border border-white z-10 animate-bounce">
                                            {uniqueUnreadUsersCount}
                                        </span>
                                    )}
                                    <span className={`text-2xl transition-transform group-active:scale-125 ${location.pathname === '/chat' ? 'grayscale-0' : 'grayscale opacity-60'}`}>
                                        💬
                                    </span>
                                    <span className={`text-[10px] font-black uppercase tracking-widest ${location.pathname === '/chat' ? 'text-[#FC6C85]' : 'text-gray-400'}`}>
                                        Chat
                                    </span>
                                </Link>
                            ) : (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className="flex flex-col items-center gap-1 group relative"
                                >
                                    {item.showBadge && item.path !== '/chat' && (
                                        <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-[#FC6C85] rounded-full border-2 border-white animate-pulse z-10"></span>
                                    )}
                                    <span className={`text-2xl transition-transform group-active:scale-125 ${location.pathname === item.path ? 'grayscale-0' : 'grayscale opacity-60'}`}>
                                        {item.icon}
                                    </span>
                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${location.pathname === item.path ? 'text-[#FC6C85]' : 'text-gray-400'}`}>
                                        {item.label}
                                    </span>
                                </Link>
                            )
                        )
                    )
                ))}
                {isAdmin && (
                    <Link to="/admin" className="flex flex-col items-center gap-1 group">
                        <span className={`text-2xl transition-transform group-active:scale-125 ${location.pathname === '/admin' ? 'grayscale-0' : 'grayscale opacity-60'}`}>
                            🛡️
                        </span>
                        <span className={`text-xs font-extrabold uppercase tracking-wider ${location.pathname === '/admin' ? 'text-[#FC6C85]' : 'text-gray-600'}`}>
                            CMS
                        </span>
                    </Link>
                )}
                <button
                    onClick={handleLogout}
                    className="flex flex-col items-center gap-1 opacity-60 hover:opacity-100"
                >
                    <span className="text-2xl">🚪</span>
                    <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600">Logout</span>
                </button>
                {/* Mobile Likes Dropdown/Overlay */}
                <AnimatePresence>
                    {isLikesOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: 100 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 100 }}
                            className="md:hidden fixed bottom-24 left-4 right-4 bg-white rounded-[2.5rem] shadow-2xl border border-[#FC6C85]/10 overflow-hidden z-[60] pb-2"
                        >
                            <div className="p-6 border-b border-[#FC6C85]/5 bg-gradient-to-r from-[#FC6C85]/5 to-transparent flex justify-between items-center">
                                <h3 className="text-[10px] font-black text-[#FC6C85] uppercase tracking-[0.3em]">Recent Interests</h3>
                                <button
                                    onClick={() => setIsLikesOpen(false)}
                                    className="text-gray-400 font-bold p-1"
                                >✕</button>
                            </div>
                            <div className="max-h-[60vh] overflow-y-auto no-scrollbar p-2">
                                {likers?.likers?.map((liker) => (
                                    <div
                                        key={liker._id}
                                        className="flex items-center gap-4 p-4 active:bg-[#FC6C85]/5 rounded-3xl transition-all group border border-transparent active:border-[#FC6C85]/10 cursor-pointer"
                                        onClick={() => handleLikeBack(liker._id)}
                                    >
                                        <div className="relative">
                                            <img
                                                src={liker.photos?.[0] ? `http://localhost:5000${liker.photos[0]}` : 'https://via.placeholder.com/50'}
                                                className="w-12 h-12 rounded-2xl object-cover shadow-lg"
                                                alt={liker.name}
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <div className="text-sm font-black text-gray-900 uppercase tracking-tight">{liker.name}, {liker.age}</div>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <div className="text-[9px] font-bold text-[#FC6C85] uppercase tracking-widest">Wants to connect!</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {(!likers?.likers || likers.likers.length === 0) && (
                                    <div className="py-12 text-center text-[#444444]/30">
                                        <span className="text-3xl block mb-2">✨</span>
                                        <span className="text-[10px] font-black uppercase tracking-widest">No new interests yet</span>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </nav>
        </>
    );
};

export default Navbar;
