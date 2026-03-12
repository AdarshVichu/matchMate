import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Navigate } from 'react-router-dom';
import axios from 'axios';
import { setToken, setUser } from '../store/authSlice';

const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { isAuthenticated, user } = useSelector((state) => state.auth);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        age: '',
        gender: 'male',
    });

    const { name, email, password, age, gender } = formData;

    const onChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const onSubmit = async (e) => {
        e.preventDefault();
        try {
            const url = isLogin
                ? 'http://localhost:5000/api/auth/login'
                : 'http://localhost:5000/api/auth/register';

            const payload = isLogin
                ? { email, password }
                : { name, email, password, age, gender };

            const res = await axios.post(url, payload);

            const { token, user: userData } = res.data;

            dispatch(setToken(token));
            dispatch(setUser(userData));

            // Role-based redirection
            if (userData.role === 'admin') {
                navigate('/admin');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            console.error(err.response?.data?.message || 'Error occurred');
            alert(err.response?.data?.message || 'Error occurred');
        }
    };

    if (isAuthenticated && user) {
        return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} />;
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#FDFDFD] p-6 relative overflow-hidden selection:bg-[#FC6C85]/30">
            {/* Ambient Background Glow */}
            <div className="absolute top-0 left-0 w-full h-full">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#FC6C85]/10 rounded-full blur-[140px] animate-pulse"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#FFAAA7]/10 rounded-full blur-[140px] animate-pulse" style={{ animationDelay: '-2s' }}></div>
            </div>

            <div className="bg-white/70 backdrop-blur-3xl p-12 rounded-[4rem] shadow-2xl shadow-black/[0.03] w-full max-w-xl border border-white relative z-10 transition-all duration-700">
                <div className="flex flex-col items-center mb-12">
                    <img src="/logo.svg" alt="MatchMate" className="h-24 w-auto mb-8 animate-float" />
                    <p className="text-xs font-bold text-[#FC6C85] uppercase tracking-[0.2em] bg-[#FC6C85]/10 px-6 py-2.5 rounded-full">Start your journey</p>
                </div>

                <form onSubmit={onSubmit} className="space-y-8">
                    {!isLogin && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
                            <div className="group space-y-3">
                                <label className="block text-xs font-bold text-[#444444]/60 group-focus-within:text-[#FC6C85] uppercase tracking-widest transition-colors ml-4">Full Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={name}
                                    onChange={onChange}
                                    className="w-full p-6 bg-gray-50 border border-transparent focus:bg-white focus:border-[#FC6C85]/40 rounded-[2rem] focus:outline-none transition-all text-xl font-bold text-[#444444] placeholder-gray-400 shadow-sm"
                                    placeholder="Enter full name"
                                    required
                                />
                            </div>

                            <div className="flex gap-6">
                                <div className="w-1/3 group space-y-3">
                                    <label className="block text-xs font-bold text-[#444444]/60 group-focus-within:text-[#FC6C85] uppercase tracking-widest transition-colors ml-4">Age</label>
                                    <input
                                        type="number"
                                        name="age"
                                        value={age}
                                        onChange={onChange}
                                        className="w-full p-6 bg-gray-50 border border-[#FC6C85]/10 focus:bg-white focus:border-[#FC6C85]/20 rounded-2xl focus:outline-none transition-all text-xl font-bold text-[#444444] placeholder-gray-400 shadow-sm"
                                        placeholder="21"
                                        required
                                    />
                                </div>
                                <div className="w-2/3 group space-y-3">
                                    <label className="block text-xs font-bold text-[#444444]/60 group-focus-within:text-[#FC6C85] uppercase tracking-widest transition-colors ml-4">Gender</label>
                                    <div className="relative">
                                        <select
                                            name="gender"
                                            value={gender}
                                            onChange={onChange}
                                            className="w-full p-6 bg-gray-50 border border-transparent focus:bg-white focus:border-[#FC6C85]/30 rounded-[2rem] focus:outline-none transition-all text-xl font-bold text-[#444444] appearance-none cursor-pointer shadow-sm pr-12"
                                        >
                                            <option value="male">Male</option>
                                            <option value="female">Female</option>
                                            <option value="other">Other</option>
                                        </select>
                                        <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none opacity-80 text-gray-900">▼</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="group space-y-3">
                        <label className="block text-xs font-bold text-[#444444]/60 group-focus-within:text-[#FC6C85] uppercase tracking-widest transition-colors ml-4">Email</label>
                        <input
                            type="email"
                            name="email"
                            value={email}
                            onChange={onChange}
                            className="w-full p-6 bg-gray-50 border border-[#FC6C85]/10 focus:bg-white focus:border-[#FC6C85]/20 rounded-2xl focus:outline-none transition-all text-xl font-bold text-[#444444] placeholder-gray-400 shadow-sm"
                            placeholder="Email address"
                            required
                        />
                    </div>

                    <div className="group space-y-3">
                        <label className="block text-xs font-bold text-[#444444]/60 group-focus-within:text-[#FC6C85] uppercase tracking-widest transition-colors ml-4">Password</label>
                        <input
                            type="password"
                            name="password"
                            value={password}
                            onChange={onChange}
                            className="w-full p-6 bg-gray-50 border border-[#FC6C85]/10 focus:bg-white focus:border-[#FC6C85]/20 rounded-2xl focus:outline-none transition-all text-xl font-bold text-[#444444] placeholder-gray-400 shadow-sm"
                            placeholder="Password"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-[#444444] text-white p-6 rounded-2xl font-bold uppercase tracking-widest text-sm hover:bg-[#FC6C85] transition-all duration-500 shadow-xl shadow-gray-200 active:scale-95 flex items-center justify-center gap-4 group mt-10"
                    >
                        {isLogin ? 'Sign In' : 'Sign Up'}
                        <span className="text-2xl group-hover:translate-x-1 transition-transform">→</span>
                    </button>
                </form>

                <div className="mt-12 text-center">
                    <button
                        onClick={() => setIsLogin(!isLogin)}
                        className="text-xs font-bold uppercase tracking-[0.2em] text-[#444444]/60 hover:text-[#FC6C85] transition-colors duration-300"
                    >
                        {isLogin ? (
                            <>New here? <span className="text-[#FC6C85] font-bold underline underline-offset-8 decoration-[#FC6C85]/30">Create an account</span></>
                        ) : (
                            <>Have an account? <span className="text-[#FC6C85] font-bold underline underline-offset-8 decoration-[#FC6C85]/30">Sign In</span></>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
 
