import { motion } from 'framer-motion';
import { useState } from 'react';
import ReportModal from './ReportModal';

const Card = ({ user, onSwipe }) => {
    const [isReportOpen, setIsReportOpen] = useState(false);
    const [swipeDir, setSwipeDir] = useState(null);

    return (
        <>
            <motion.div
                className="absolute bg-white rounded-[3rem] shadow-2xl w-full max-w-sm h-[36rem] overflow-hidden cursor-grab active:cursor-grabbing border border-[#FC6C85]/10 group selection:bg-none"
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.9}
                onDrag={(e, { offset }) => {
                    const x = offset.x;
                    if (x > 50) setSwipeDir('right');
                    else if (x < -50) setSwipeDir('left');
                    else setSwipeDir(null);
                }}
                onDragEnd={(e, { offset }) => {
                    const swipeThreshold = 120;
                    if (offset.x > swipeThreshold) {
                        onSwipe('right');
                    } else if (offset.x < -swipeThreshold) {
                        onSwipe('left');
                    } else {
                        setSwipeDir(null);
                    }
                }}
                whileTap={{ scale: 0.98 }}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{
                    x: window.innerWidth,
                    opacity: 0,
                    rotate: 20,
                    transition: { duration: 0.4, ease: "easeInOut" }
                }}
            >
                <div className="h-full w-full relative">
                    <img
                        src={user.photos && user.photos.length > 0 ? `http://localhost:5000${user.photos[0]}` : 'https://via.placeholder.com/400x600'}
                        alt={user.name}
                        className="w-full h-full object-cover pointer-events-none select-none transition duration-1000 group-hover:scale-105"
                        draggable="false"
                    />

                    {/* Status Badge */}
                    <div className="absolute top-8 left-8 flex flex-col gap-3 z-20">
                        <div className="bg-[#FC6C85]/80 backdrop-blur-xl border border-[#FC6C85]/40 px-6 py-2 rounded-2xl flex items-center gap-3 shadow-2xl animate-in slide-in-from-left duration-700">
                            <span className="text-white text-xs font-black uppercase tracking-[0.2em]">Verified Member</span>
                        </div>
                    </div>

                    <button
                        onClick={() => setIsReportOpen(true)}
                        className="absolute top-8 right-8 bg-black/30 backdrop-blur-lg hover:bg-rose-500 text-white w-12 h-12 flex items-center justify-center rounded-xl transition-all duration-300 z-10 border border-white/10 active:scale-90"
                        title="Report User"
                    >
                        🚩
                    </button>

                    {/* Swipe Indicators (Stamps) */}
                    <motion.div
                        className="absolute top-32 left-10 border-8 border-green-500 text-green-500 px-6 py-2 rounded-2xl font-black text-5xl uppercase tracking-[0.2em] -rotate-12 z-30 pointer-events-none"
                        style={{ opacity: swipeDir === 'right' ? 1 : 0, scale: swipeDir === 'right' ? 1 : 0.5 }}
                        transition={{ duration: 0.2 }}
                    >
                        LIKE
                    </motion.div>

                    <motion.div
                        className="absolute top-32 right-10 border-8 border-rose-500 text-rose-500 px-6 py-2 rounded-2xl font-black text-5xl uppercase tracking-[0.2em] rotate-12 z-30 pointer-events-none"
                        style={{ opacity: swipeDir === 'left' ? 1 : 0, scale: swipeDir === 'left' ? 1 : 0.5 }}
                        transition={{ duration: 0.2 }}
                    >
                        NOPE
                    </motion.div>

                    {/* Information Overlay */}
                    <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-10 flex flex-col justify-end">
                        <div className="space-y-4">
                            <div className="flex items-end gap-3 translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                                <h2 className="text-4xl font-extrabold text-white tracking-tight uppercase leading-none">{user.name}</h2>
                                <span className="text-2xl font-bold text-[#FC6C85] mb-0.5">{user.age}</span>
                            </div>

                            <p className="text-gray-200 text-base font-bold leading-relaxed line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                                {user.bio || 'Building connections and sharing experiences.'}
                            </p>

                            <div className="flex flex-wrap gap-2 pt-2 opacity-90">
                                {user.interests?.map((interest, i) => (
                                    <span
                                        key={i}
                                        className="bg-white/10 text-white border border-white/10 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest backdrop-blur-md group-hover:bg-[#FC6C85]/30 group-hover:border-[#FC6C85]/20 transition-all duration-500"
                                    >
                                        {interest}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </motion.div>

            <ReportModal
                isOpen={isReportOpen}
                onClose={() => setIsReportOpen(false)}
                targetUserId={user._id}
                targetUserName={user.name}
            />
        </>
    );
};

export default Card;

