import { useState, useEffect, useContext, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import SocketContext from '../context/SocketContext';
import { useNotifications } from '../context/NotificationContext';

const fetchMatches = async () => {
    const { data } = await axios.get('http://localhost:5000/api/matches');
    return data;
};

const fetchMessagesApi = async (userId) => {
    const { data } = await axios.get(`http://localhost:5000/api/messages/${userId}`);
    return data;
};

const sendMessageApi = async ({ receiverId, message }) => {
    const { data } = await axios.post('http://localhost:5000/api/messages', {
        receiverId,
        message
    });
    return data;
};

const markMessagesAsReadApi = async (senderId) => {
    const { data } = await axios.put(`http://localhost:5000/api/messages/read/${senderId}`);
    return data;
};

const ChatPage = () => {
    const { user } = useSelector((state) => state.auth);
    const { socket } = useContext(SocketContext);
    const { unreadMessages, clearUnreadForUser, setActiveChatId } = useNotifications();
    const queryClient = useQueryClient();

    const [currentChat, setCurrentChat] = useState(null);
    const [newMessage, setNewMessage] = useState("");

    // TanStack Query for matches
    const { data: matches, isLoading: matchesLoading } = useQuery({
        queryKey: ['matches'],
        queryFn: fetchMatches,
    });

    const location = useLocation();
    const preSelectedMatchId = location.state?.selectedMatchId;

    useEffect(() => {
        if (preSelectedMatchId && matches) {
            const found = matches.find(m => m._id === preSelectedMatchId);
            if (found) {
                setCurrentChat(found);
                // Clear state to avoid re-selecting on manual navigation later
                window.history.replaceState({}, document.title);
            }
        }
    }, [preSelectedMatchId, matches]);

    const { data: messageHistory, isLoading: messagesLoading } = useQuery({
        queryKey: ['messages', currentChat?.user?._id],
        queryFn: () => fetchMessagesApi(currentChat.user._id),
        enabled: !!currentChat?.user?._id,
    });

    // Local state for messages to handle real-time socket updates
    const [messages, setMessages] = useState([]);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, currentChat]);

    const markReadMutation = useMutation({
        mutationFn: markMessagesAsReadApi,
        onSuccess: () => {
            // Update the matches list local state to clear unread count
            queryClient.setQueryData(['matches'], (oldMatches) => {
                if (!oldMatches) return oldMatches;
                return oldMatches.map(m =>
                    m.user?._id === currentChat?.user?._id
                        ? { ...m, unreadCount: 0 }
                        : m
                );
            });
        }
    });

    useEffect(() => {
        if (currentChat?.user?._id) {
            setActiveChatId(currentChat.user._id);
        } else {
            setActiveChatId(null);
        }

        return () => setActiveChatId(null);
    }, [currentChat, setActiveChatId]);

    useEffect(() => {
        if (messageHistory) {
            setMessages(messageHistory);

            // Mark messages as read in the background when fetched
            if (currentChat?.user?._id) {
                markReadMutation.mutate(currentChat.user._id);
                clearUnreadForUser(currentChat.user._id);
            }
        }
    }, [messageHistory, currentChat, clearUnreadForUser]);

    useEffect(() => {
        if (socket) {
            const handleReceiveMessage = (data) => {
                // Reorder matches list: Move sender to top
                queryClient.setQueryData(['matches'], (oldMatches) => {
                    if (!oldMatches) return oldMatches;
                    const matchIdx = oldMatches.findIndex(m => m.user?._id === data.sender);

                    if (matchIdx !== -1) {
                        const updatedMatches = [...oldMatches];
                        const movedMatch = { ...updatedMatches[matchIdx] };

                        // Increment unread if NOT the current chat
                        if (!currentChat?.user || currentChat.user._id !== data.sender) {
                            movedMatch.unreadCount = (movedMatch.unreadCount || 0) + 1;
                        }

                        movedMatch.lastMessageAt = new Date().toISOString();

                        updatedMatches.splice(matchIdx, 1);
                        return [movedMatch, ...updatedMatches];
                    }
                    // If match not found (e.g., brand new match), we might need to refetch
                    queryClient.invalidateQueries(['matches']);
                    return oldMatches;
                });

                // If the message is part of the current chat
                if (currentChat?.user && data.sender === currentChat.user._id) {
                    setMessages((prev) => [...prev, data]);
                    // Mark as read immediately
                    markReadMutation.mutate(currentChat.user._id);
                    clearUnreadForUser(currentChat.user._id);
                } else if (data.sender === user._id) {
                    // Message from self
                    setMessages((prev) => [...prev, data]);
                }
            };

            socket.on('receive_message', handleReceiveMessage);
            return () => socket.off('receive_message');
        }
    }, [socket, currentChat, user._id]);

    const sendMutation = useMutation({
        mutationFn: sendMessageApi,
        onSuccess: (data) => {
            // Local update for immediate feedback (socket already handles broadcast but we need the saved message too)
            // Actually, we already push to `messages` in the socket handler if we broadcast to self?
            // In index.js: io.to(data.receiverId).emit('receive_message', data);
            // So we need to add it locally or emit to self too.
            setMessages((prev) => [...prev, data]);
            setNewMessage("");
            queryClient.invalidateQueries(['messages', currentChat?.user?._id]);
        }
    });


    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !currentChat?.user) return;

        const messageData = {
            receiverId: currentChat.user._id,
            message: newMessage,
            sender: user._id,
            senderName: user.name,
            senderPhoto: user.photos?.[0]
        };

        // Emit socket
        socket.emit('send_message', messageData);

        // Save to DB
        sendMutation.mutate({
            receiverId: currentChat.user._id,
            message: newMessage
        });
    };

    if (matchesLoading) return (
        <div className="flex justify-center items-center h-screen bg-[#FDFDFD]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#FC6C85] shadow-[0_0_15px_rgba(252,108,133,0.3)]"></div>
        </div>
    );

    return (
        <div className="container mx-auto p-4 flex h-[calc(100vh-100px)] gap-6 bg-[#FDFDFD]">
            <div className="w-1/3 bg-white rounded-[3rem] shadow-xl shadow-black/5 border border-[#FC6C85]/10 overflow-hidden flex flex-col">
                <div className="p-8 border-b border-[#FC6C85]/10 bg-white flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight">Conversations</h2>
                        <p className="text-[#FC6C85] text-xs font-bold uppercase tracking-[0.2em] mt-3">Recent Matches</p>
                    </div>
                    {unreadMessages?.length > 0 && (
                        <span className="bg-[#FC6C85]/10 text-[#FC6C85] text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest border border-[#FC6C85]/20 shadow-sm animate-pulse">
                            {unreadMessages.length} New
                        </span>
                    )}
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
                    {matches?.map((match) => (
                        <div
                            key={match._id}
                            onClick={() => setCurrentChat(match)}
                            className={`flex items-center p-5 rounded-[2.5rem] cursor-pointer transition-all duration-300 border ${currentChat?._id === match._id ? 'bg-[#FC6C85]/5 border-[#FC6C85]/20 shadow-[0_0_20px_rgba(252,108,133,0.05)]' : 'hover:bg-gray-50 border-transparent'}`}
                        >
                            <div className="relative">
                                <img
                                    src={match.user?.photos && match.user.photos.length > 0 ? `http://localhost:5000${match.user.photos[0]}` : 'https://via.placeholder.com/50'}
                                    alt={match.user?.name}
                                    className={`w-14 h-14 rounded-full object-cover border-2 shadow-2xl transition duration-500 ${currentChat?._id === match._id ? 'border-[#FC6C85] p-0.5' : 'border-[#FC6C85]/20'}`}
                                />
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-4 border-white rounded-full"></div>
                            </div>
                            <div className="ml-5 flex-1 flex justify-between items-center">
                                <div>
                                    <span className={`font-bold uppercase tracking-tight block transition ${currentChat?._id === match._id ? 'text-[#FC6C85] text-lg' : 'text-[#444444]'}`}>{match.user?.name}</span>
                                    <p className="text-xs font-extrabold text-gray-500 uppercase tracking-widest mt-1">Verified Member</p>
                                </div>
                                {match.unreadCount > 0 && (
                                    <div className="bg-[#FC6C85] text-white text-[10px] font-black w-6 h-6 flex items-center justify-center rounded-full border-2 border-white animate-bounce shadow-lg shadow-[#FC6C85]/20">
                                        {match.unreadCount}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                    {(!matches || matches.length === 0) && (
                        <div className="text-center py-20 bg-gray-100 rounded-[2.5rem] mt-6">
                            <span className="text-5xl block mb-6 opacity-40">👋</span>
                            <p className="text-xs font-bold text-[#444444]/60 uppercase tracking-widest leading-loose">No conversations yet.<br />Like someone to get started!</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Chat Window */}
            <div className="w-2/3 bg-white rounded-[3rem] shadow-2xl shadow-black/5 border border-[#FC6C85]/10 overflow-hidden flex flex-col relative">
                {/* Background Glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#FC6C85]/5 rounded-full blur-[100px] pointer-events-none"></div>

                {currentChat ? (
                    <>
                        <div className="px-10 py-6 border-b border-[#FC6C85]/10 flex items-center justify-between bg-gray-50/50 backdrop-blur-xl relative z-10">
                            <div className="flex items-center">
                                <div className="relative mr-5">
                                    <img
                                        src={currentChat.user?.photos && currentChat.user.photos.length > 0 ? `http://localhost:5000${currentChat.user.photos[0]}` : 'https://via.placeholder.com/50'}
                                        alt={currentChat.user?.name}
                                        className="w-12 h-12 rounded-full object-cover border-2 border-[#FC6C85] p-0.5"
                                    />
                                    <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                                </div>
                                <div>
                                    <h3 className="text-xl font-extrabold text-[#444444] uppercase tracking-tight">{currentChat.user?.name}</h3>
                                    <span className="text-[9px] font-bold text-green-600 uppercase tracking-widest flex items-center gap-1.5 mt-1">
                                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                                        Active Now
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-6 p-10 bg-gray-50/30 scrollbar-hide relative z-10">
                            {messagesLoading ? (
                                <div className="flex flex-col justify-center items-center h-full text-[#FC6C85]/30">
                                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#FC6C85] mb-4 opcaity-50"></div>
                                    <span className="text-xs font-extrabold text-gray-500 uppercase tracking-widest">Loading messages...</span>
                                </div>
                            ) : (
                                messages.map((msg, index) => (
                                    <div key={index} className={`flex ${msg.sender === user._id ? 'justify-end' : 'justify-start'}`}>
                                        <div className={`max-w-[70%] px-6 py-4 rounded-[1.8rem] shadow-2xl transition duration-500 hover:scale-[1.02] ${msg.sender === user._id ? 'bg-[#FC6C85] text-white font-bold rounded-tr-none shadow-[#FC6C85]/10' : 'bg-white text-[#444444] font-medium rounded-tl-none border border-[#FC6C85]/10 shadow-black/5'}`}>
                                            <p className="text-sm leading-relaxed tracking-tight">{msg.message}</p>
                                        </div>
                                    </div>
                                ))
                            )
                            }
                            {(!messages || messages.length === 0) && !messagesLoading && (
                                <div className="text-center py-20">
                                    <div className="bg-[#FC6C85]/5 p-8 rounded-3xl inline-block border border-[#FC6C85]/20 border-dashed">
                                        <p className="text-xs font-bold text-gray-800 uppercase tracking-[0.2em] leading-loose">
                                            Say hello to {currentChat.user?.name?.split(' ')[0]}<br />
                                            <span className="text-[#FC6C85] font-black">You matched with each other</span>
                                        </p>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        <div className="p-8 bg-white border-t border-[#FC6C85]/10 relative z-10">
                            <form onSubmit={handleSendMessage} className="flex gap-4">
                                <input
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Type a message..."
                                    className="flex-1 p-5 bg-gray-50 border border-[#FC6C85]/10 rounded-2xl text-[#444444] font-bold focus:border-[#FC6C85]/30 outline-none transition placeholder:text-gray-400"
                                />
                                <button
                                    type="submit"
                                    disabled={!newMessage.trim() || sendMutation.isLoading}
                                    className="bg-[#444444] text-white px-10 py-5 rounded-2xl font-bold uppercase tracking-widest text-sm hover:bg-[#FC6C85] transition shadow-xl shadow-gray-200 disabled:opacity-30 active:scale-95"
                                >
                                    {sendMutation.isLoading ? '...' : 'Send'}
                                </button>
                            </form>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center bg-gray-50/50 p-20 text-center relative z-10">
                        <div className="w-24 h-24 bg-[#FC6C85]/10 rounded-full border border-[#FC6C85]/20 flex items-center justify-center mb-8 shadow-sm">
                            <span className="text-5xl">✨</span>
                        </div>
                        <h2 className="text-3xl font-extrabold text-[#444444] uppercase tracking-tight mb-4">Messages</h2>
                        <p className="font-extrabold text-[#444444]/60 uppercase tracking-[0.2em] text-xs max-w-xs leading-relaxed">Select a match on the left to start chatting and find your connection.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChatPage;
