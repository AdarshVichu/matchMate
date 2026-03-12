import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';

import { useEffect } from 'react';
import axios from 'axios';
import { setUser, setLoading } from './store/authSlice';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import Dashboard from './pages/Dashboard';
import ChatPage from './pages/ChatPage';
import AdminDashboard from './pages/AdminDashboard';
import SubscriptionPage from './pages/SubscriptionPage';
import ModernDiscovery from './pages/ModernDiscovery';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';

// Protected Route Component
const PrivateRoute = ({ children }) => {
    const { isAuthenticated, loading } = useSelector((state) => state.auth);
    if (loading) return (
        <div className="flex flex-col justify-center items-center h-screen bg-[#FAF9F6]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500 shadow-[0_0_15px_rgba(255,223,0,0.2)] mb-4"></div>
            <span className="text-amber-600/30 font-bold uppercase tracking-[0.3em] text-[10px]">Loading Profile...</span>
        </div>
    );
    return isAuthenticated ? children : <Navigate to="/auth" />;
};

// Admin Route Component
const AdminRoute = ({ children }) => {
    const { isAuthenticated, user, loading } = useSelector((state) => state.auth);
    if (loading) return (
        <div className="flex flex-col justify-center items-center h-screen bg-[#FAF9F6]">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500 shadow-[0_0_15px_rgba(255,223,0,0.2)] mb-4"></div>
            <span className="text-amber-600/30 font-bold uppercase tracking-[0.3em] text-[10px]">Verifying Access...</span>
        </div>
    );
    if (!isAuthenticated) return <Navigate to="/auth" />;
    return user?.role === 'admin' ? children : <Navigate to="/dashboard" />;
};


function App() {
    const dispatch = useDispatch();
    const token = useSelector((state) => state.auth.token);

    useEffect(() => {
        const fetchUser = async () => {
            if (token) {
                axios.defaults.headers.common['x-auth-token'] = token;
                try {
                    const res = await axios.get('http://localhost:5000/api/auth/me');
                    dispatch(setUser(res.data));
                } catch (err) {
                    console.error('Auth check failed', err);
                    dispatch(setUser(null));
                }
            } else {
                delete axios.defaults.headers.common['x-auth-token'];
                dispatch(setLoading(false));
            }
        };
        fetchUser();
    }, [token, dispatch]);

    return (
        <SocketProvider>
            <ToastProvider>
                <Router>
                    <NotificationProvider>
                        <Navbar />
                        <Routes>
                            <Route path="/" element={<LandingPage />} />
                            <Route path="/auth" element={<AuthPage />} />
                            <Route
                                path="/dashboard"
                                element={
                                    <PrivateRoute>
                                        <Dashboard />
                                    </PrivateRoute>
                                }
                            />
                            <Route
                                path="/profile"
                                element={
                                    <PrivateRoute>
                                        <ProfilePage />
                                    </PrivateRoute>
                                }
                            />
                            <Route
                                path="/chat"
                                element={
                                    <PrivateRoute>
                                        <ChatPage />
                                    </PrivateRoute>
                                }
                            />
                            <Route
                                path="/admin"
                                element={
                                    <AdminRoute>
                                        <AdminDashboard />
                                    </AdminRoute>
                                }
                            />
                            <Route
                                path="/subscription"
                                element={
                                    <PrivateRoute>
                                        <SubscriptionPage />
                                    </PrivateRoute>
                                }
                            />
                            <Route
                                path="/modern-discovery"
                                element={
                                    <PrivateRoute>
                                        <ModernDiscovery />
                                    </PrivateRoute>
                                }
                            />
                        </Routes>
                    </NotificationProvider>
                </Router>
            </ToastProvider>
        </SocketProvider>
    );
}


export default App;
