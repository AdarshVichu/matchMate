import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const updateProfileApi = async (formData) => {
    const { data } = await axios.put('http://localhost:5000/api/users/profile', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return data;
};

const MediaUploadModal = ({ isOpen, onClose }) => {
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [previews, setPreviews] = useState([]);
    const [uploadProgress, setUploadProgress] = useState(0);
    const queryClient = useQueryClient();

    const mutation = useMutation({
        mutationFn: updateProfileApi,
        onSuccess: () => {
            alert('Media uploaded successfully!');
            queryClient.invalidateQueries(['userStats']);
            queryClient.invalidateQueries(['feed']);
            onClose();
            resetState();
        },
        onError: (err) => {
            console.error(err);
            const errorMessage = err.response?.data?.error || err.response?.data?.message || 'Failed to upload media. Please try again.';
            alert(errorMessage);
        }
    });

    const resetState = () => {
        setSelectedFiles([]);
        setPreviews([]);
        setUploadProgress(0);
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        if (files.length + selectedFiles.length > 5) {
            alert('Maximum 5 files allowed.');
            return;
        }

        const newFiles = [...selectedFiles, ...files];
        setSelectedFiles(newFiles);

        const newPreviews = files.map(file => ({
            url: URL.createObjectURL(file),
            type: file.type.startsWith('video') ? 'video' : 'image'
        }));
        setPreviews([...previews, ...newPreviews]);
    };

    const removeFile = (index) => {
        const newFiles = [...selectedFiles];
        newFiles.splice(index, 1);
        setSelectedFiles(newFiles);

        const newPreviews = [...previews];
        URL.revokeObjectURL(newPreviews[index].url);
        newPreviews.splice(index, 1);
        setPreviews(newPreviews);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (selectedFiles.length === 0) return;

        const formData = new FormData();
        selectedFiles.forEach(file => {
            formData.append(file.type.startsWith('video') ? 'videos' : 'photos', file);
        });

        mutation.mutate(formData);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white rounded-[3rem] w-full max-w-2xl shadow-2xl shadow-black/20 border border-[#FC6C85]/20 overflow-hidden relative"
            >
                {/* Decoration */}
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#FC6C85]/5 rounded-full blur-3xl pointer-events-none"></div>

                <div className="p-8 border-b border-[#FC6C85]/10 flex justify-between items-center bg-gray-50/50">
                    <h2 className="text-xl font-black text-[#444444] uppercase tracking-tighter">Share your Moments</h2>
                    <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-[#FC6C85]/10 text-[#FC6C85] hover:bg-[#FC6C85] hover:text-white transition duration-500 font-bold">
                        ✕
                    </button>
                </div>

                <div className="p-10 space-y-8">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <AnimatePresence>
                            {previews.map((preview, index) => (
                                <motion.div
                                    key={index}
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                    className="relative aspect-square rounded-3xl overflow-hidden border border-[#FC6C85]/10 group"
                                >
                                    {preview.type === 'video' ? (
                                        <video src={preview.url} className="w-full h-full object-cover" />
                                    ) : (
                                        <img src={preview.url} className="w-full h-full object-cover" alt="Preview" />
                                    )}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                        <button
                                            onClick={() => removeFile(index)}
                                            className="bg-white text-rose-500 p-3 rounded-full hover:scale-110 transition transition-transform"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                    <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 backdrop-blur-md rounded-lg text-[8px] font-black text-white uppercase tracking-widest">
                                        {preview.type}
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {selectedFiles.length < 5 && (
                            <label className="aspect-square rounded-3xl border-2 border-dashed border-[#FC6C85]/20 hover:border-[#FC6C85] transition-colors cursor-pointer flex flex-col items-center justify-center gap-3 bg-gray-50/50 group">
                                <span className="text-3xl transition-transform group-hover:scale-110">📸</span>
                                <span className="text-[10px] font-black text-[#FC6C85] uppercase tracking-widest">Add Media</span>
                                <input type="file" multiple accept="image/*,video/*" onChange={handleFileChange} className="hidden" />
                            </label>
                        )}
                    </div>

                    <div className="space-y-4">
                        <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-[#444444]/40">
                            <span>Upload Guidelines</span>
                            <span>{selectedFiles.length} / 5</span>
                        </div>
                        <ul className="text-[10px] space-y-2 text-[#444444]/60 font-medium">
                            <li className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-[#FC6C85] rounded-full"></span>
                                Supports Photos (JPG, PNG, GIF) and Videos (MP4, MOV)
                            </li>
                            <li className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-[#FC6C85] rounded-full"></span>
                                Max file size: 50MB per file
                            </li>
                        </ul>
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={selectedFiles.length === 0 || mutation.isLoading}
                        className="w-full bg-[#444444] text-white font-black uppercase tracking-[0.2em] text-sm py-6 rounded-[2rem] hover:bg-[#FC6C85] transition shadow-2xl shadow-[#FC6C85]/10 disabled:opacity-50 active:scale-95 flex items-center justify-center gap-4"
                    >
                        {mutation.isLoading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                UPLOADING...
                            </>
                        ) : 'UPLOAD MOMENTS'}
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default MediaUploadModal;
