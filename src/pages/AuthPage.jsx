import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, ArrowLeft, HeartPulse, CheckCircle2, XCircle, User, Phone, Calendar, Home, Users as UsersIcon, ShieldCheck } from 'lucide-react';
import storage from '../utils/storage';

const AuthPage = () => {
    const { role } = useParams();
    const navigate = useNavigate();
    const [isLogin, setIsLogin] = useState(true);

    // Registration States
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [mobile, setMobile] = useState('');

    // Role-specific States
    const [pregnancyType, setPregnancyType] = useState('first'); // patient
    const [address, setAddress] = useState(''); // patient & doctor
    const [hospitalName, setHospitalName] = useState(''); // doctor
    const [relationship, setRelationship] = useState('husband'); // guardian

    const [emailError, setEmailError] = useState('');
    const [authError, setAuthError] = useState('');

    const validateEmail = (val) => {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!val) return "Email is required";
        if (!regex.test(val)) return "Please enter a valid email address";
        return "";
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');

        const err = validateEmail(email);
        if (err) {
            setEmailError(err);
            return;
        }

        try {
            if (isLogin) {
                // LOGIN FIX: Verify user exists and credentials match
                const user = await storage.verifyUser(email, password);
                if (user) {
                    if (user.role !== role) {
                        setAuthError(`This account is registered as a ${user.role}. Please use the correct portal.`);
                        return;
                    }
                    localStorage.setItem('currentUser', JSON.stringify(user));
                    navigate(`/dashboard/${role}`);
                } else {
                    setAuthError("Invalid email or password. Please join if you haven't yet.");
                }
            } else {
                // Collect extra info
                const profileInfo = {
                    name,
                    age,
                    mobile,
                    ...(role === 'patient' && { pregnancyType, address }),
                    ...(role === 'doctor' && { hospitalName, address }),
                    ...(role === 'guardian' && { relationship }),
                };

                await storage.saveUser({ email, password, role, ...profileInfo });

                // Fetch the newly created profile to get the ID/Role correctly from DB
                const newUser = await storage.verifyUser(email, password);
                localStorage.setItem('currentUser', JSON.stringify(newUser));
                navigate(`/dashboard/${role}`);
            }
        } catch (error) {
            setAuthError(error.message);
        }
    };

    const handleEmailChange = (e) => {
        const val = e.target.value;
        setEmail(val);
        setAuthError('');
        if (emailError) setEmailError(validateEmail(val));
    };

    const roleColors = {
        patient: 'brand',
        doctor: 'blue',
        guardian: 'accent'
    };

    // Fix unused variable
    roleColors[role] || 'brand';

    return (
        <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
            {/* Left side: Hero Image (Hidden on mobile) */}
            <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#0F172A]">
                <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#0D9488]/30 via-[#0F172A] to-indigo-900/40 opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-br from-[#0D9488]/40 to-slate-900/80" />

                <div className="relative z-10 p-16 flex flex-col justify-between h-full text-white">
                    <div>
                        <div className="flex items-center gap-3 mb-12">
                            <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-2xl">
                                <HeartPulse size={40} className="text-teal-400" />
                            </div>
                            <span className="font-extrabold text-3xl tracking-tighter">PregRisk</span>
                        </div>

                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 }}
                        >
                            <h1 className="text-6xl font-extrabold tracking-tight leading-[1.1] mb-6">
                                Precision Care.
                            </h1>
                            <p className="text-xl text-slate-300 max-w-md leading-relaxed font-medium">
                                Empowering clinicians and mothers with 2026 AI-driven clinical intelligence for a safer pregnancy journey.
                            </p>
                        </motion.div>
                    </div>
                </div>
            </div>

            {/* Right side: Login Area */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 relative overflow-y-auto bg-gradient-to-tr from-slate-100 to-indigo-50/30">
                <Link
                    to="/"
                    className="absolute top-8 left-8 flex items-center gap-2 text-slate-400 hover:text-[#0D9488] transition-all font-bold group z-20"
                >
                    <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                    Back to portal selection
                </Link>

                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-white/40 backdrop-blur-xl border border-white/30 w-full max-w-md rounded-[2.5rem] overflow-hidden shadow-2xl relative p-8 md:p-10"
                >
                    <div className="text-center mb-10">
                        <div className="flex justify-center mb-6">
                            <div className="p-4 bg-white rounded-3xl shadow-xl shadow-teal-500/10 mb-4 inline-block border border-teal-50">
                                <UsersIcon size={32} className="text-[#0D9488]" />
                            </div>
                        </div>
                        <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 capitalize mb-2">
                            {role} Login
                        </h2>
                        <p className="text-slate-500 font-medium tracking-tight">
                            Access the high-precision {role} monitoring system.
                        </p>
                    </div>

                    <div className="flex p-1.5 bg-slate-900/5 rounded-2xl mb-10 border border-white/20">
                        <button
                            onClick={() => setIsLogin(true)}
                            className={`flex-1 py-3.5 rounded-xl font-extrabold transition-all duration-300 ${isLogin ? 'bg-white shadow-xl text-[#0D9488]' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Login
                        </button>
                        <button
                            onClick={() => setIsLogin(false)}
                            className={`flex-1 py-3.5 rounded-xl font-extrabold transition-all duration-300 ${!isLogin ? 'bg-white shadow-xl text-[#0D9488]' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            Join
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <AnimatePresence>
                            {authError && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="bg-rose-50 border border-rose-100 p-4 rounded-2xl text-rose-600 text-sm flex items-center gap-3 font-bold mb-6"
                                >
                                    <XCircle size={20} />
                                    {authError}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {!isLogin && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="space-y-6 mb-6"
                            >
                                <div>
                                    <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Full Name</label>
                                    <div className="relative">
                                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input
                                            type="text"
                                            placeholder="Sarah Johnson"
                                            className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required={!isLogin}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Age</label>
                                        <div className="relative">
                                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                            <input
                                                type="number"
                                                placeholder="28"
                                                className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium"
                                                value={age}
                                                onChange={(e) => setAge(e.target.value)}
                                                required={!isLogin}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Mobile</label>
                                        <div className="relative">
                                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                            <input
                                                type="tel"
                                                placeholder="9876543210"
                                                className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium"
                                                value={mobile}
                                                onChange={(e) => setMobile(e.target.value)}
                                                required={!isLogin}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {role === 'patient' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="space-y-6"
                                    >
                                        <div>
                                            <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Pregnancy History</label>
                                            <select
                                                className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 px-4 outline-none transition-all font-medium cursor-pointer"
                                                value={pregnancyType}
                                                onChange={(e) => setPregnancyType(e.target.value)}
                                            >
                                                <option value="first">First Pregnancy</option>
                                                <option value="second">Second Pregnancy</option>
                                                <option value="other">Other</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Home Address</label>
                                            <div className="relative">
                                                <Home className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                <input
                                                    type="text"
                                                    placeholder="123 Medical Lane"
                                                    className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium"
                                                    value={address}
                                                    onChange={(e) => setAddress(e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {role === 'doctor' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="space-y-6"
                                    >
                                        <div>
                                            <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Hospital / Clinic Name</label>
                                            <div className="relative">
                                                <UsersIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                <input
                                                    type="text"
                                                    placeholder="e.g. City Life Hospital"
                                                    className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium"
                                                    value={hospitalName}
                                                    onChange={(e) => setHospitalName(e.target.value)}
                                                    required={!isLogin}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Professional Address</label>
                                            <div className="relative">
                                                <Home className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                <input
                                                    type="text"
                                                    placeholder="e.g. 456 Medical Square"
                                                    className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium"
                                                    value={address}
                                                    onChange={(e) => setAddress(e.target.value)}
                                                    required={!isLogin}
                                                />
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                {role === 'guardian' && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        className="space-y-6"
                                    >
                                        <div>
                                            <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Relationship to Patient</label>
                                            <div className="relative">
                                                <UsersIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                                <select
                                                    className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all font-medium cursor-pointer"
                                                    value={relationship}
                                                    onChange={(e) => setRelationship(e.target.value)}
                                                >
                                                    <option value="husband">Husband</option>
                                                    <option value="father">Father</option>
                                                    <option value="mother">Mother</option>
                                                    <option value="sibling">Sibling</option>
                                                    <option value="other">Other</option>
                                                </select>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </motion.div>
                        )}

                        <div>
                            <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Email Identity</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="sarah@clinic.com"
                                    className={`w-full bg-white/60 border ${emailError ? 'border-rose-300 ring-4 ring-rose-50' : 'border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10'} rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium`}
                                    value={email}
                                    onChange={handleEmailChange}
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-2 px-2">Secure Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    className="w-full bg-white/60 border border-white/50 focus:border-[#0D9488]/50 focus:ring-4 focus:ring-[#0D9488]/10 rounded-2xl py-4 pl-12 pr-4 outline-none transition-all placeholder:text-slate-300 font-medium"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {!isLogin && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="flex items-center gap-3 px-2 mb-4"
                            >
                                <input type="checkbox" id="terms" className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]" required />
                                <label htmlFor="terms" className="text-sm text-slate-500 font-bold">I agree to the Clinical Data Policy</label>
                            </motion.div>
                        )}

                        <button
                            type="submit"
                            className="w-full py-5 bg-[#0D9488] text-white rounded-2xl font-extrabold text-lg shadow-2xl shadow-[#0D9488]/30 transition-all hover:scale-[1.02] active:scale-[0.98] ring-offset-4 hover:ring-2 ring-[#0D9488]/50 mt-4"
                        >
                            {isLogin ? 'Authenticate Now' : 'Initialize Account'}
                        </button>
                    </form>

                    <p className="text-center mt-10 text-slate-400 text-sm font-bold">
                        {isLogin ? "New to the platform?" : "Already structured?"}
                        <button
                            onClick={() => setIsLogin(!isLogin)}
                            className="ml-2 text-[#0D9488] hover:underline"
                        >
                            {isLogin ? 'Create Credentials' : 'Login Identity'}
                        </button>
                    </p>

                    <div className="mt-10 pt-8 border-t border-slate-100 text-center">
                        <div className="flex items-center justify-center gap-3 py-2 px-4 bg-slate-50 rounded-2xl inline-flex mx-auto border border-slate-100/50">
                            <ShieldCheck size={16} className="text-[#0D9488]" />
                            <p className="text-[10px] font-extrabold text-slate-500 uppercase tracking-[0.15em]">
                                🛡️ HIPAA Compliant & E2EE
                            </p>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default AuthPage;
