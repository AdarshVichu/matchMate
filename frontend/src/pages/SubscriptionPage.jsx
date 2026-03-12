import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const plans = [
    {
        id: 'weekly',
        name: 'Weekly',
        price: '₹199',
        duration: '7 Days',
        features: ['Unlimited Likes', 'See Who Liked You', 'Advanced Filters', 'Premium Badge'],
        popular: false
    },
    {
        id: 'monthly',
        name: 'Monthly',
        price: '₹599',
        duration: '30 Days',
        features: ['Unlimited Likes', 'See Who Liked You', 'Advanced Filters', 'Premium Badge', 'Priority Support'],
        popular: true
    },
    {
        id: '3months',
        name: '3 Months',
        price: '₹1,499',
        duration: '90 Days',
        features: ['Unlimited Likes', 'See Who Liked You', 'Advanced Filters', 'Premium Badge', 'Saving 15%'],
        popular: false
    },
    {
        id: '6months',
        name: '6 Months',
        price: '₹2,499',
        duration: '180 Days',
        features: ['Unlimited Likes', 'See Who Liked You', 'Advanced Filters', 'Premium Badge', 'Best Value - Saving 30%'],
        popular: false
    }
];

const checkoutApi = 'http://localhost:5000/api/subscription/checkout';
const verifyApi = 'http://localhost:5000/api/subscription/verify';
const priorityCheckoutApi = 'http://localhost:5000/api/subscription/priority-likes/checkout';
const priorityVerifyApi = 'http://localhost:5000/api/subscription/priority-likes/verify';

const priorityBundles = [
    {
        id: '5stars',
        name: '5 Priority Likes',
        price: '₹199',
        description: 'Get noticed faster. Your profile appears first.',
        icon: '⭐',
        count: 5
    },
    {
        id: '10stars',
        name: '10 Priority Likes',
        price: '₹349',
        description: 'Best for active matchseekers. Top of the queue guaranteed.',
        icon: '⭐⭐',
        count: 10,
        popular: true
    }
];

const SubscriptionPage = () => {
    const { token, user } = useSelector(state => state.auth);
    const [loading, setLoading] = useState(null);
    const { showToast } = useToast();
    const isSubscribed = user?.subscriptionType !== 'none' && user?.subscriptionEndDate && new Date(user.subscriptionEndDate) > new Date();


    const loadRazorpay = () => {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const handleSubscription = async (planId) => {
        setLoading(planId);
        const res = await loadRazorpay();

        if (!res) {
            showToast('Error', 'Razorpay SDK failed to load. Are you online?', '❌');
            setLoading(null);
            return;
        }

        try {
            const { data } = await axios.post(checkoutApi,
                { planId },
                { headers: { 'x-auth-token': token } }
            );

            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: data.order.amount,
                currency: data.order.currency,
                name: 'MatchMate Premium',
                description: `Subscription for ${planId} plan`,
                image: 'https://via.placeholder.com/128',
                order_id: data.order.id,
                handler: async (response) => {
                    try {
                        const verifyRes = await axios.post(verifyApi,
                            response,
                            { headers: { 'x-auth-token': token } }
                        );
                        if (verifyRes.data.success) {
                            showToast('Success', 'Subscription Activated!', '💎');
                            setTimeout(() => window.location.href = '/dashboard', 2000);
                        }
                    } catch (err) {
                        showToast('Error', 'Payment verification failed', '❌');
                    }
                },
                prefill: {
                    name: user.name,
                    email: user.email,
                },
                theme: {
                    color: '#FC6C85'
                }
            };

            const paymentObject = new window.Razorpay(options);
            paymentObject.open();
        } catch (err) {
            console.error(err);
            showToast('Error', 'Something went wrong', '❌');
        } finally {
            setLoading(null);
        }
    };

    const handlePriorityPurchase = async (bundleId) => {
        setLoading(bundleId);
        const res = await loadRazorpay();

        if (!res) {
            showToast('Error', 'Razorpay SDK failed to load', '❌');
            setLoading(null);
            return;
        }

        try {
            const { data } = await axios.post(priorityCheckoutApi,
                { bundleId },
                { headers: { 'x-auth-token': token } }
            );

            const options = {
                key: import.meta.env.VITE_RAZORPAY_KEY_ID,
                amount: data.order.amount,
                currency: data.order.currency,
                name: 'MatchMate Priority',
                description: `Purchase ${bundleId}`,
                order_id: data.order.id,
                handler: async (response) => {
                    try {
                        const verifyRes = await axios.post(priorityVerifyApi,
                            response,
                            { headers: { 'x-auth-token': token } }
                        );
                        if (verifyRes.data.success) {
                            showToast('Success', 'Priority Likes Added!', '⭐');
                            setTimeout(() => window.location.href = '/dashboard', 2000);
                        }
                    } catch (err) {
                        showToast('Error', 'Payment verification failed', '❌');
                    }
                },
                prefill: {
                    name: user.name,
                    email: user.email,
                },
                theme: {
                    color: '#FFB800'
                }
            };

            const paymentObject = new window.Razorpay(options);
            paymentObject.open();
        } catch (err) {
            console.error(err);
            showToast('Error', 'Something went wrong', '❌');
        } finally {
            setLoading(null);
        }
    };


    return (
        <div className="min-h-screen bg-[#FDFDFD] py-20 px-6">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-5xl font-black text-[#444444] tracking-tighter uppercase mb-4"
                    >
                        {isSubscribed ? <>Your <span className="text-[#FC6C85]">Membership</span></> : <>Upgrade to <span className="text-[#FC6C85]">Premium</span></>}
                    </motion.h1>
                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-[#444444]/60 font-bold uppercase tracking-widest text-sm"
                    >
                        {isSubscribed ? (
                            `You are currently a ${user.subscriptionType} member. Valid until ${new Date(user.subscriptionEndDate).toLocaleDateString()}`
                        ) : (
                            "Unlock unlimited possibilities and find your perfect match faster"
                        )}
                    </motion.p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {plans.map((plan, index) => (
                        <motion.div
                            key={plan.id}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className={`relative bg-white p-8 rounded-[3rem] border-2 ${plan.popular ? 'border-[#FC6C85] shadow-2xl shadow-[#FC6C85]/10' : 'border-[#FC6C85]/5'} flex flex-col`}
                        >
                            {plan.popular && (
                                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#FC6C85] text-white px-6 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                                    Most Popular
                                </div>
                            )}

                            <h3 className="text-2xl font-black text-[#444444] uppercase tracking-tighter mb-1">{plan.name}</h3>
                            <div className="flex items-baseline gap-1 mb-6">
                                <span className="text-4xl font-black text-[#FC6C85]">{plan.price}</span>
                                <span className="text-xs font-bold text-[#444444]/40 uppercase tracking-widest">/ {plan.duration}</span>
                            </div>

                            <ul className="space-y-4 mb-10 flex-1">
                                {plan.features.map((feature, i) => (
                                    <li key={i} className="flex items-center gap-3 text-sm font-bold text-[#444444]/80">
                                        <span className="text-[#FC6C85]">✔</span> {feature}
                                    </li>
                                ))}
                            </ul>

                            <button
                                onClick={() => handleSubscription(plan.id)}
                                disabled={loading === plan.id || (isSubscribed && user.subscriptionType === plan.id)}
                                className={`w-full py-5 rounded-2xl font-black uppercase tracking-widest text-xs transition-all ${plan.popular ? 'bg-[#FC6C85] text-white hover:bg-[#444444]' : 'bg-[#444444] text-white hover:bg-[#FC6C85]'} disabled:opacity-50`}
                            >
                                {loading === plan.id ? 'Processing...' : (isSubscribed && user.subscriptionType === plan.id) ? 'Current Plan' : 'Get Started'}
                            </button>
                        </motion.div>
                    ))}
                </div>

                {/* Priority Likes Section */}
                <div className="mt-32">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-black text-[#444444] uppercase tracking-tighter mb-2">Get More <span className="text-amber-500">Priority Likes</span></h2>
                        <p className="text-xs font-bold text-[#444444]/40 uppercase tracking-widest">Jump to the front of the queue and get matched faster</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        {priorityBundles.map((bundle, index) => (
                            <motion.div
                                key={bundle.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: index * 0.1 }}
                                className={`relative bg-white p-10 rounded-[3rem] border-2 ${bundle.popular ? 'border-amber-500 shadow-2xl shadow-amber-500/10' : 'border-amber-500/10'} flex flex-col items-center text-center group`}
                            >
                                <div className="text-5xl mb-6 group-hover:scale-110 transition-transform duration-500">{bundle.icon}</div>
                                <h3 className="text-2xl font-black text-[#444444] uppercase tracking-tighter mb-2">{bundle.name}</h3>
                                <p className="text-sm font-medium text-[#444444]/60 mb-8 max-w-[200px]">{bundle.description}</p>
                                
                                <div className="mt-auto w-full">
                                    <button
                                        onClick={() => handlePriorityPurchase(bundle.id)}
                                        disabled={loading === bundle.id}
                                        className="w-full bg-[#444444] text-white py-5 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-amber-500 transition-all flex items-center justify-center gap-2 group/btn"
                                    >
                                        <span>{loading === bundle.id ? 'Processing...' : `Buy for ${bundle.price}`}</span>
                                        <span className="opacity-0 group-hover/btn:opacity-100 transition-opacity">⭐</span>
                                    </button>
                                </div>

                                {bundle.popular && (
                                    <div className="absolute top-6 right-8 bg-amber-500 text-white px-4 py-1 rounded-full text-[8px] font-black uppercase tracking-widest">
                                        Best Value
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </div>
                    
                    <div className="mt-12 bg-amber-50/50 border border-amber-200/50 p-6 rounded-[2rem] max-w-2xl mx-auto">
                        <div className="flex gap-4 items-center">
                            <span className="text-2xl">💡</span>
                            <p className="text-xs font-medium text-amber-900/70 leading-relaxed">
                                <span className="font-bold text-amber-900 uppercase tracking-wider block mb-1">How it works</span>
                                When you send a Priority Like, your profile is prioritized in the recipient's swipe queue, making it 3x more likely for you to get a match!
                            </p>
                        </div>
                    </div>
                </div>


                <div className="mt-20 text-center">
                    <p className="text-[10px] font-bold text-[#444444]/30 uppercase tracking-[0.3em]">
                        Secure Payment via Razorpay • Cancel Anytime • 24/7 Support
                    </p>
                </div>
            </div>
        </div>
    );
};

export default SubscriptionPage;
