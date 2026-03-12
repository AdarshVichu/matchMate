import { Link } from 'react-router-dom';

const LandingPage = () => {
    return (
        <div className="min-h-screen bg-[#FDFDFD] flex flex-col items-center justify-center p-6 relative overflow-hidden selection:bg-[#FC6C85]/30">
            {/* Soft Ambient Background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-5%] w-[50%] h-[50%] bg-[#FC6C85]/10 rounded-full blur-[120px] animate-ambient"></div>
                <div className="absolute bottom-[-10%] right-[-5%] w-[50%] h-[50%] bg-[#FFAAA7]/10 rounded-full blur-[120px] animate-ambient" style={{ animationDelay: '-5s' }}></div>
                <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #FC6C85 1px, transparent 0)', backgroundSize: '60px 60px' }}></div>
            </div>

            <div className="relative z-10 text-center max-w-5xl mx-auto space-y-12">
                <div className="animate-float">
                    <span className="text-[#FC6C85] font-bold uppercase tracking-[0.4em] text-xs px-8 py-3 border border-[#FC6C85]/20 rounded-full bg-white/60 backdrop-blur-md shadow-sm">
                        Discover Quality Connections
                    </span>
                </div>

                <div className="space-y-4">
                    <img src="/logo.svg" alt="MatchMate" className="h-32 md:h-40 w-auto mx-auto animate-float" />
                    <p className="text-xl md:text-2xl text-[#444444]/60 font-bold tracking-widest uppercase">
                        Vibrant • Meaningful • Secure
                    </p>
                </div>

                <p className="text-2xl md:text-3xl text-[#444444] font-bold max-w-3xl mx-auto leading-relaxed px-4">
                    Your journey to a <span className="text-[#FC6C85] font-extrabold underline decoration-[#FC6C85]/40">meaningful</span> connection starts here. Join our community of vibrant individuals.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-8 pt-8 px-4 w-full max-w-sm mx-auto">
                    <Link to="/auth" className="w-full bg-[#444444] text-white px-10 py-6 rounded-2xl font-bold text-lg tracking-wide hover:bg-[#FC6C85] transition-all duration-500 shadow-xl shadow-gray-200 hover:-translate-y-1 active:scale-95 group">
                        Explore Matches
                        <span className="inline-block ml-3 group-hover:translate-x-1 transition-transform">→</span>
                    </Link>
                </div>

                <div className="mt-24 flex flex-wrap items-center justify-center gap-12">
                    <div className="flex flex-col items-center gap-3">
                        <span className="text-3xl">💖</span>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#444444]">Real Matches</span>
                    </div>
                    <div className="flex flex-col items-center gap-3">
                        <span className="text-3xl">✨</span>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#444444]">Safe Community</span>
                    </div>
                    <div className="flex flex-col items-center gap-3">
                        <span className="text-3xl">🌟</span>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#444444]">Global Reach</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LandingPage;
