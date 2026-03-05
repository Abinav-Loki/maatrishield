import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Users, UserRound, ShieldCheck, HeartPulse } from 'lucide-react';

const PortalCard = ({ role, title, description, icon: Icon, colorClass, delay }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.5 }}
        whileHover={{ scale: 1.05 }}
        className="glass p-8 rounded-3xl flex flex-col items-center text-center group cursor-pointer"
    >
        <div className={`p-4 rounded-2xl ${colorClass} text-white mb-6 group-hover:scale-110 transition-transform duration-300`}>
            <Icon size={32} />
        </div>
        <h3 className="text-2xl font-bold mb-3">{title}</h3>
        <p className="text-slate-600 mb-8 leading-relaxed">
            {description}
        </p>
        <Link
            to={`/auth/${role}`}
            className="btn-primary w-full"
        >
            Enter Portal
        </Link>
    </motion.div>
);

const LandingPage = () => {
    return (
        <div
            className="min-h-screen py-20 px-4 md:px-8 bg-cover bg-center bg-no-repeat relative overflow-x-hidden"
            style={{ background: 'linear-gradient(135deg, #f1f5f9 0%, #e0f2fe 50%, #f0fdf4 100%)' }}
        >
            {/* Overlay to ensure readability and consistency */}
            <div className="absolute inset-0 bg-slate-100/80 backdrop-blur-[2px]" />

            <div className="max-w-7xl mx-auto flex flex-col items-center relative z-10">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center mb-16"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-50 text-brand-600 font-medium mb-6">
                        <HeartPulse size={20} />
                        <span>Advanced Pregnancy Monitoring</span>
                    </div>
                    <h1 className="text-5xl md:text-7xl font-extrabold mb-6 tracking-tight text-slate-900">
                        Empowering Every <br />
                        <span className="text-teal-600">Pregnancy Journey</span>
                    </h1>
                    <p className="text-xl text-slate-600 max-w-2xl mx-auto font-medium">
                        AI-driven risk detection and 24/7 monitoring for a safer, healthier experience for mother and child.
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
                    <PortalCard
                        role="patient"
                        title="Patient Portal"
                        description="Track your symptoms daily, monitor vitals, and get instant risk assessments from our AI models."
                        icon={UserRound}
                        colorClass="bg-brand-500"
                        delay={0.2}
                    />
                    <PortalCard
                        role="doctor"
                        title="Doctor Portal"
                        description="Manage your clinical caseload, review real-time patient data, and receive critical alerts 24/7."
                        icon={Users}
                        colorClass="bg-blue-500"
                        delay={0.4}
                    />
                    <PortalCard
                        role="guardian"
                        title="Guardian Portal"
                        description="Stay informed about your loved one's health status and be the first to know in case of emergencies."
                        icon={ShieldCheck}
                        colorClass="bg-accent-600"
                        delay={0.6}
                    />
                </div>

                <motion.footer
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1 }}
                    className="mt-20 text-slate-400 text-sm"
                >
                    &copy; 2026 Pregnancy Risk Detector PWA &bull; Secure & HIPAA Compliant
                </motion.footer>
            </div>
        </div>
    );
};

export default LandingPage;
