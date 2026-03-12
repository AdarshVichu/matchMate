import { createContext, useState, useEffect, useContext, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import SocketContext from './SocketContext';
import { useToast } from './ToastContext';
import { useLocation } from 'react-router-dom';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
    const [unreadMessages, setUnreadMessages] = useState([]);
    const { socket } = useContext(SocketContext);
    const { showToast } = useToast();
    const location = useLocation();
    const { isAuthenticated, token } = useSelector(state => state.auth);
    const activeChatIdRef = useRef(null);

    const setActiveChatId = useCallback((id) => {
        activeChatIdRef.current = id;
    }, []);

    // Initial fetch of unread messages
    useEffect(() => {
        const fetchUnread = async () => {
            if (isAuthenticated && token) {
                try {
                    const { data } = await axios.get('http://localhost:5000/api/messages/unread/all', {
                        headers: { 'x-auth-token': token }
                    });
                    setUnreadMessages(data);
                } catch (err) {
                    console.error('Failed to fetch unread messages', err);
                }
            }
        };
        fetchUnread();
    }, [isAuthenticated, token]);

    const handleReceiveMessage = useCallback((data) => {
        // Ensure the message has a unique ID for local state tracking
        const messageWithId = {
            ...data,
            _id: data._id || `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        };
        // Ignore if the message is from the currently active chat
        if (activeChatIdRef.current === data.sender) {
            return;
        }

        // Add to unread list
        setUnreadMessages((prev) => [...prev, messageWithId]);

        // Trigger Toast if not on Chat page
        if (location.pathname !== '/chat') {
            showToast(
                `New Message from ${data.senderName || 'Match'}`,
                data.message,
                data.senderPhoto
            );
        }
    }, [location.pathname, showToast]);

    const handleSuperLike = useCallback((data) => {
        showToast(
            '⭐ Super Liked You!',
            `${data.fromUser.name} is very interested in you!`,
            data.fromUser.photo ? `http://localhost:5000${data.fromUser.photo}` : null
        );
    }, [showToast]);

    const handleNewMatch = useCallback((data) => {
        showToast(
            '🎉 It\'s a Match!',
            `You and ${data.otherUser.name} liked each other!`,
            data.otherUser.photo ? `http://localhost:5000${data.otherUser.photo}` : null
        );
    }, [showToast]);

    useEffect(() => {
        if (socket) {
            socket.on('receive_message', handleReceiveMessage);
            socket.on('super_like', handleSuperLike);
            socket.on('new_match', handleNewMatch);
            return () => {
                socket.off('receive_message');
                socket.off('super_like');
                socket.off('new_match');
            };
        }
    }, [socket, handleReceiveMessage, handleSuperLike, handleNewMatch]);

    const clearUnreadForUser = useCallback((userId) => {
        setUnreadMessages((prev) => prev.filter(msg => {
            // sender might be an ID or an object with _id
            const senderId = msg.sender?._id || msg.sender;
            return senderId !== userId;
        }));
    }, []);

    const clearAllNotifications = useCallback(() => {
        setUnreadMessages([]);
    }, []);

    const removeOneNotification = useCallback((messageId) => {
        setUnreadMessages((prev) => prev.filter(msg => msg._id !== messageId));
    }, []);

    const uniqueUnreadUsersCount = useMemo(() => {
        return new Set(unreadMessages.map(msg => msg.sender?._id || msg.sender)).size;
    }, [unreadMessages]);

    return (
        <NotificationContext.Provider value={{
            unreadMessages,
            setUnreadMessages,
            clearUnreadForUser,
            clearAllNotifications,
            removeOneNotification,
            uniqueUnreadUsersCount,
            setActiveChatId
        }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
};

export default NotificationContext;
