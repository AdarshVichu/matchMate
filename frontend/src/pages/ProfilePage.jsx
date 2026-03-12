import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

const fetchProfile = async () => {
    const { data } = await axios.get('http://localhost:5000/api/users/profile');
    return data;
};

const updateProfileApi = async (data) => {
    const config = {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    };
    const res = await axios.put('http://localhost:5000/api/users/profile', data, config);
    return res.data;
};

const deleteProfilePhotoApi = async (photoUrl) => {
    const { data } = await axios.delete('http://localhost:5000/api/users/profile/photo', { data: { photoUrl } });
    return data;
};

const fetchInterests = async () => {
    const { data } = await axios.get('http://localhost:5000/api/interests');
    return data;
};

const ProfilePage = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const { data: interests = [], isLoading: interestsLoading } = useQuery({
        queryKey: ['interests'],
        queryFn: fetchInterests
    });

    const { user, isAuthenticated, loading: authLoading } = useSelector((state) => state.auth);

    const { data: profile, isLoading: profileLoading } = useQuery({
        queryKey: ['profile'],
        queryFn: fetchProfile,
        enabled: isAuthenticated,
    });

    const [formData, setFormData] = useState({
        name: '',
        age: '',
        gender: 'male',
        bio: '',
        address: '',
        pinCode: '',
        lookingFor: '',
        interests: [],
        preferences: {
            ageRange: { min: 18, max: 100 },
            gender: 'everyone',
        }
    });
    const [newPhotos, setNewPhotos] = useState([]);
    const [isInterestModalOpen, setIsInterestModalOpen] = useState(false);

    useEffect(() => {
        if (profile) {
            setFormData({
                name: profile.name || '',
                age: profile.age || '',
                gender: profile.gender || 'male',
                bio: profile.bio || '',
                address: profile.address || '',
                pinCode: profile.pinCode || '',
                lookingFor: profile.lookingFor || '',
                interests: profile.interests || [],
                preferences: {
                    ageRange: profile.preferences?.ageRange || { min: 18, max: 100 },
                    gender: profile.preferences?.gender || 'everyone'
                }
            });
        }
    }, [profile]);

    const updateMutation = useMutation({
        mutationFn: updateProfileApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['profile']);
            queryClient.invalidateQueries(['userStats']);
            alert('Profile Updated Successfully');
            setNewPhotos([]);
        },
        onError: (err) => {
            console.error(err);
            alert('Error updating profile');
        }
    });

    const deleteProfilePhotoMutation = useMutation({
        mutationFn: deleteProfilePhotoApi,
        onSuccess: () => {
            queryClient.invalidateQueries(['profile']);
        },
        onError: (err) => {
            console.error(err);
            alert('Error deleting photo');
        }
    });

    const onChange = (e) => {
        if (e.target.name.startsWith('pref_')) {
            const field = e.target.name.split('_')[1];
            setFormData({
                ...formData,
                preferences: { ...formData.preferences, [field]: e.target.value }
            });
        } else {
            setFormData({ ...formData, [e.target.name]: e.target.value });
        }
    };

    const toggleInterest = (interest) => {
        setFormData(prev => {
            const isSelected = prev.interests.includes(interest);
            if (!isSelected && prev.interests.length >= 5) {
                return prev; // Limit reached
            }
            return {
                ...prev,
                interests: isSelected
                    ? prev.interests.filter(i => i !== interest)
                    : [...prev.interests, interest]
            };
        });
    };

    const onFileChange = (e) => {
        setNewPhotos(e.target.files);
    };

    const onSubmit = (e) => {
        e.preventDefault();
        const data = new FormData();
        data.append('name', formData.name);
        data.append('age', formData.age);
        data.append('gender', formData.gender);
        data.append('bio', formData.bio);
        if (formData.address) data.append('address', formData.address);
        if (formData.pinCode) data.append('pinCode', formData.pinCode);
        data.append('lookingFor', formData.lookingFor || '');

        // Convert to array format for middleware
        formData.interests.forEach(interest => {
            data.append('interests[]', interest);
        });

        for (let i = 0; i < newPhotos.length; i++) {
            data.append('photos', newPhotos[i]);
        }

        updateMutation.mutate(data);
    };

    if (authLoading || profileLoading) return (
        <div className="flex justify-center items-center h-screen bg-[#FDFDFD]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FC6C85] shadow-[0_0_15px_rgba(252,108,133,0.3)]"></div>
        </div>
    );

    if (user?.role === 'admin') {
        return (
            <div className="min-h-screen bg-[#FDFDFD] flex items-center justify-center p-4 relative overflow-hidden">
                {/* Ambient Background Glow */}
                <div className="absolute top-0 left-0 w-full h-full">
                    <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#FC6C85]/10 rounded-full blur-[120px]"></div>
                </div>

                <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl shadow-gray-200/50 border border-[#FC6C85]/10 max-w-lg w-full text-center relative z-10 backdrop-blur-xl">
                    <div className="w-24 h-24 bg-[#FC6C85]/5 rounded-full flex items-center justify-center mx-auto mb-8 text-4xl border border-[#FC6C85]/10">
                        👑
                    </div>
                    <h1 className="text-3xl font-extrabold text-[#444444] mb-2 tracking-tight uppercase">{user.name}</h1>
                    <p className="text-[#FC6C85] font-extrabold uppercase tracking-[0.3em] text-xs mb-10">Administrator</p>

                    <div className="bg-gray-50 p-6 rounded-3xl border border-[#FC6C85]/10 text-left mb-10">
                        <div className="text-xs font-bold text-[#FC6C85] uppercase tracking-[0.2em] mb-2">Account Email</div>
                        <div className="font-bold text-[#444444] text-lg tracking-tight">{user.email}</div>
                    </div>

                    <button
                        onClick={() => navigate('/admin')}
                        className="w-full bg-[#444444] text-white py-5 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-[#FC6C85] transition shadow-xl shadow-gray-200 active:scale-95"
                    >
                        Admin Dashboard
                    </button>

                    <p className="mt-12 text-gray-700 text-xs font-bold uppercase tracking-widest leading-loose">
                        Admin accounts are not visible in the discovery feed.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FAF9F6] pb-20">
            <div className="container mx-auto p-4 max-w-6xl">
                <header className="py-16 text-center">
                    <h2 className="text-5xl font-extrabold text-[#444444] tracking-tight uppercase">
                        Your <span className="text-[#FC6C85]">Profile</span>
                    </h2>
                    <p className="text-[#FC6C85]/40 font-bold uppercase tracking-[0.3em] text-xs mt-4">Express yourself and find your match</p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                    <div className="bg-white p-10 rounded-[3rem] border border-[#FC6C85]/10 shadow-xl shadow-black/5">
                        <h3 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight mb-10 pb-6 border-b border-[#FC6C85]/5">Profile Details</h3>
                        <form onSubmit={onSubmit} className="space-y-8">
                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-[#444444]/60 uppercase tracking-widest ml-4">Full Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={onChange}
                                    className="w-full p-5 bg-gray-50 border border-[#FC6C85]/15 rounded-2xl text-[#444444] font-bold focus:border-[#FC6C85] focus:ring-2 focus:ring-[#FC6C85]/10 outline-none transition text-lg"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-[#FC6C85] uppercase tracking-widest ml-4">Age</label>
                                    <input
                                        type="number"
                                        name="age"
                                        value={formData.age}
                                        onChange={onChange}
                                        className="w-full p-5 bg-gray-50 border border-[#FC6C85]/15 rounded-2xl text-[#444444] font-bold focus:border-[#FC6C85] focus:ring-2 focus:ring-[#FC6C85]/20 outline-none transition text-lg"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-[#444444]/60 uppercase tracking-widest ml-4">Gender</label>
                                    <select
                                        name="gender"
                                        value={formData.gender}
                                        onChange={onChange}
                                        className="w-full p-5 bg-gray-50 border border-[#FC6C85]/15 rounded-2xl text-[#444444] font-bold focus:border-[#FC6C85] focus:ring-2 focus:ring-[#FC6C85]/10 outline-none transition appearance-none text-lg"
                                    >
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="block text-xs font-bold text-[#444444]/60 uppercase tracking-widest ml-4">About You</label>
                                <textarea
                                    name="bio"
                                    value={formData.bio}
                                    onChange={onChange}
                                    className="w-full p-4 bg-gray-50 border border-[#FC6C85]/10 rounded-2xl text-[#444444] font-medium focus:border-[#FC6C85] focus:ring-2 focus:ring-[#FC6C85]/10 outline-none transition min-h-[120px]"
                                    placeholder="Tell others about yourself..."
                                />
                                
                                {/* Tinder-style 'Looking For' consolidated under Bio */}
                                <div className="mt-8 p-6 bg-gray-50 rounded-[2.5rem] border border-[#FC6C85]/10 shadow-inner">
                                    <div className="flex items-center gap-4 mb-6">
                                        <div className="w-14 h-14 flex items-center justify-center bg-white rounded-2xl text-3xl shadow-sm border border-[#FC6C85]/5">
                                            {formData.lookingFor === 'Long-term partner' && '💘'}
                                            {formData.lookingFor === 'New friends' && '🤝'}
                                            {formData.lookingFor === 'Short-term fun' && '🔥'}
                                            {formData.lookingFor === 'Still figuring it out' && '🤔'}
                                            {!formData.lookingFor && '❓'}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-1.5 mb-1">
                                                <span className="text-[10px] font-black text-[#FC6C85] uppercase tracking-[0.2em]">What are you looking for?</span>
                                            </div>
                                            <div className={`text-sm font-black tracking-tight ${formData.lookingFor ? 'text-[#444444]' : 'text-gray-400 italic'}`}>
                                                {formData.lookingFor || "No preference set yet"}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2.5">
                                        {['Long-term partner', 'New friends', 'Short-term fun', 'Still figuring it out'].map((option) => (
                                            <button
                                                key={option}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, lookingFor: formData.lookingFor === option ? '' : option })}
                                                className={`px-6 py-3 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300 border ${formData.lookingFor === option
                                                    ? 'bg-[#FC6C85] text-white border-[#FC6C85] shadow-lg shadow-[#FC6C85]/20 scale-105'
                                                    : 'bg-white text-[#444444]/60 border-[#FC6C85]/10 hover:border-[#FC6C85]/40 hover:scale-105 active:scale-95'
                                                    }`}
                                            >
                                                {option}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-[#444444]/60 uppercase tracking-widest ml-4">Address</label>
                                    <input
                                        type="text"
                                        name="address"
                                        value={formData.address}
                                        onChange={onChange}
                                        className="w-full p-4 bg-gray-50 border border-[#FC6C85]/10 rounded-2xl text-[#444444] font-medium focus:border-[#FC6C85] outline-none transition"
                                        placeholder="City, State"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="block text-xs font-bold text-[#444444]/60 uppercase tracking-widest ml-4">Pin Code</label>
                                    <input
                                        type="text"
                                        name="pinCode"
                                        value={formData.pinCode}
                                        onChange={onChange}
                                        className="w-full p-4 bg-gray-50 border border-[#FC6C85]/10 rounded-2xl text-[#444444] font-medium focus:border-[#FC6C85] outline-none transition"
                                        placeholder="Pincode"
                                    />
                                </div>
                            </div>




                            <div className="space-y-4">
                                <div className="flex items-center justify-between ml-4">
                                    <label className="block text-xs font-bold text-[#444444]/60 uppercase tracking-widest">Your Interests</label>
                                    <span className={`text-[10px] font-black uppercase tracking-widest ${formData.interests.length >= 5 ? 'text-[#FC6C85]' : 'text-gray-400'}`}>
                                        {formData.interests.length} / 5 Selected
                                    </span>
                                </div>
                                
                                <div className="bg-gray-50/50 p-6 rounded-[2.5rem] border border-[#FC6C85]/5">
                                    <div className="flex flex-wrap gap-2.5 mb-6">
                                        {formData.interests.length > 0 ? (
                                            formData.interests.map((interest) => (
                                                <button
                                                    key={interest}
                                                    type="button"
                                                    onClick={() => toggleInterest(interest)}
                                                    className="px-6 py-2.5 bg-[#FC6C85] text-white border border-[#FC6C85] rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg shadow-[#FC6C85]/20 flex items-center gap-2 group transition-all"
                                                >
                                                    {interest}
                                                    <span className="opacity-60 group-hover:opacity-100 italic">✕</span>
                                                </button>
                                            ))
                                        ) : (
                                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest italic ml-2 py-2">No interests selected yet...</p>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setIsInterestModalOpen(true)}
                                        className="w-full py-5 border-2 border-dashed border-[#FC6C85]/20 rounded-2xl text-[10px] font-black text-[#FC6C85] uppercase tracking-[0.3em] hover:bg-[#FC6C85]/5 hover:border-[#FC6C85]/40 transition-all flex items-center justify-center gap-2 group"
                                    >
                                        <span className="text-lg group-hover:rotate-90 transition-transform">✨</span>
                                        Manage Interests
                                    </button>
                                </div>
                            </div>


                            <button
                                type="submit"
                                disabled={updateMutation.isLoading}
                                className="w-full bg-[#444444] text-white font-bold uppercase tracking-widest text-sm py-6 rounded-2xl hover:bg-[#FC6C85] transition shadow-xl shadow-gray-200 disabled:opacity-50 active:scale-95"
                            >
                                {updateMutation.isLoading ? 'Saving...' : 'Save Profile'}
                            </button>
                        </form>
                    </div>

                    {/* Right Side: Photos & Moments */}
                    <div className="space-y-12">
                        {/* Photos section remains but styled consistently */}
                        <div className="bg-white p-10 rounded-[3rem] border border-[#FC6C85]/10 shadow-xl shadow-black/5">
                            <h3 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight mb-6 pb-6 border-b border-[#FC6C85]/5">Profile Photo Gallery</h3>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                {profile?.photos?.map((photo, index) => (
                                    <div key={index} className="relative group rounded-3xl overflow-hidden border border-[#FC6C85]/5 hover:border-[#FC6C85]/20 transition-all duration-500 shadow-sm">
                                        <img
                                            src={photo.startsWith('http') ? photo : `http://localhost:5000${photo}`}
                                            alt="Profile"
                                            className="w-full h-72 object-cover transition duration-1000 group-hover:scale-105"
                                        />
                                        <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                            <button
                                                onClick={() => {
                                                    if (window.confirm('Delete this profile photo?')) deleteProfilePhotoMutation.mutate(photo);
                                                }}
                                                className="absolute top-4 right-4 bg-white/90 hover:bg-rose-500 hover:text-white text-rose-500 p-2.5 rounded-2xl shadow-xl backdrop-blur-md transition-all duration-300 active:scale-90"
                                                title="Delete Photo"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                                {(!profile?.photos || profile.photos.length === 0) && (
                                    <div className="col-span-2 h-72 border-2 border-dashed border-[#FC6C85]/25 rounded-3xl flex flex-col items-center justify-center text-[#444444] bg-gray-50">
                                        <span className="text-5xl mb-6">🖼️</span>
                                        <span className="text-xs font-extrabold uppercase tracking-widest text-gray-800">No profile photos yet</span>
                                    </div>
                                )}
                            </div>
                            <div className="mt-10 pt-10 border-t border-[#FC6C85]/5">
                                <label className="block text-xs font-bold text-[#444444]/60 uppercase tracking-widest mb-4 ml-4 text-center">Update Photo Gallery</label>
                                <div className="relative group max-w-md mx-auto">
                                    <input
                                        type="file"
                                        multiple
                                        onChange={onFileChange}
                                        className="w-full p-6 bg-gray-50 border border-[#FC6C85]/15 rounded-3xl text-gray-400 text-xs font-bold uppercase tracking-widest file:hidden cursor-pointer hover:border-[#FC6C85]/30 hover:bg-white transition-all shadow-inner"
                                    />
                                    <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-[#FC6C85]">
                                        <span className="text-2xl">📸</span>
                                    </div>
                                    <div className="absolute left-8 top-1/2 -translate-y-1/2 pointer-events-none font-bold text-xs text-[#444444]">
                                        {newPhotos.length > 0 ? `${newPhotos.length} Photos ready` : 'Click to Upload New Photos'}
                                    </div>
                                </div>
                                <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-widest mt-4">New photos will be saved when you click "Save Profile"</p>
                            </div>
                        </div>

                        {/* My Moments Section */}
                        <div className="bg-white p-10 rounded-[3rem] border border-[#FC6C85]/10 shadow-xl shadow-black/5 mt-10">
                            <div className="flex items-center justify-between mb-8 pb-6 border-b border-[#FC6C85]/5">
                                <h3 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight">My Moments</h3>
                                <span className="text-[10px] font-black text-[#FC6C85] uppercase tracking-widest bg-[#FC6C85]/5 px-4 py-2 rounded-xl">
                                    {profile?.posts?.length || 0} Posts
                                </span>
                            </div>

                            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-4 custom-scrollbar">
                                {profile?.posts?.length > 0 ? (
                                    profile.posts.map((post, i) => (
                                        <div key={i} className="p-6 bg-gray-50/50 rounded-2xl border border-[#FC6C85]/5 hover:border-[#FC6C85]/20 transition-all relative group overflow-hidden">
                                            <div className="absolute top-0 left-0 w-1.5 h-full bg-[#FC6C85]/10 group-hover:bg-[#FC6C85] transition-colors"></div>
                                            <p className="text-sm text-[#444444] font-medium leading-relaxed tracking-tight mb-4">
                                                {post.content}
                                            </p>
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-[#FC6C85]/40 uppercase tracking-widest">
                                                    {new Date(post.createdAt).toLocaleDateString(undefined, { 
                                                        year: 'numeric', 
                                                        month: 'short', 
                                                        day: 'numeric',
                                                        hour: '2-digit', 
                                                        minute: '2-digit' 
                                                    })}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-12 bg-gray-50/50 rounded-[2rem] border-2 border-dashed border-[#FC6C85]/10">
                                        <span className="text-4xl block mb-4">✍️</span>
                                        <p className="text-[10px] font-black text-[#FC6C85]/40 uppercase tracking-widest italic">No moments shared yet...</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {/* Interests Modal */}
            <AnimatePresence>
                {isInterestModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsInterestModalOpen(false)}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white w-full max-w-2xl max-h-[85vh] rounded-[3rem] overflow-hidden shadow-2xl relative flex flex-col border border-[#FC6C85]/10"
                        >
                            <div className="p-8 border-b border-[#FC6C85]/5 flex items-center justify-between bg-[#FDFDFD]">
                                <div>
                                    <h3 className="text-xl font-black text-[#444444] uppercase tracking-tight">Discover Interests</h3>
                                    <p className="text-[10px] font-black text-[#FC6C85] uppercase tracking-widest mt-1">Select up to 5 that define you</p>
                                </div>
                                <button
                                    onClick={() => setIsInterestModalOpen(false)}
                                    className="w-12 h-12 flex items-center justify-center bg-gray-50 rounded-full text-gray-400 hover:text-[#FC6C85] transition-colors"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
                                {interestsLoading ? (
                                    <div className="text-center py-20 text-[#FC6C85]/30 font-black uppercase tracking-widest text-xs">Curating categories...</div>
                                ) : interests.length > 0 ? (
                                    interests.map((category, idx) => (
                                        <div key={idx} className="space-y-4">
                                            <h4 className="text-[10px] font-black text-[#FC6C85]/60 uppercase tracking-[0.2em] ml-2">
                                                {category.label}
                                            </h4>
                                            <div className="flex flex-wrap gap-2.5">
                                                {category.options.map((option) => (
                                                    <button
                                                        key={option}
                                                        type="button"
                                                        onClick={() => toggleInterest(option)}
                                                        className={`px-6 py-3 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all duration-300 border ${formData.interests.includes(option)
                                                            ? 'bg-[#FC6C85] text-white border-[#FC6C85] shadow-lg shadow-[#FC6C85]/20'
                                                            : 'bg-[#FDFDFD] text-[#444444]/60 border-[#FC6C85]/10 hover:border-[#FC6C85]/40'
                                                            } ${!formData.interests.includes(option) && formData.interests.length >= 5 ? 'opacity-30 cursor-not-allowed scale-95' : 'active:scale-95'}`}
                                                    >
                                                        {option}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-20 text-[#FC6C85]/10 font-black uppercase tracking-widest text-xs">No categories available</div>
                                )}
                            </div>

                            <div className="p-8 border-t border-[#FC6C85]/5 bg-gray-50/50 flex items-center justify-between">
                                <span className="text-[10px] font-black text-[#444444]/40 uppercase tracking-widest ml-4">
                                    {formData.interests.length} / 5 Selected
                                </span>
                                <button
                                    onClick={() => setIsInterestModalOpen(false)}
                                    className="bg-[#444444] text-white px-10 py-4 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-[#FC6C85] transition-all shadow-xl shadow-gray-200"
                                >
                                    Confirm Selections
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ProfilePage;
