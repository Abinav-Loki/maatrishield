import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Activity, Bell, Settings, LogOut, TrendingUp,
    AlertTriangle, Plus, X, Heart, Droplets,
    Thermometer, ChevronRight, LayoutDashboard,
    Users as UsersIcon, User, Search, Edit, Camera,
    MessageSquare, Sparkles, Bot, Trash2,
    Calendar, Download, CheckCircle2, Play, Square, Zap, Image,
    Mic, Pause
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, LineChart, Line,
    Legend, ReferenceLine
} from 'recharts';
import GaugeChart from 'react-gauge-chart';
import storage from '../utils/storage';
import CloudStatus from '../components/CloudStatus';
import { getAiCareAdvice, generateWeeklyClinicalReport } from '../services/aiAssistant';
import twilioMock from '../utils/twilio';
import browserNotifications from '../utils/notifications';

const Dashboard = () => {
    console.log("=== DASHBOARD RENDER START ===");
    const { role } = useParams();
    const navigate = useNavigate();
    const [currentUser, setCurrentUser] = useState(null);
    const [stats, setStats] = useState([]);
    const [alert, setAlert] = useState("");
    const [logs, setLogs] = useState([]);
    const [patients, setPatients] = useState([]);
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [isLogModalOpen, setIsLogModalOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [showQuickProfile, setShowQuickProfile] = useState(false);

    // Log Form State
    const [logForm, setLogForm] = useState({
        heartRate: '', systolic: '', diastolic: '', glucose: '', symptoms: ''
    });

    const [profileForm, setProfileForm] = useState({
        name: '', age: '', mobile: '', address: '', pregnancyType: '', relationship: '',
        photo: '', hospitalName: ''
    });

    // Connection System State
    const [doctorSearchQuery, setDoctorSearchQuery] = useState('');
    const [doctorSearchResults, setDoctorSearchResults] = useState([]);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [showRequestsDropdown, setShowRequestsDropdown] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');
    const [selectedViewDoctor, setSelectedViewDoctor] = useState(null);
    const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
    const [isPatientModalOpen, setIsPatientModalOpen] = useState(false);

    // Telemedicine State
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [activeChatPartner, setActiveChatPartner] = useState(null);
    const [chatMessages, setChatMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [chatSearchQuery, setChatSearchQuery] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const [mediaRecorder, setMediaRecorder] = useState(null);
    const [isCalling, setIsCalling] = useState(false);
    const [callType, setCallType] = useState(null); // 'audio' or 'video'
    const [callStatus, setCallStatus] = useState('idle'); // 'idle', 'ringing', 'connected'
    const [incomingCall, setIncomingCall] = useState(null);
    const [connectedPartners, setConnectedPartners] = useState([]);
    const [patientHealthData, setPatientHealthData] = useState({}); // { email: { latestLog, risk } }
    const [searchStatuses, setSearchStatuses] = useState({}); // { email: status }
    const [clinicalNotifications, setClinicalNotifications] = useState([]);
    const [isSOSTriggered, setIsSOSTriggered] = useState(false);

    // AI Assistant State
    const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
    const [aiChatHistory, setAiChatHistory] = useState([]);
    const [aiNewMessage, setAiNewMessage] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [patientFilter, setPatientFilter] = useState('all'); // 'all', 'urgent', 'help', 'normal'
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    const [reportContent, setReportContent] = useState('');
    const [isGeneratingReport, setIsGeneratingReport] = useState(false);
    const [patientReports, setPatientReports] = useState([]);
    const [selectedReportTimestamp, setSelectedReportTimestamp] = useState(null);
    const [isDemoMode, setIsDemoMode] = useState(false);
    const [demoDataPoints, setDemoDataPoints] = useState([]);
    const [isSosPulsing, setIsSosPulsing] = useState(false);
    const [demoRiskPercent, setDemoRiskPercent] = useState(0);
    const [simMessages, setSimMessages] = useState([]);
    const [showSimLogs, setShowSimLogs] = useState(true);

    // Demo Mode Animation Logic
    useEffect(() => {
        if (isDemoMode) {
            browserNotifications.requestPermission();
        }

        const fullDemoData = [
            { day: 'Sun', hr: 72, sys: 110, dia: 70, g: 92, risk: 0.15 },
            { day: 'Mon', hr: 75, sys: 115, dia: 75, g: 95, risk: 0.2 },
            { day: 'Tue', hr: 78, sys: 122, dia: 80, g: 98, risk: 0.3 },
            { day: 'Wed', hr: 74, sys: 128, dia: 84, g: 94, risk: 0.45 },
            { day: 'Thu', hr: 82, sys: 135, dia: 88, g: 105, risk: 0.6 },
            { day: 'Fri', hr: 85, sys: 142, dia: 92, g: 115, risk: 0.75 },
            { day: 'Sat', hr: 90, sys: 151, dia: 96, g: 120, risk: 1.0 }, // Pathological BP > 150/95
        ];

        let currentIndex = 0;
        // Initialize with undefined values so X-Axis renders fully, but lines draw progressively
        setDemoDataPoints(fullDemoData.map(d => ({ day: d.day })));
        setIsSosPulsing(false);
        setDemoRiskPercent(0.15); // Start Safe

        const totalDuration = 5000;
        const intervalTime = totalDuration / fullDemoData.length;

        const timer = setInterval(() => {
            if (currentIndex < fullDemoData.length) {
                const currentPoint = fullDemoData[currentIndex];
                setDemoDataPoints(prev => {
                    const next = [...prev];
                    next[currentIndex] = { ...currentPoint };
                    return next;
                });
                setDemoRiskPercent(currentPoint.risk);

                // Auto Trigger SOS if pathological BP detected
                if (currentPoint.sys > 150 || currentPoint.dia > 95) {
                    setIsSosPulsing(true);
                    handleAutoEmergencySOS(currentPoint);
                }

                if (currentIndex === fullDemoData.length - 1) {
                    if (navigator.vibrate) {
                        navigator.vibrate([200, 100, 200]);
                    }
                    clearInterval(timer);
                }
                currentIndex++;
            }
        }, intervalTime);

        return () => clearInterval(timer);
    }, [isDemoMode]);

    const handleAutoEmergencySOS = async (vitals) => {
        if (isSOSTriggered) return;
        setIsSOSTriggered(true);
        const msg = `🚨 EMERGENCY: PregRisk detected critical vitals (BP: ${vitals.sys}/${vitals.dia}). Location: ${currentUser?.address || 'Saved Home Address'}. Help is being dispatched.`;

        // Browser notification
        browserNotifications.send("CRITICAL EMERGENCY", msg);

        // Storage Notification
        await storage.addNotification(currentUser.email, 'SOS', msg);

        // Twilio SMS
        if (currentUser?.mobile) {
            twilioMock.sendSMS(currentUser.mobile, msg);
        }
        if (currentUser?.emergencyContact) {
            twilioMock.sendSMS(currentUser.emergencyContact, `🚨 EMERGENCY ALERT for ${currentUser.name}: Critical vitals detected. ${msg}`);
            twilioMock.sendWhatsApp(currentUser.emergencyContact, `🚨 EMERGENCY: ${currentUser.name} needs immediate help. Live Location: https://maps.google.com/?q=current+location. [ REPLY 'SAFE' TO CANCEL ]`);
        }

        const updated = await storage.getNotifications(currentUser.email);
        setClinicalNotifications(updated);
    };

    // Dynamic Data Processing for Trends
    const weeklyTrends = React.useMemo(() => {
        try {
            console.log("Calculating weeklyTrends. isDemoMode:", isDemoMode);
            if (isDemoMode) {
                return demoDataPoints;
            }
            const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            const now = new Date();
            const last7Days = [];

            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(now.getDate() - i);
                last7Days.push({
                    day: days[d.getDay()],
                    fullDate: d.toDateString(),
                    hr: 0, sys: 0, dia: 0, g: 0, count: 0
                });
            }

            logs.forEach(log => {
                const logDate = new Date(log.timestamp).toDateString();
                const dayObj = last7Days.find(d => d.fullDate === logDate);
                if (dayObj) {
                    dayObj.hr += parseInt(log.heartRate) || 0;
                    dayObj.sys += parseInt(log.systolic) || 0;
                    dayObj.dia += parseInt(log.diastolic) || 0;
                    dayObj.g += parseInt(log.glucose) || 0;
                    dayObj.count++;
                }
            });

            return last7Days.map(d => ({
                day: d.day,
                hr: d.count ? Math.round(d.hr / d.count) : null,
                sys: d.count ? Math.round(d.sys / d.count) : null,
                dia: d.count ? Math.round(d.dia / d.count) : null,
                g: d.count ? Math.round(d.g / d.count) : null,
            }));
        } catch (e) {
            console.error("CRITICAL ERROR IN WEEKLY TRENDS:", e);
            return [];
        }
    }, [logs, isDemoMode, demoDataPoints]);

    const riskStats = React.useMemo(() => {
        if (role !== 'doctor') return { high: 0, medium: 0, low: 0 };
        const counts = { high: 0, medium: 0, low: 0 };
        patients.forEach(p => {
            const risk = patientHealthData[p.email]?.risk?.level;
            if (risk === 'urgent') counts.high++;
            else if (risk === 'help') counts.medium++;
            else counts.low++;
        });
        return counts;
    }, [role, patients, patientHealthData]);

    const getRiskStatus = React.useCallback((log) => {
        if (!log) return { level: 'normal', label: 'Normal', color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-100' };

        const hr = parseInt(log.heartRate);
        const sys = parseInt(log.systolic);
        const dia = parseInt(log.diastolic);
        const glucose = parseInt(log.glucose);

        // Urgent conditions
        if (sys > 180 || dia > 120 || glucose > 250 || hr > 120 || hr < 40) {
            return { level: 'urgent', label: 'Urgent', color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-100' };
        }

        // Need Help conditions
        if (sys > 140 || dia > 90 || glucose > 140 || hr > 100) {
            return { level: 'help', label: 'Need Help', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-100' };
        }

        return { level: 'normal', label: 'Normal', color: 'text-green-500', bg: 'bg-green-50', border: 'border-green-100' };
    }, []);

    const updateDashboardData = React.useCallback(async (userRole, targetUser) => {
        const userLogs = await storage.getLogs(targetUser.email);
        setLogs(userLogs);

        const today = new Date().toDateString();
        const todayLogs = userLogs.filter(log => new Date(log.timestamp).toDateString() === today);
        const latestLog = todayLogs[0] || userLogs[0];
        const risk = getRiskStatus(latestLog);
        const isToday = todayLogs.length > 0 && latestLog === todayLogs[0];

        if (userRole === 'patient') {
            setStats([
                {
                    label: "Heart Rate",
                    value: latestLog ? `${latestLog.heartRate} bpm` : "-- bpm",
                    status: isToday ? "Today's Latest" : "Last Recorded",
                    color: isToday ? "text-teal-600" : "text-slate-400"
                },
                {
                    label: "Blood Pressure",
                    value: latestLog ? `${latestLog.systolic}/${latestLog.diastolic}` : "--/--",
                    status: isToday ? "Today's Latest" : "Last Recorded",
                    color: isToday ? "text-teal-600" : "text-slate-400"
                },
                {
                    label: "Glucose Level",
                    value: latestLog ? `${latestLog.glucose} mg/dL` : "-- mg/dL",
                    status: isToday ? "Today's Latest" : "Last Recorded",
                    color: isToday ? "text-teal-600" : "text-slate-400"
                },
            ]);
            setAlert(isToday ? "Monitoring active. Your vitals for today are synced." : (latestLog ? "No logs for today. Showing previous data." : "Welcome! Please enter your first health log to start monitoring."));
        } else if (userRole === 'doctor') {
            setStats([
                { label: "Patient Status", value: risk.label, status: isToday ? "Updated Today" : "Latest Assessment", color: risk.color },
                { label: "Recent Symptoms", value: latestLog?.symptoms ? "Reported" : "None", status: latestLog?.symptoms ? "Check history" : "All clear", color: latestLog?.symptoms ? "text-amber-500" : "text-slate-400" },
                { label: "Vitals Accuracy", value: "Verified", status: "Real-time sync", color: "text-blue-500" },
            ]);
            setAlert(latestLog ? `Reviewing data for ${targetUser.name}. ${isToday ? "Updated today." : "No logs today."}` : `No logs found for ${targetUser.name}`);
        } else if (userRole === 'guardian') {
            setStats([
                { label: "Last Sync", value: isToday ? "Today" : (latestLog ? new Date(latestLog.timestamp).toLocaleDateString() : "Never"), status: isToday ? "Active" : "Stable", color: isToday ? "text-teal-500" : "text-slate-400" },
                { label: "Risk Level", value: risk.label, status: isToday ? "Live Check" : "Final State", color: risk.color },
                { label: "Patient", value: targetUser.name || "Linked", status: "Verified", color: "text-blue-500" },
            ]);
            setAlert(isToday ? `Monitoring ${targetUser.name}'s vitals today.` : (latestLog ? `No new logs today from ${targetUser.name}.` : `Waiting for ${targetUser.name} to log data.`));
        }
    }, [getRiskStatus]);

    useEffect(() => {
        const fetchInitialData = async () => {
            const userStr = localStorage.getItem('currentUser');
            if (!userStr) {
                navigate('/');
                return;
            }
            const user = JSON.parse(userStr);
            setCurrentUser(user);

            // Initial Data Fetching
            if (role === 'doctor') {
                const authorizedPatients = await storage.getAuthorizedPatients(user.email);
                setPatients(authorizedPatients);

                // Fetch health data for each patient
                const healthInfo = {};
                for (const p of authorizedPatients) {
                    const pLogs = await storage.getLogs(p.email);
                    healthInfo[p.email] = {
                        latestLog: pLogs[0] || null,
                        risk: getRiskStatus(pLogs[0])
                    };
                }
                setPatientHealthData(healthInfo);

                if (authorizedPatients.length > 0) {
                    // Do not auto-select patient for doctors to keep analytics clean
                    setAlert("Select a patient from the directory or reports to view their clinical data.");
                } else {
                    setStats([
                        { label: "Connected Patients", value: "0", status: "Await follow", color: "text-slate-400" },
                        { label: "Critical Alerts", value: "0", status: "All clear", color: "text-green-500" },
                        { label: "Pending Requests", value: "0", status: "Incoming", color: "text-slate-400" },
                    ]);
                    setAlert("Access restricted. Patients must accept your follow request before you can view their data.");
                }
                // Fetch pending requests for doctor
                console.log('[Dashboard] Fetching initial pending requests for doctor');
                const requests = await storage.getPendingRequests(user.email);
                // Pre-resolve sender names for pending requests
                const requestsWithNames = await Promise.all(requests.map(async r => {
                    const sender = await storage.getPatientByEmail(r.from_email);
                    return { ...r, senderName: sender?.name || r.from_email.split('@')[0] };
                }));
                console.log(`[Dashboard] Fetched ${requestsWithNames.length} requests with names`);
                setPendingRequests(requestsWithNames);
            } else if (role === 'guardian') {
                if (user.linkedPatientEmail) {
                    const patient = await storage.getPatientByEmail(user.linkedPatientEmail);
                    if (patient) {
                        setSelectedPatient(patient);
                        await updateDashboardData('guardian', patient);
                        // Fetch reports for guardian's patient
                        const reports = await storage.getClinicalReports(user.linkedPatientEmail);
                        setPatientReports(reports);
                    }
                } else {
                    setStats([
                        { label: "Last Sync", value: "Never", status: "Inactive", color: "text-slate-400" },
                        { label: "Risk Level", value: "--", status: "No data", color: "text-slate-400" },
                        { label: "Connection", value: "Pending", status: "No patient", color: "text-slate-400" },
                    ]);
                    setAlert("Please link a patient account to start monitoring.");
                }
            } else if (role === 'patient') {
                await updateDashboardData('patient', user);
                // Fetch reports for patient
                const reports = await storage.getClinicalReports(user.email);
                setPatientReports(reports);

                // Fetch connected partners (doctors) for chat
                const allUsers = await storage.getUsers();
                const partners = [];
                for (const u of allUsers) {
                    if (u.role === 'doctor') {
                        const status = await storage.getConnectionStatus(user.email, u.email);
                        if (status === 'accepted') partners.push(u);
                    }
                }
                setConnectedPartners(partners);
            }

            // Load AI Chat History
            const storedAiHistory = await storage.getAiHistory(user.email);
            setAiChatHistory(storedAiHistory);

            // Sync any offline data on fresh load
            if (navigator.onLine) {
                storage.syncOfflineData();
            }
        };

        fetchInitialData();

        // Periodic check for requests and messages
        const dataInterval = setInterval(async () => {
            const userStr = localStorage.getItem('currentUser');
            if (!userStr) return;
            const user = JSON.parse(userStr);

            if (user) {
                const pending = await storage.getPendingRequests(user.email);
                if (pending.length > 0) console.log(`[Dashboard] Periodic check found ${pending.length} pending requests`);
                const requestsWithNames = await Promise.all(pending.map(async r => {
                    const sender = await storage.getPatientByEmail(r.from_email);
                    return { ...r, senderName: sender?.name || r.from_email.split('@')[0] };
                }));
                setPendingRequests(requestsWithNames);

                // Update connected partners for chat tab
                if (user.role === 'patient') {
                    const allUsers = await storage.getUsers();
                    const partners = [];
                    for (const u of allUsers) {
                        if (u.role === 'doctor') {
                            const status = await storage.getConnectionStatus(user.email, u.email);
                            if (status === 'accepted') partners.push(u);
                        }
                    }
                    setConnectedPartners(partners);
                }

                // Real-time message/call polling
                if (activeChatPartner) {
                    const msgs = await storage.getMessages(user.email, activeChatPartner.email);
                    setChatMessages(msgs);

                    // Check for incoming calls in messages
                    const latestMsg = msgs[msgs.length - 1];
                    if (latestMsg && latestMsg.type === 'call_request' && latestMsg.to === user.email && latestMsg.status === 'pending') {
                        setIncomingCall(latestMsg);
                    }
                }
            }
        }, 5000);
        return () => clearInterval(dataInterval);
    }, [role, navigate, activeChatPartner, updateDashboardData]);

    // Simulation Logs Listener
    useEffect(() => {
        const unsubscribe = twilioMock.onMessage((newMsg) => {
            setSimMessages(prev => [newMsg, ...prev].slice(0, 10));
        });
        return unsubscribe;
    }, []);

    // Clinical Reminders & Notification Fetching
    useEffect(() => {
        if (!currentUser) return;

        const syncNotifications = async () => {
            const notes = await storage.getNotifications(currentUser.email);
            setClinicalNotifications(notes);
        };

        syncNotifications();
        const notificationInterval = setInterval(syncNotifications, 10000); // Polling every 10s for real-time SOS/reminders

        let reminderTimer;
        if (role !== 'doctor') {
            const checkReminders = async () => {
                const now = new Date();
                const lastWater = await storage.getLastWaterReminder(currentUser.email);

                // 2 Hour Water Reminder (7200000 ms)
                if (!lastWater || (now - new Date(lastWater.timestamp)) > 7200000) {
                    const message = "🌸 Time for your hydration! Staying consistent helps keep your PregRisk score in the green.";
                    await storage.addNotification(currentUser.email, 'water', message);
                    browserNotifications.send("Hydration Alert", message);
                    if (currentUser?.mobile) {
                        twilioMock.sendWhatsApp(currentUser.mobile, message);
                    }
                    syncNotifications();
                }

                // Medicine Reminder (User-set times)
                if (currentUser?.medicineTimes) {
                    const currentHourMin = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
                    const medTimes = currentUser.medicineTimes.split(',').map(t => t.trim());

                    if (medTimes.includes(currentHourMin)) {
                        const message = "🌸 Time for your medicine! Staying consistent helps keep your PregRisk score in the green.";
                        // Avoid duplicates if checked multiple times in the same minute
                        const recentNotes = await storage.getNotifications(currentUser.email);
                        const isAlreadyNotified = recentNotes.some(n => n.type === 'medicine' && (now - new Date(n.timestamp)) < 120000);

                        if (!isAlreadyNotified) {
                            await storage.addNotification(currentUser.email, 'medicine', message);
                            browserNotifications.send("Medicine Reminder", message);
                            if (currentUser?.mobile) {
                                twilioMock.sendWhatsApp(currentUser.mobile, message);
                            }
                            syncNotifications();
                        }
                    }
                }
            };

            checkReminders();
            reminderTimer = setInterval(checkReminders, 60000);
        }

        return () => {
            clearInterval(notificationInterval);
            if (reminderTimer) clearInterval(reminderTimer);
        };
    }, [currentUser, role]);

    useEffect(() => {
        if (activeTab === 'notifications' && currentUser) {
            const markAllRead = async () => {
                await storage.markNotificationsAsRead(currentUser.email);
                const updated = await storage.getNotifications(currentUser.email);
                setClinicalNotifications(updated);
            };
            markAllRead();
        }
    }, [activeTab, currentUser]);

    useEffect(() => {
        const fetchReports = async () => {
            if (role === 'doctor' && activeTab === 'reports' && selectedPatient) {
                const reports = await storage.getClinicalReports(selectedPatient.email);
                setPatientReports(reports);
            }
        };
        fetchReports();
    }, [role, activeTab, selectedPatient]);

    const handleDoctorSearch = async (query) => {
        setDoctorSearchQuery(query);
        const results = await storage.searchDoctors(query);
        setDoctorSearchResults(results);

        // Fetch connection statuses for search results
        const statuses = {};
        for (const doc of results) {
            statuses[doc.email] = await storage.getConnectionStatus(currentUser.email, doc.email);
        }
        setSearchStatuses(statuses);
    };

    const handleSendFollowRequest = async (toEmail) => {
        console.log(`[Dashboard] Sending follow request to ${toEmail}`);
        const success = await storage.sendConnectionRequest(currentUser.email, toEmail);
        if (success) {
            alert("Follow request sent! Access will be granted once they accept.");
        } else {
            alert("Failed to send request. Check console for details.");
        }
    };

    const handleRequestAction = async (requestId, status) => {
        await storage.handleConnectionRequest(requestId, status);
        const pending = await storage.getPendingRequests(currentUser.email);
        // Pre-resolve sender names for pending requests
        const requestsWithNames = await Promise.all(pending.map(async r => {
            const sender = await storage.getPatientByEmail(r.from_email);
            return { ...r, senderName: sender?.name || r.from_email.split('@')[0] };
        }));
        setPendingRequests(requestsWithNames);

        if (role === 'doctor' && status === 'accepted') {
            const authorizedPatients = await storage.getAuthorizedPatients(currentUser.email);
            setPatients(authorizedPatients);

            // Refresh health data for each patient
            const healthInfo = {};
            for (const p of authorizedPatients) {
                const pLogs = await storage.getLogs(p.email);
                healthInfo[p.email] = {
                    latestLog: pLogs[0] || null,
                    risk: getRiskStatus(pLogs[0])
                };
            }
            setPatientHealthData(healthInfo);

            if (authorizedPatients.length > 0 && !selectedPatient) {
                // Do not auto-select patient for doctors
                setAlert(`Patient ${authorizedPatients[authorizedPatients.length - 1].name} added. Select them to view data.`);
            }
        }
    };


    const handleLogout = () => {
        storage.logout();
        navigate(`/login/${role || 'patient'}`);
    };

    const handleSOS = async () => {
        if (!window.confirm("TRIGGER EMERGENCY SOS? This will alert all your connected doctors and guardians immediately.")) return;

        setIsSOSTriggered(true);
        try {
            const msg = `🚨 EMERGENCY: ${currentUser.name} is requesting immediate help via SOS Trigger.`;
            await storage.addSOS(currentUser.email, currentUser.name);

            // Twilio Alerts
            if (currentUser?.emergencyContact) {
                twilioMock.sendSMS(currentUser.emergencyContact, msg);
                twilioMock.sendWhatsApp(currentUser.emergencyContact, `${msg} Live Location: https://maps.google.com/?q=current+location. [ REPLY 'SAFE' TO CANCEL ]`);
            }

            const updated = await storage.getNotifications(currentUser.email);
            setClinicalNotifications(updated);
            alert("EMERGENCY SOS SENT! Your clinical team and emergency contact have been notified.");
        } catch (error) {
            console.error("SOS Error:", error);
            alert("Failed to send SOS. Please call emergency services immediately.");
        }
        setTimeout(() => setIsSOSTriggered(false), 5000);
    };

    const handleResetDemo = async () => {
        setIsDemoMode(false);
        setDemoDataPoints([]);
        setIsSosPulsing(false);
        setDemoRiskPercent(0);
        setIsSOSTriggered(false);
        await storage.clearAllNotifications(currentUser.email);
        const updated = await storage.getNotifications(currentUser.email);
        setClinicalNotifications(updated);
        console.log("[Dashboard] Demo and Notifications Reset");
    };

    const handleProfileEdit = () => {
        setProfileForm({
            name: currentUser.name || '',
            age: currentUser.age || '',
            mobile: currentUser.mobile || '',
            emergencyContact: currentUser.emergencyContact || '',
            medicineTimes: currentUser.medicineTimes || '',
            address: currentUser.address || '',
            pregnancyType: currentUser.pregnancyType || '',
            relationship: currentUser.relationship || '',
            photo: currentUser.photo || '',
            hospitalName: currentUser.hospitalName || ''
        });
        setIsProfileModalOpen(true);
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || !activeChatPartner) return;

        await storage.saveMessage({
            from: currentUser.email,
            to: activeChatPartner.email,
            text: newMessage,
            type: 'text'
        });
        setNewMessage('');
        const msgs = await storage.getMessages(currentUser.email, activeChatPartner.email);
        setChatMessages(msgs);
    };

    const handleChatImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file || !activeChatPartner) return;

        const reader = new FileReader();
        reader.onloadend = async () => {
            await storage.saveMessage({
                from: currentUser.email,
                to: activeChatPartner.email,
                text: reader.result,
                type: 'image'
            });
            const msgs = await storage.getMessages(currentUser.email, activeChatPartner.email);
            setChatMessages(msgs);
        };
        reader.readAsDataURL(file);
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            const chunks = [];

            recorder.ondataavailable = (e) => chunks.push(e.data);
            recorder.onstop = async () => {
                const blob = new Blob(chunks, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.onloadend = async () => {
                    await storage.saveMessage({
                        from: currentUser.email,
                        to: activeChatPartner.email,
                        text: reader.result,
                        type: 'voice'
                    });
                    const msgs = await storage.getMessages(currentUser.email, activeChatPartner.email);
                    setChatMessages(msgs);
                };
                reader.readAsDataURL(blob);
            };

            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            alert("Microphone access denied or not available.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorder) {
            mediaRecorder.stop();
            setIsRecording(false);
            mediaRecorder.stream.getTracks().forEach(track => track.stop());
        }
    };

    const handleCallAction = async (type) => {
        if (!activeChatPartner) return;

        if (role === 'doctor') {
            // Doctors initiate actual call UI
            setIsCalling(true);
            setCallType(type);
            setCallStatus('ringing');

            // Log call in chat
            await storage.saveMessage({
                from: currentUser.email,
                to: activeChatPartner.email,
                text: `📞 Started a ${type} call`,
                type: 'call_log',
                callType: type
            });
        } else {
            // Patients/Guardians send a request
            await storage.sendCallRequest(currentUser.email, activeChatPartner.email, type);
            alert(`${type.charAt(0).toUpperCase() + type.slice(1)} call request sent to doctor.`);
        }
    };

    const acceptCall = async () => {
        if (incomingCall) {
            await storage.updateMessageStatus(incomingCall.id, 'accepted');
        }
        setIsCalling(true);
        setCallType(incomingCall.callType);
        setCallStatus('connected');
        setIncomingCall(null);
    };

    const endCall = () => {
        setIsCalling(false);
        setCallStatus('idle');
        setIncomingCall(null);
    };

    const openChat = async (partner) => {
        // Privacy Check: Only allowed if connection is accepted
        const status = await storage.getConnectionStatus(currentUser.email, partner.email);
        if (status !== 'accepted') {
            alert("You can only chat once the connection request is approved.");
            return;
        }

        setActiveChatPartner(partner);
        const msgs = await storage.getMessages(currentUser.email, partner.email);
        setChatMessages(msgs);
        setIsChatOpen(true);
    };

    const handlePhotoUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfileForm({ ...profileForm, photo: reader.result });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleUpdateProfile = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        console.log('[Profile Save] Starting profile update...');
        console.log('[Profile Save] Current User Email:', currentUser?.email);

        // Auto-fix phone numbers: prepend '+' if missing (don't block save)
        const fixedForm = { ...profileForm };
        if (fixedForm.mobile && !fixedForm.mobile.startsWith('+')) {
            fixedForm.mobile = '+' + fixedForm.mobile.replace(/^\+*/, '');
        }
        if (fixedForm.emergencyContact && !fixedForm.emergencyContact.startsWith('+')) {
            fixedForm.emergencyContact = '+' + fixedForm.emergencyContact.replace(/^\+*/, '');
        }

        try {
            console.log('[Profile Save] Calling storage.updateProfile with:', fixedForm);
            const updatedUser = await storage.updateProfile(currentUser.email, fixedForm);
            console.log('[Profile Save] Update result:', updatedUser);
            if (updatedUser) {
                setCurrentUser(updatedUser);
                localStorage.setItem('currentUser', JSON.stringify(updatedUser));
                setIsProfileModalOpen(false);

                // Send confirmation notifications via Twilio Mock
                if (fixedForm.mobile) {
                    const msg = `✅ Hello ${fixedForm.name || 'User'}, your PregRisk profile has been updated successfully. Your mobile notifications are now active.`;
                    twilioMock.sendSMS(fixedForm.mobile, msg);
                    twilioMock.sendWhatsApp(fixedForm.mobile, msg);
                }
                if (fixedForm.emergencyContact) {
                    const msg = `🔔 Alert: You have been set as the Emergency Contact for ${fixedForm.name || 'a PregRisk user'}. You will receive alerts in case of clinical emergencies.`;
                    twilioMock.sendSMS(fixedForm.emergencyContact, msg);
                    twilioMock.sendWhatsApp(fixedForm.emergencyContact, msg);
                }

                alert('Profile updated successfully!');
            } else {
                throw new Error('Update returned no data. Please check your connection.');
            }
        } catch (err) {
            console.error('[Dashboard] Profile Update Error:', err);
            alert(`Failed to update profile: ${err.message}`);
        }
    };

    // AI Assistant Handlers
    const handleSendAiQuestion = async (e) => {
        e.preventDefault();
        if (!aiNewMessage.trim()) return;

        const originalMessage = aiNewMessage;
        const userMsg = { role: 'user', parts: [{ text: originalMessage }] };
        const updatedHistory = [...aiChatHistory, userMsg];

        setAiChatHistory(updatedHistory);
        setAiNewMessage('');
        setIsAiLoading(true);

        // Fetch Latest Vitals from storage
        const latestLog = role === 'doctor' && selectedPatient
            ? await storage.getLatestVitals(selectedPatient.email)
            : await storage.getLatestVitals(currentUser.email);

        const gestationalWeek = currentUser?.pregnancyType === '1st' ? '12-24' : '25-40';

        try {
            const aiResponseText = await getAiCareAdvice(
                latestLog,
                gestationalWeek,
                aiChatHistory, // Send existing history excluding the new message (context injection handles the current one)
                originalMessage
            );

            const botMsg = { role: 'model', parts: [{ text: aiResponseText }] };
            const finalHistory = [...updatedHistory, botMsg];
            setAiChatHistory(finalHistory);
            await storage.saveAiHistory(currentUser.email, finalHistory);
        } catch (error) {
            console.error("Dashboard AI Error:", error);
            const errorMsg = { role: 'model', parts: [{ text: "⚠️ **System Error**: Something went wrong while processing your request. Please try again or refresh the page." }] };
            setAiChatHistory([...updatedHistory, errorMsg]);
        } finally {
            setIsAiLoading(false);
        }
    };

    const handleClearAiChat = async () => {
        if (window.confirm("Are you sure you want to clear your conversation with the Care Assistant?")) {
            setAiChatHistory([]);
            await storage.saveAiHistory(currentUser.email, []);
            alert("Conversation history cleared.");
        }
    };

    const handleDeleteClinicalChat = async () => {
        if (window.confirm(`Delete all messages with ${activeChatPartner.name}? This cannot be undone.`)) {
            await storage.clearMessages(currentUser.email, activeChatPartner.email);
            setChatMessages([]);
            alert("Chat history deleted.");
        }
    };

    const handleSelectPatient = async (patient) => {
        console.log("Patient Selected:", patient.email);
        setSelectedPatient(patient);
        updateDashboardData(role, patient);

        // Fetch reports if on reports tab
        if (role === 'doctor' && activeTab === 'reports') {
            const reports = await storage.getClinicalReports(patient.email);
            setPatientReports(reports);
        }

        if (role === 'doctor' && activeTab !== 'reports') {
            setIsPatientModalOpen(true);
        }
    };

    const handleLinkPatient = async (e) => {
        e.preventDefault();
        const emailInput = e.target.email.value;
        const patient = await storage.getPatientByEmail(emailInput);
        if (patient) {
            const updatedUser = await storage.updateProfile(currentUser.email, { linkedPatientEmail: emailInput });
            setCurrentUser(updatedUser);
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));
            setSelectedPatient(patient);
            await updateDashboardData('guardian', patient);
            const reports = await storage.getClinicalReports(emailInput);
            setPatientReports(reports);
            e.target.reset();
        } else {
            alert("Patient not found. Ensure the email is correct and registered as a Patient.");
        }
    };

    const handleSaveLog = async (e) => {
        e.preventDefault();
        console.log('[Dashboard] Attempting to save log:', logForm);
        try {
            await storage.saveLog(currentUser.email, logForm);
            console.log('[Dashboard] Log saved successfully, updating UI...');
            await updateDashboardData('patient', currentUser);
            setIsLogModalOpen(false);
            setLogForm({ heartRate: '', systolic: '', diastolic: '', glucose: '', symptoms: '' });
            alert("Health log saved and synced successfully!");
        } catch (err) {
            console.error('[Dashboard] Error in handleSaveLog:', err);
            alert(`Failed to save log: ${err.message || 'Unknown error'}`);
        }
    };

    const handleViewDoctorDetails = (doctor) => {
        setSelectedViewDoctor(doctor);
        setIsDoctorModalOpen(true);
    };

    const handleRemovePatient = async (patientEmail) => {
        if (window.confirm("Are you sure you want to remove this patient? They will no longer be able to share data with you.")) {
            await storage.removeConnection(currentUser.email, patientEmail);
            // Refresh patient list
            const authorizedPatients = await storage.getAuthorizedPatients(currentUser.email);
            setPatients(authorizedPatients);

            // Handle selection clearing if the active patient was removed
            if (selectedPatient && selectedPatient.email === patientEmail) {
                if (authorizedPatients.length > 0) {
                    setSelectedPatient(authorizedPatients[0]);
                    await updateDashboardData('doctor', authorizedPatients[0]);
                } else {
                    setSelectedPatient(null);
                    setStats([
                        { label: "Connected Patients", value: "0", status: "Await follow", color: "text-slate-400" },
                        { label: "Critical Alerts", value: "0", status: "All clear", color: "text-green-500" },
                        { label: "Pending Requests", value: "0", status: "Incoming", color: "text-slate-400" },
                    ]);
                    setAlert("Access restricted. Patients must accept your follow request before you can view their data.");
                }
            }
        }
    };

    const handleGenerateReport = async () => {
        const targetUser = role === 'doctor' ? selectedPatient : currentUser;

        if (!targetUser) {
            alert(role === 'doctor' ? "Digital Scribe: Please select a patient in the list first." : "Digital Scribe: Profile error.");
            return;
        }

        console.log("Generating report for:", targetUser.email);
        setIsGeneratingReport(true);
        try {
            console.log("Clinical Scribe: Fetching logs...");
            const allLogs = await storage.getLogs(targetUser.email);

            // Filter only last 7 days for "Weekly" report
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            const weeklyLogs = allLogs.filter(log => new Date(log.timestamp) > weekAgo);

            console.log(`Clinical Scribe: Found ${weeklyLogs.length} logs from the last 7 days.`);

            console.log("Clinical Scribe: Fetching chat history...");
            // For doctor: chat between doctor and patient
            // For patient: chat with all doctors
            let doctorChat = [];
            if (role === 'doctor') {
                doctorChat = await storage.getMessages(currentUser.email, targetUser.email);
            } else {
                // If patient is generating, get chats with all connected doctors for full context
                const partners = await storage.getConnectedDoctors(targetUser.email);
                for (const partner of partners) {
                    const msgs = await storage.getMessages(targetUser.email, partner.email);
                    doctorChat = [...doctorChat, ...msgs];
                }
            }
            console.log(`Clinical Scribe: Found ${doctorChat.length} clinical messages.`);

            console.log("Clinical Scribe: Fetching patient AI history...");
            const patientAiHistory = await storage.getAiHistory(targetUser.email);
            console.log(`Clinical Scribe: Found ${patientAiHistory.length} AI interaction logs.`);

            if (weeklyLogs.length === 0 && doctorChat.length === 0 && patientAiHistory.length === 0) {
                console.warn("Clinical Scribe: No data found for the last 7 days.");
                alert("The AI service needs at least some clinical data (vitals, chat, or AI history) to generate a report. Please ensure there are logs or messages from the last week.");
                return;
            }

            console.log(`Clinical Scribe: Requesting AI report (S.O.A.P Analysis)...`);
            const report = await generateWeeklyClinicalReport(weeklyLogs, doctorChat, patientAiHistory, (role === 'doctor' ? currentUser.email : 'ANY'));

            if (report && report.length > 10) {
                console.log("Clinical Scribe: Report generated successfully.");
                setReportContent(report);
                setSelectedReportTimestamp(new Date().toISOString());

                // Save report to history
                await storage.saveClinicalReport(targetUser.email, report);

                // Refresh reports list if current target
                if (role === 'patient' || (selectedPatient && selectedPatient.email === targetUser.email)) {
                    const reports = await storage.getClinicalReports(targetUser.email);
                    setPatientReports(reports);
                }

                setIsReportModalOpen(true);
            } else {
                console.error("Clinical Scribe: AI returned empty or too short report.", report);
                alert("The AI service returned an incomplete report. This can happen if the clinical context is too sparse. Try adding more detail to the patient logs.");
            }
        } catch (error) {
            console.error("Dashboard Trigger Error:", error);
            alert("Digital Scribe Error: " + (error.message || "Unknown error"));
        } finally {
            setIsGeneratingReport(false);
        }
    };

    const handleDownloadReport = () => {
        if (!reportContent) return;
        const element = document.createElement("a");
        const file = new Blob([reportContent], { type: 'text/plain' });
        element.href = URL.createObjectURL(file);
        const targetName = role === 'doctor' ? selectedPatient?.name : currentUser?.name;
        element.download = `Clinical_Report_${targetName?.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    if (!currentUser) return <div className="min-h-screen bg-slate-50 flex items-center justify-center font-bold text-slate-300">Loading Clinical Interface...</div>;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50 to-slate-200 flex font-sans">
            {/* Sidebar */}
            <aside className="w-20 md:w-64 bg-[#0F172A] h-screen flex flex-col p-4 fixed left-0 top-0 z-30 shadow-2xl">
                <div className="p-4 flex items-center gap-3 mb-10">
                    <div className="bg-teal-500 p-2 rounded-xl text-white shadow-lg shadow-teal-500/20">
                        <LayoutDashboard size={24} />
                    </div>
                    <span className="hidden md:block font-extrabold text-xl tracking-tight text-white">PregRisk</span>
                </div>

                {/* Emergency SOS Button */}
                {(role === 'patient' || role === 'guardian') && (
                    <div className="px-4 mb-8">
                        <button
                            onClick={handleSOS}
                            className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-black uppercase tracking-widest text-xs transition-all shadow-2xl ${isSOSTriggered
                                ? 'bg-red-600 text-white animate-pulse'
                                : 'bg-red-500/10 text-red-500 border-2 border-red-500/20 hover:bg-red-600 hover:border-red-600 hover:text-white'}`}
                        >
                            <AlertTriangle size={18} className={isSOSTriggered ? 'animate-bounce' : ''} />
                            <span className="hidden md:block">Emergency SOS</span>
                        </button>
                    </div>
                )}

                <nav className="flex-1 space-y-2">
                    {[
                        { id: 'overview', icon: Activity, label: "Overview" },
                        ...(role === 'doctor' ? [
                            { id: 'patients-list', icon: UsersIcon, label: "Patients List" },
                            { id: 'reports', icon: Download, label: "Reports" }
                        ] : []),
                        ...(role === 'patient' || role === 'guardian' ? [
                            { id: 'reports', icon: Download, label: "My Reports" }
                        ] : []),
                        { id: 'analytics', icon: TrendingUp, label: "Analytics" },
                        { id: 'chat', icon: MessageSquare, label: "Chat" },
                        ...(role === 'patient' || role === 'guardian' ? [{ id: 'find-doctors', icon: UsersIcon, label: "Find Doctors" }] : []),
                        { id: 'notifications', icon: Bell, label: "Notifications" },
                        { id: 'settings', icon: Settings, label: "Settings" },
                    ].map((item) => (
                        <button
                            key={item.id}
                            onClick={() => {
                                if (item.id === 'settings') handleProfileEdit();
                                else {
                                    setActiveTab(item.id);
                                    if (item.id === 'patients-list') setPatientFilter('all');
                                    // Clear selected patient when switching to reports or find-doctors to ensure fresh start
                                    if (['reports', 'find-doctors'].includes(item.id) && role === 'doctor') {
                                        setSelectedPatient(null);
                                    }
                                }
                            }}
                            className={`flex items-center gap-4 w-full p-3 rounded-xl transition-all font-medium ${activeTab === item.id
                                ? 'bg-teal-500/20 text-teal-400 border-l-4 border-teal-400'
                                : 'text-slate-400 hover:text-white hover:bg-slate-800 border-l-4 border-transparent'
                                }`}
                        >
                            <item.icon size={20} />
                            <span className="hidden md:block">{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="mt-auto pt-10 px-4 mb-6">
                    <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-3">Clinical System</p>
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-teal-500/20 flex items-center justify-center text-teal-500">
                                <Zap size={16} />
                            </div>
                            <span className="text-xs font-bold text-slate-300">V2.4 Active</span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className={`flex-1 ml-20 md:ml-64 p-8 transition-colors duration-500 ${activeTab === 'analytics' ? 'bg-slate-50' : ''}`}>
                <header className="flex justify-between items-center mb-12">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 capitalize">{role} Dashboard</h1>
                        <p className="text-slate-500 mt-1">
                            {role === 'doctor' ? `Overseeing ${patients.length} patients` :
                                role === 'guardian' ? (selectedPatient ? `Monitoring ${selectedPatient.name}` : "Connect to a patient") :
                                    "Your daily health overview"}
                        </p>
                    </div>
                    <div className="flex items-center gap-4 relative">
                        <CloudStatus />
                        {role === 'patient' && (
                            <button onClick={() => setIsLogModalOpen(true)} className="btn-primary flex items-center gap-2 py-2 px-4 shadow-brand-100">
                                <Plus size={20} /> <span>Add Log</span>
                            </button>
                        )}
                        {role === 'guardian' && !currentUser?.linkedPatientEmail && (
                            <form onSubmit={handleLinkPatient} className="flex gap-2">
                                <input type="email" name="email" placeholder="Patient's Email" className="input-field py-2 text-sm max-w-[200px]" required />
                                <button type="submit" className="btn-primary py-2 px-4 text-sm flex items-center gap-2">
                                    <Search size={16} /> Link
                                </button>
                            </form>
                        )}
                        <div className="hidden md:block text-right">
                            <p className="font-bold">{currentUser?.name || currentUser?.email?.split('@')[0] || 'User'}</p>
                            <p className="text-xs text-slate-400 capitalize">{role}</p>
                        </div>

                        <div className="flex items-center gap-6">
                            <div className="relative group">
                                <button
                                    onClick={() => {
                                        setActiveTab('notifications');
                                        setShowRequestsDropdown(false);
                                    }}
                                    className={`p-4 bg-white/50 backdrop-blur-xl rounded-2xl text-slate-400 hover:text-brand-600 hover:bg-white transition-all border border-slate-200 shadow-sm relative ${clinicalNotifications.some(n => !n.read) ? 'animate-pulse text-brand-500 border-brand-200' : ''}`}
                                >
                                    <Bell size={24} />
                                    {clinicalNotifications.filter(n => !n.read).length > 0 && (
                                        <span className="absolute -top-1 -right-1 w-6 h-6 bg-rose-500 text-white text-[10px] font-black rounded-lg flex items-center justify-center border-2 border-white shadow-lg animate-bounce">
                                            {clinicalNotifications.filter(n => !n.read).length}
                                        </span>
                                    )}
                                </button>
                            </div>
                            <AnimatePresence>
                                {showRequestsDropdown && (
                                    <>
                                        <div className="fixed inset-0 z-40" onClick={() => setShowRequestsDropdown(false)}></div>
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                            className="absolute right-0 top-12 w-80 glass p-4 rounded-3xl shadow-2xl z-50 border border-white/40 backdrop-blur-xl"
                                        >
                                            <h4 className="text-sm font-black text-slate-900 mb-4 px-2 flex justify-between items-center">
                                                Pending Requests
                                                <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-full">{pendingRequests.length}</span>
                                            </h4>

                                            <div className="space-y-2 max-h-[300px] overflow-y-auto">
                                                {pendingRequests.length > 0 && (
                                                    <div className="pb-2 border-b border-slate-100 mb-2">
                                                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 px-2">Clinical Requests</p>
                                                        {pendingRequests.map(req => {
                                                            const senderName = req.senderName || 'Loading...';
                                                            return (
                                                                <div key={req.id} className="bg-white/50 p-3 rounded-2xl border border-white/50 flex items-center gap-3 mb-2">
                                                                    <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center text-brand-600 font-bold">
                                                                        {senderName[0]?.toUpperCase()}
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-xs font-bold text-slate-800 truncate">{senderName}</p>
                                                                        <p className="text-[10px] text-slate-400 truncate">{req?.from_email}</p>
                                                                    </div>
                                                                    <div className="flex gap-1">
                                                                        <button onClick={() => handleRequestAction(req.id, 'accepted')} className="p-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"><Plus size={14} /></button>
                                                                        <button onClick={() => handleRequestAction(req.id, 'rejected')} className="p-1.5 bg-slate-200 text-slate-500 rounded-lg hover:bg-slate-300 transition-colors"><LogOut size={14} className="rotate-90" /></button>
                                                                    </div>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {clinicalNotifications.filter(n => !n.read).length > 0 && (
                                                    <div className="space-y-2">
                                                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 px-2">Health Reminders</p>
                                                        {clinicalNotifications.filter(n => !n.read).slice(0, 3).map(note => (
                                                            <div key={note.id} className="bg-brand-50/50 p-3 rounded-2xl border border-brand-100 flex items-center gap-3">
                                                                <div className="p-2 bg-brand-100 text-brand-600 rounded-xl">
                                                                    {note.type === 'water' ? <Droplets size={14} /> : <Activity size={14} />}
                                                                </div>
                                                                <p className="text-xs font-bold text-slate-700 leading-tight">{note.message}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {pendingRequests.length === 0 && clinicalNotifications.filter(n => !n.read).length === 0 && (
                                                    <div className="py-8 text-center text-slate-400">
                                                        <Activity className="mx-auto mb-2 opacity-10" size={32} />
                                                        <p className="text-xs font-bold uppercase tracking-widest text-slate-300">All caught up</p>
                                                    </div>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => { setShowRequestsDropdown(false); setActiveTab('notifications'); }}
                                                className="w-full mt-4 py-2 text-[10px] font-black uppercase tracking-widest text-brand-600 hover:text-brand-700 transition-colors"
                                            >
                                                View All Notifications
                                            </button>
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Interactive Avatar Button */}
                        <button
                            onClick={() => setShowQuickProfile(!showQuickProfile)}
                            className={`w-12 h-12 rounded-full border-2 border-white flex items-center justify-center font-bold text-white shadow-md transition-all hover:scale-110 active:scale-95 overflow-hidden ring-offset-2 hover:ring-2 ${role === 'doctor' ? 'bg-blue-600 ring-blue-100' :
                                role === 'guardian' ? 'bg-purple-600 ring-purple-100' :
                                    'bg-brand-600 ring-brand-100'
                                }`}
                        >
                            {currentUser?.photo ? (
                                <img src={currentUser.photo} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                currentUser?.name?.[0]?.toUpperCase() || currentUser?.email?.[0]?.toUpperCase() || 'U'
                            )}
                        </button>

                        {/* Quick Profile Dropdown */}
                        <AnimatePresence>
                            {showQuickProfile && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowQuickProfile(false)}></div>
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        className="absolute right-0 top-16 w-72 glass p-6 rounded-[2.5rem] shadow-2xl z-50 border border-white/40 backdrop-blur-xl"
                                    >
                                        <div className="flex flex-col items-center mb-6">
                                            <div className={`w-20 h-20 rounded-3xl mb-4 border-4 border-white shadow-lg flex items-center justify-center text-white text-3xl font-black overflow-hidden ${role === 'doctor' ? 'bg-blue-600' :
                                                role === 'guardian' ? 'bg-purple-600' :
                                                    'bg-brand-600'
                                                }`}>
                                                {currentUser?.photo ? (
                                                    <img src={currentUser.photo} alt="Profile" className="w-full h-full object-cover" />
                                                ) : (
                                                    currentUser?.name?.[0]?.toUpperCase() || currentUser?.email?.[0]?.toUpperCase() || 'U'
                                                )}
                                            </div>
                                            <h3 className="font-black text-xl text-slate-900 leading-tight">{currentUser?.name || 'User'}</h3>
                                            <p className="text-slate-400 text-[10px] uppercase font-bold tracking-[0.2em] mt-1">{role}</p>
                                        </div>

                                        <div className="space-y-3 mb-6">
                                            {role === 'doctor' && currentUser?.hospitalName && (
                                                <div className="bg-brand-50/50 p-3 rounded-2xl border border-brand-100">
                                                    <p className="text-[9px] text-brand-600 uppercase font-black mb-1">Clinic / Hospital</p>
                                                    <p className="text-sm font-black text-slate-800">{currentUser?.hospitalName || 'Clinical Facility'}</p>
                                                </div>
                                            )}
                                            <div className="bg-slate-50/50 p-3 rounded-2xl border border-white/50">
                                                <p className="text-[9px] text-slate-400 uppercase font-black mb-1">Email Identifier</p>
                                                <p className="text-xs font-bold text-slate-700 truncate">{currentUser?.email || '...'}</p>
                                            </div>
                                            <div className="bg-slate-50/50 p-3 rounded-2xl border border-white/50">
                                                <p className="text-[9px] text-slate-400 uppercase font-black mb-1">Contact Status</p>
                                                <p className="text-xs font-bold text-slate-700">{currentUser?.mobile || 'Not provided'}</p>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                handleProfileEdit();
                                                setShowQuickProfile(false);
                                            }}
                                            className="w-full py-3.5 bg-brand-600 rounded-2xl text-white font-bold hover:bg-brand-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-100"
                                        >
                                            <Edit size={16} /> Edit Settings
                                        </button>

                                    </motion.div>
                                </>
                            )}
                        </AnimatePresence>
                    </div>
                </header >

                {activeTab === 'find-doctors' && (
                    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                        <div>
                            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mb-2">Connect with Doctors</h2>
                            <p className="text-slate-500">Search by Name, Hospital, or Mobile Number to request data sharing.</p>
                        </div>

                        <div className="relative group max-w-2xl">
                            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-600 transition-colors" size={24} />
                            <input
                                type="text"
                                placeholder="Search e.g. 'City Life Hospital' or '9876543210'..."
                                className="w-full pl-16 pr-6 py-6 bg-white rounded-[2rem] border-2 border-slate-200 focus:border-brand-500 focus:ring-4 focus:ring-brand-50 shadow-sm transition-all text-lg font-medium"
                                value={doctorSearchQuery}
                                onChange={(e) => handleDoctorSearch(e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                            {doctorSearchResults.length > 0 ? (
                                doctorSearchResults.map(doc => {
                                    const status = searchStatuses[doc.email];
                                    return (
                                        <motion.div
                                            key={doc.email}
                                            layout
                                            initial={{ opacity: 0, scale: 0.95 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            className="glass p-4 rounded-[2rem] flex flex-col items-center text-center cursor-pointer hover:border-brand-300 transition-colors group"
                                            onClick={() => handleViewDoctorDetails(doc)}
                                        >
                                            <div className="w-20 h-20 rounded-2xl bg-blue-100 border-4 border-white shadow-md mb-3 flex items-center justify-center text-blue-600 text-2xl font-black overflow-hidden uppercase">
                                                {doc.photo ? <img src={doc.photo} alt={doc.name} className="w-full h-full object-cover" /> : (doc.name?.[0] || 'D')}
                                            </div>
                                            <h4 className="font-black text-base text-slate-900 leading-tight group-hover:text-brand-600 transition-colors">{doc.name}</h4>
                                            <p className="text-[9px] text-brand-600 font-bold uppercase tracking-widest mt-1 mb-2">{doc.hospitalName || 'Independent Practice'}</p>

                                            <div className="w-full space-y-2 mb-4 text-xs">
                                                <div className="flex justify-between px-1 text-slate-400 font-bold uppercase text-[8px]">
                                                    <span>View Profile</span>
                                                    <span className="text-brand-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">Details <ChevronRight size={8} /></span>
                                                </div>
                                            </div>

                                            {status === 'accepted' ? (
                                                <div className="w-full py-3 bg-green-50 text-green-600 rounded-2xl font-black text-sm uppercase flex items-center justify-center gap-2">
                                                    <Heart size={16} fill="currentColor" /> Medical Partner
                                                </div>
                                            ) : status === 'pending' ? (
                                                <div className="w-full py-3 bg-orange-50 text-orange-600 rounded-2xl font-black text-sm uppercase">
                                                    Request Pending
                                                </div>
                                            ) : (
                                                <div className="w-full py-3.5 bg-brand-600 text-white rounded-2xl font-bold hover:bg-brand-700 transition-all flex items-center justify-center gap-2">
                                                    <Activity size={16} /> Connect & Share
                                                </div>
                                            )}
                                        </motion.div>
                                    );
                                })
                            ) : doctorSearchQuery ? (
                                <div className="col-span-full py-20 text-center">
                                    <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                                        <Search size={40} />
                                    </div>
                                    <p className="text-slate-400 font-bold text-lg">No doctors found matching "{doctorSearchQuery}"</p>
                                    <p className="text-slate-300 text-sm">Try searching by mobile number or hospital name.</p>
                                </div>
                            ) : (
                                <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-200 rounded-[3rem]">
                                    <Activity className="mx-auto mb-4 text-slate-200" size={48} />
                                    <p className="text-slate-400 font-bold">Start typing to find medical professionals</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}

                {
                    activeTab === 'chat' && (
                        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="max-w-4xl mx-auto">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                                <div>
                                    <h2 className="text-4xl font-black tracking-tight text-slate-900 mb-2">Messages</h2>
                                    <p className="text-slate-500 font-medium">Connect with your clinical care team and patients.</p>
                                </div>
                                <div className="relative group w-full md:w-80">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-600 transition-colors" size={18} />
                                    <input
                                        type="text"
                                        placeholder="Search clinical DMs..."
                                        className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-brand-50 focus:border-brand-500 transition-all text-sm font-medium"
                                        value={chatSearchQuery}
                                        onChange={(e) => setChatSearchQuery(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.05)] overflow-hidden">
                                <div className="divide-y divide-slate-50">
                                    {(role === 'doctor' ? patients : connectedPartners)
                                        .filter(p => p.name.toLowerCase().includes(chatSearchQuery.toLowerCase()))
                                        .map(partner => (
                                            <motion.div
                                                key={partner.email}
                                                whileHover={{ bg: "rgba(248, 250, 252, 0.8)" }}
                                                className="p-6 flex items-center gap-5 cursor-pointer group transition-all"
                                                onClick={() => openChat(partner)}
                                            >
                                                <div className="relative shrink-0">
                                                    <div className="w-16 h-16 rounded-full p-[3px] bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 transition-transform group-hover:scale-105">
                                                        <div className="w-full h-full rounded-full bg-white p-[2.5px]">
                                                            <div className={`w-full h-full rounded-full flex items-center justify-center text-white text-xl font-black overflow-hidden uppercase ${partner.role === 'doctor' ? 'bg-blue-600' : 'bg-brand-600'}`}>
                                                                {partner.photo ? <img src={partner.photo} alt={partner.name} className="w-full h-full object-cover" /> : (partner.name?.[0] || 'P')}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 rounded-full border-4 border-white"></div>
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <h3 className="font-bold text-slate-900 group-hover:text-brand-600 transition-colors truncate">{partner.name}</h3>
                                                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active now</span>
                                                    </div>
                                                    <p className="text-slate-500 text-sm truncate pr-10">
                                                        {partner.role === 'doctor' ? partner.hospitalName || 'Clinical Specialist' : `${partner.pregnancyType} Stage • Age ${partner.age}`}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <div className="p-3 bg-slate-50 text-slate-400 rounded-2xl hover:text-brand-600 hover:bg-brand-50 transition-all">
                                                        <Camera size={20} />
                                                    </div>
                                                    <div className="p-3 bg-brand-600 text-white rounded-2xl shadow-lg shadow-brand-100 transform translate-x-4 group-hover:translate-x-0 transition-all duration-300">
                                                        <ChevronRight size={20} />
                                                    </div>
                                                </div>
                                            </motion.div>
                                        ))}
                                </div>

                                {(role === 'doctor' ? patients : connectedPartners).length === 0 && (
                                    <div className="py-24 text-center">
                                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-200">
                                            <MessageSquare size={40} />
                                        </div>
                                        <h4 className="text-lg font-bold text-slate-900 mb-1">No active conversations</h4>
                                        <p className="text-slate-500 text-sm max-w-sm mx-auto">
                                            {role === 'doctor' ? "Accept patient data sharing requests to start chatting." : "Find clinical specialists to start your care journey."}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )
                }

                {
                    activeTab === 'notifications' && (
                        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mb-2">Clinical Notifications</h2>
                                    <p className="text-slate-500 font-medium">Categorized health reminders and clinical alerts</p>
                                </div>
                                <button
                                    onClick={async () => {
                                        await storage.deleteReadNotifications(currentUser.email);
                                        const updated = await storage.getNotifications(currentUser.email);
                                        setClinicalNotifications(updated);
                                    }}
                                    className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                                >
                                    Clear all seen
                                </button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="space-y-4">
                                    {clinicalNotifications.length > 0 ? (
                                        clinicalNotifications.map((n) => (
                                            <motion.div
                                                key={n.id}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                className={`p-6 rounded-3xl border shadow-sm transition-all flex items-start gap-4 ${n.type === 'SOS'
                                                    ? 'bg-rose-50 border-rose-200'
                                                    : (n.type === 'water' || n.type === 'medicine')
                                                        ? 'bg-[#DBBCDF]/20 border-[#DBBCDF]/30'
                                                        : 'bg-white border-slate-100 hover:border-slate-300'
                                                    }`}
                                            >
                                                <div className={`p-3 rounded-2xl flex-shrink-0 ${n.type === 'SOS'
                                                    ? 'bg-rose-500 text-white shadow-lg shadow-rose-200'
                                                    : (n.type === 'water' || n.type === 'medicine')
                                                        ? 'bg-[#DBBCDF] text-white shadow-lg shadow-indigo-100'
                                                        : 'bg-slate-100 text-slate-400'
                                                    }`}>
                                                    {n.type === 'SOS' ? <AlertTriangle size={20} className="animate-pulse" /> :
                                                        n.type === 'water' ? <Droplets size={20} /> :
                                                            n.type === 'medicine' ? <Activity size={20} /> :
                                                                <Bell size={20} />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <p className={`text-xs font-black uppercase tracking-widest ${n.type === 'SOS' ? 'text-rose-600' : 'text-slate-400'}`}>
                                                            {n.type} Alert
                                                        </p>
                                                        <span className="text-[10px] font-bold text-slate-300">
                                                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                    <p className={`text-sm font-bold leading-relaxed ${n.type === 'SOS' ? 'text-rose-900' : 'text-slate-800'}`}>
                                                        {n.message}
                                                    </p>
                                                </div>
                                            </motion.div>
                                        ))
                                    ) : (
                                        <div className="py-20 text-center bg-white/50 rounded-[3rem] border-2 border-dashed border-slate-100">
                                            <Bell size={48} className="mx-auto mb-4 text-slate-100" />
                                            <p className="text-slate-400 font-bold">No clinical notifications found.</p>
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-6">
                                    <div className="glass p-8 rounded-[2.5rem] bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-2xl shadow-brand-200">
                                        <h3 className="text-xl font-black mb-4">Care Instructions</h3>
                                        <div className="space-y-4 text-sm font-medium text-brand-50 opacity-90">
                                            <div className="flex gap-3">
                                                <div className="w-2 h-2 rounded-full bg-white mt-1.5 shrink-0"></div>
                                                <p>Maintain your 2-hourly water intake for optimal hydration.</p>
                                            </div>
                                            <div className="flex gap-3">
                                                <div className="w-2 h-2 rounded-full bg-white mt-1.5 shrink-0"></div>
                                                <p>Notifications will appear here when your doctor sets a medicine schedule.</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )
                }

                {
                    activeTab === 'overview' && (
                        <>
                            {role === 'doctor' && (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div
                                            onClick={() => { setPatientFilter('urgent'); setActiveTab('patients-list'); }}
                                            className="glass p-8 rounded-[2.5rem] border-l-8 border-rose-500 shadow-xl shadow-rose-100/20 cursor-pointer hover:scale-105 transition-all"
                                        >
                                            <p className="text-[10px] text-rose-500 font-black uppercase tracking-[0.2em] mb-2">Critical Attention</p>
                                            <h4 className="text-4xl font-black text-slate-800 mb-1">{riskStats.high}</h4>
                                            <p className="text-sm text-slate-500 font-bold">High Risk Patients</p>
                                        </div>
                                        <div
                                            onClick={() => { setPatientFilter('help'); setActiveTab('patients-list'); }}
                                            className="glass p-8 rounded-[2.5rem] border-l-8 border-amber-500 shadow-xl shadow-amber-100/20 cursor-pointer hover:scale-105 transition-all"
                                        >
                                            <p className="text-[10px] text-amber-500 font-black uppercase tracking-[0.2em] mb-2">Clinical Review</p>
                                            <h4 className="text-4xl font-black text-slate-800 mb-1">{riskStats.medium}</h4>
                                            <p className="text-sm text-slate-500 font-bold">Moderate Risk Patients</p>
                                        </div>
                                        <div
                                            onClick={() => { setPatientFilter('normal'); setActiveTab('patients-list'); }}
                                            className="glass p-8 rounded-[2.5rem] border-l-8 border-teal-500 shadow-xl shadow-teal-100/20 cursor-pointer hover:scale-105 transition-all"
                                        >
                                            <p className="text-[10px] text-teal-500 font-black uppercase tracking-[0.2em] mb-2">Stable Monitoring</p>
                                            <h4 className="text-4xl font-black text-slate-800 mb-1">{riskStats.low}</h4>
                                            <p className="text-sm text-slate-500 font-bold">Normal Risk Patients</p>
                                        </div>
                                    </div>

                                    <div className="bg-white/40 backdrop-blur-xl p-10 rounded-[3rem] border border-white/60 shadow-2xl flex flex-col md:flex-row items-center gap-8">
                                        <div className="w-20 h-20 bg-brand-100 rounded-3xl flex items-center justify-center text-brand-600">
                                            <Sparkles size={40} />
                                        </div>
                                        <div className="flex-1 text-center md:text-left">
                                            <h3 className="text-2xl font-black text-slate-900 mb-2">Daily Clinical Insight</h3>
                                            <p className="text-slate-600 leading-relaxed font-medium">
                                                {riskStats.high > 0
                                                    ? `You have ${riskStats.high} patients requiring immediate intervention. Please review their latest vitals and symptoms in the directory.`
                                                    : "All connected patients are showing stable clinical markers today. Continue routine surveillance."}
                                            </p>
                                        </div>
                                        <button onClick={() => { setPatientFilter('all'); setActiveTab('patients-list'); }} className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all flex items-center gap-2">
                                            View Patients <ChevronRight size={18} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {role !== 'doctor' && (
                                <>
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-amber-100/50 backdrop-blur-md border border-amber-200 p-6 rounded-3xl mb-8 flex items-center gap-4">
                                        <div className="p-3 bg-amber-200/50 text-amber-700 rounded-2xl"><Bell size={24} className="animate-bounce" /></div>
                                        <p className="font-bold text-amber-800">{alert}</p>
                                    </motion.div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                                        {stats.map((stat, i) => (
                                            <motion.div
                                                key={i}
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: i * 0.1 }}
                                                className={`rounded-3xl transition-all ${stat.label === 'Heart Rate' || stat.label === 'Blood Pressure'
                                                    ? 'bg-white/40 backdrop-blur-md border border-slate-200 shadow-2xl shadow-indigo-100/50 p-6'
                                                    : 'glass p-8 shadow-xl'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between mb-2">
                                                    <p className="text-slate-500 text-xs font-extrabold uppercase tracking-widest">{stat.label}</p>
                                                    {(stat.label === 'Heart Rate' || stat.label === 'Blood Pressure' || stat.label === 'Glucose Level') && (
                                                        <span className={`${stat.status.includes('Today') ? 'bg-teal-500/20 text-teal-700' : 'bg-slate-100 text-slate-500'} text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-wider`}>
                                                            {stat.status.includes('Today') ? 'Today' : 'Latest'}
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="text-4xl font-extrabold tracking-tight mb-1 text-slate-900">{stat.value}</h3>
                                                <span className={`text-xs font-bold uppercase tracking-wider ${stat.color}`}>{stat.status}</span>
                                            </motion.div>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                        <div className="glass p-8 rounded-3xl">
                                            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 mb-6 flex items-center gap-2">
                                                <Activity className="text-brand-600" size={24} />
                                                {role === 'guardian' ? `History: ${selectedPatient?.name || 'Patient'}` : 'Recent Logs'}
                                            </h3>
                                            {logs.length > 0 ? (
                                                <div className="space-y-6">
                                                    {logs.map((log) => (
                                                        <div key={log.id} className="relative pl-8 border-l-2 border-slate-200 pb-2">
                                                            <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-brand-500 border-4 border-white shadow-sm"></div>
                                                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                                                                <p className="text-xs text-slate-400 font-bold mb-2">
                                                                    {new Date(log.timestamp).toLocaleDateString()} at {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                </p>
                                                                <div className="grid grid-cols-3 gap-2">
                                                                    <div><p className="text-[10px] text-slate-400 uppercase font-black">HR</p><p className="font-bold">{log.heartRate}</p></div>
                                                                    <div><p className="text-[10px] text-slate-400 uppercase font-black">BP</p><p className="font-bold">{log.systolic}/{log.diastolic}</p></div>
                                                                    <div><p className="text-[10px] text-slate-400 uppercase font-black">SG</p><p className="font-bold">{log.glucose}</p></div>
                                                                </div>
                                                                {log.symptoms && <p className="mt-3 text-xs text-slate-500 border-t pt-2 italic">"{log.symptoms}"</p>}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="h-full py-20 text-center text-slate-300">
                                                    <Activity size={48} className="mx-auto mb-4 opacity-10" />
                                                    <p>No activity logs found.</p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="glass p-8 rounded-3xl">
                                            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 mb-6 flex items-center gap-2">
                                                <TrendingUp className="text-blue-500" size={24} /> Assessment
                                            </h3>
                                            {(selectedPatient || role === 'patient') ? (
                                                <div className={`p-8 rounded-[2rem] border relative overflow-hidden ${getRiskStatus(logs[0]).bg
                                                    } ${getRiskStatus(logs[0]).border}`}>
                                                    <div className="relative z-10">
                                                        <p className={`${getRiskStatus(logs[0]).color} font-black text-xs uppercase mb-2`}>
                                                            Risk Level: {getRiskStatus(logs[0]).label}
                                                        </p>
                                                        <h4 className="text-3xl font-black text-slate-900 mb-4">
                                                            {getRiskStatus(logs[0]).level === 'urgent' ? 'Immediate Action' :
                                                                getRiskStatus(logs[0]).level === 'help' ? 'Clinical Review' :
                                                                    'Stable Condition'}
                                                        </h4>
                                                        <p className="text-slate-600 text-sm leading-relaxed mb-6">
                                                            {logs[0]?.symptoms ? (
                                                                <span className="block mb-2 font-bold text-slate-800">
                                                                    Reported Symptoms: <span className="italic font-medium text-rose-500">"{logs[0].symptoms}"</span>
                                                                </span>
                                                            ) : null}
                                                            "Patient vitals are within clinical expectations. Continue routine monitoring."
                                                        </p>
                                                        <button className={`${getRiskStatus(logs[0]).color} font-bold flex items-center gap-1`}>
                                                            Full Report <ChevronRight size={18} />
                                                        </button>
                                                    </div>
                                                    <Heart className={`absolute -right-8 -bottom-8 w-48 h-48 -rotate-12 opacity-5 ${getRiskStatus(logs[0]).color}`} fill="currentColor" />
                                                </div>
                                            ) : (
                                                <div className="bg-slate-50/50 p-8 rounded-[2rem] border border-dashed border-slate-200 text-center py-20">
                                                    <Activity className="mx-auto mb-4 text-slate-200" size={48} />
                                                    <p className="text-slate-400 font-bold">Select a patient to see assessment</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </>
                    )
                }

                {
                    activeTab === 'analytics' && (
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 pb-12">
                            {role === 'doctor' && !selectedPatient ? (
                                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-500">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                                        <div>
                                            <h2 className="text-3xl font-black text-slate-900 mb-2">Patient Select</h2>
                                            <p className="text-slate-500 font-medium">Select a patient below to view their real-time clinical vitals and analytics.</p>
                                        </div>
                                        <div className="flex bg-white/50 backdrop-blur-sm p-1.5 rounded-2xl border border-slate-200">
                                            {[
                                                { id: 'all', label: 'All Patients' },
                                                { id: 'urgent', label: 'High Risk', color: 'text-rose-600' },
                                                { id: 'help', label: 'Moderate', color: 'text-amber-600' },
                                            ].map(f => (
                                                <button
                                                    key={f.id}
                                                    onClick={() => setPatientFilter(f.id)}
                                                    className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${patientFilter === f.id
                                                        ? 'bg-brand-600 text-white shadow-lg'
                                                        : `text-slate-400 hover:text-slate-600`
                                                        }`}
                                                >
                                                    {f.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {patients
                                            .filter(p => {
                                                if (patientFilter === 'all') return true;
                                                const pData = patientHealthData[p.email];
                                                return pData?.risk?.level === patientFilter;
                                            })
                                            .map((p) => {
                                                const pData = patientHealthData[p.email] || { latestLog: null, risk: getRiskStatus(null) };
                                                return (
                                                    <motion.button
                                                        key={p.email}
                                                        whileHover={{ y: -5 }}
                                                        onClick={() => handleSelectPatient(p)}
                                                        className={`p-6 rounded-[2.5rem] bg-white/70 backdrop-blur-md border border-slate-200 text-left transition-all hover:shadow-xl hover:border-brand-200 group relative overflow-hidden`}
                                                    >
                                                        <div className="flex items-center gap-4 mb-4">
                                                            <div className="w-14 h-14 rounded-2xl border-2 border-brand-100 overflow-hidden shadow-inner flex-shrink-0">
                                                                <img
                                                                    src={p.photo || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=150&h=150&auto=format&fit=crop"}
                                                                    alt={p.name}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <h4 className="text-lg font-black text-slate-800 truncate whitespace-nowrap">{p.name}</h4>
                                                                <p className="text-xs font-bold text-slate-400">{p.age} Yrs • {p.pregnancyType}</p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${pData.risk.bg} ${pData.risk.color}`}>
                                                                {pData.risk.label}
                                                            </span>
                                                            <ChevronRight size={16} className="text-slate-300 group-hover:text-brand-500 transition-colors" />
                                                        </div>

                                                        <Sparkles className="absolute -right-4 -bottom-4 w-16 h-16 text-brand-500/5 rotate-12" />
                                                    </motion.button>
                                                );
                                            })}
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-8">
                                    {/* Patient Profile Header */}
                                    <div className="bg-white/70 backdrop-blur-md border border-slate-200 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
                                        <div className="flex items-center gap-5">
                                            <div className="w-16 h-16 rounded-full border-4 border-teal-500/20 overflow-hidden shadow-inner">
                                                <img
                                                    src={(role === 'doctor' ? selectedPatient?.photo : currentUser?.photo) || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=150&h=150&auto=format&fit=crop"}
                                                    alt="Profile"
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                            <div>
                                                {role === 'doctor' && (
                                                    <button
                                                        onClick={() => setSelectedPatient(null)}
                                                        className="mb-2 flex items-center gap-1.5 px-3 py-1.5 bg-brand-50 text-brand-600 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-brand-100 transition-all border border-brand-100/50"
                                                    >
                                                        <ChevronRight size={14} className="rotate-180" /> Back to Patients
                                                    </button>
                                                )}
                                                <h2 className="text-2xl font-bold text-slate-900">{(role === 'doctor' ? selectedPatient?.name : currentUser?.name) || "Loading..."}</h2>
                                                <p className="text-slate-500 font-medium flex items-center gap-2">
                                                    <Calendar size={14} /> {(role === 'doctor' ? selectedPatient : currentUser) ? `${(role === 'doctor' ? selectedPatient : currentUser).age} Years • ${(role === 'doctor' ? selectedPatient : currentUser).pregnancyType}` : "Clinical Surveillance Interface"}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <button
                                                onClick={() => setIsDemoMode(!isDemoMode)}
                                                className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold transition-all shadow-lg ${isDemoMode
                                                    ? 'bg-rose-500 text-white shadow-rose-200'
                                                    : 'bg-white text-slate-700 border-2 border-slate-100 hover:border-brand-200'
                                                    }`}
                                            >
                                                {isDemoMode ? <Square size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                                                {isDemoMode ? 'Stop Demo' : 'Start Demo'}
                                                {isDemoMode && <motion.div animate={{ opacity: [1, 0, 1] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-2 h-2 bg-white rounded-full ml-1" />}
                                            </button>

                                            {isDemoMode && (
                                                <button
                                                    onClick={handleResetDemo}
                                                    className="flex items-center gap-2 px-5 py-3 bg-slate-900 text-white rounded-2xl font-bold transition-all shadow-lg hover:bg-black active:scale-95"
                                                >
                                                    <Trash2 size={18} />
                                                    Reset Demo
                                                </button>
                                            )}

                                            <AnimatePresence>
                                                {isSosPulsing && (
                                                    <motion.button
                                                        initial={{ opacity: 0, scale: 0.8 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        exit={{ opacity: 0, scale: 0.8 }}
                                                        className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white font-bold rounded-2xl shadow-[0_0_20px_rgba(239,68,68,0.7)] hover:bg-red-700 transition-all animate-pulse z-10"
                                                    >
                                                        <AlertTriangle size={20} className="animate-bounce" />
                                                        Deploy Ambulance
                                                    </motion.button>
                                                )}
                                            </AnimatePresence>
                                            <button
                                                onClick={handleGenerateReport}
                                                disabled={isGeneratingReport || !navigator.onLine}
                                                title={!navigator.onLine ? "Available once synced" : ""}
                                                className={`flex items-center gap-2 px-6 py-3 bg-teal-600 text-white font-semibold rounded-2xl hover:bg-teal-700 transition-all shadow-md shadow-teal-600/20 ${isGeneratingReport || !navigator.onLine ? 'opacity-50 cursor-not-allowed' : ''}`}
                                            >
                                                <Download size={18} className={isGeneratingReport ? 'animate-bounce' : ''} />
                                                {isGeneratingReport ? 'Generating Report...' : 'Generate Weekly Report'}
                                            </button>
                                            <div className="hidden lg:block w-[1px] h-10 bg-slate-200 mx-2"></div>
                                            <div className="hidden lg:flex flex-col items-end">
                                                <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">{isDemoMode ? 'Live Risk' : 'Median Risk'}</p>
                                                <div className="flex items-center gap-2">
                                                    <div className="w-24 h-8">
                                                        <GaugeChart
                                                            id="risk-gauge-header"
                                                            nrOfLevels={30}
                                                            colors={['#10b981', '#f59e0b', '#ef4444']}
                                                            arcWidth={0.3}
                                                            percent={isDemoMode ? demoRiskPercent : 0.65}
                                                            hideText={true}
                                                            style={{ width: '100px' }}
                                                        />
                                                    </div>
                                                    <span className="font-bold text-teal-600">{isDemoMode ? demoRiskPercent.toFixed(2) : '0.6'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        {/* Blood Pressure Card */}
                                        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-50 relative group">
                                            <div className="flex items-center justify-between mb-8">
                                                <div>
                                                    <h3 className="text-xl font-black text-slate-900">Blood Pressure</h3>
                                                    <p className="text-sm text-slate-400">Weekly Performance Index</p>
                                                </div>
                                                <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 rounded-full border border-rose-100">
                                                    <span className="text-[10px] font-black text-rose-600 uppercase">systolic</span>
                                                    <span className="text-sm font-black text-rose-700">145</span>
                                                </div>
                                            </div>
                                            <div className="h-[220px] w-full">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <AreaChart data={weeklyTrends}>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                                                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} />
                                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} />
                                                        <Tooltip contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }} />
                                                        <Area type="monotone" dataKey="sys" stroke="#f43f5e" strokeWidth={3} fill="url(#colorSys)" fillOpacity={0.1} />
                                                        <Area type="monotone" dataKey="dia" stroke="#fbbf24" strokeWidth={3} fill="url(#colorDia)" fillOpacity={0.1} />
                                                        <defs>
                                                            <linearGradient id="colorSys" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                                                                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                                                            </linearGradient>
                                                            <linearGradient id="colorDia" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3} />
                                                                <stop offset="95%" stopColor="#fbbf24" stopOpacity={0} />
                                                            </linearGradient>
                                                        </defs>
                                                    </AreaChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        {/* Risk Score Card */}
                                        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-50 flex flex-col">
                                            <h3 className="text-xl font-black text-slate-900 mb-2">Risk Score</h3>
                                            <div className="flex-1 flex flex-col items-center justify-center py-4">
                                                <div className="w-full max-w-[280px]">
                                                    <GaugeChart
                                                        id="risk-gauge-analytics"
                                                        nrOfLevels={30}
                                                        colors={['#10b981', '#f59e0b', '#ef4444']}
                                                        arcWidth={0.15}
                                                        percent={isDemoMode ? demoRiskPercent : 0.6}
                                                        textColor="#1e293b"
                                                        needleColor="#94a3b8"
                                                        needleBaseColor="#475569"
                                                        hideText={true}
                                                    />
                                                </div>
                                                <div className="text-center -mt-6">
                                                    <p className="text-4xl font-black text-slate-900">0.6</p>
                                                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest mt-1">Median Risk</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Heart Rate Card */}
                                        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-50">
                                            <div className="flex items-center justify-between mb-8">
                                                <h3 className="text-xl font-black text-slate-900">Heart Rate</h3>
                                                <Activity size={24} className="text-teal-500" />
                                            </div>
                                            <div className="h-[200px] w-full">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <LineChart data={weeklyTrends}>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                                                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} />
                                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} />
                                                        <Tooltip contentStyle={{ borderRadius: '24px', border: 'none' }} />
                                                        <Line type="monotone" dataKey="hr" stroke="#14b8a6" strokeWidth={4} dot={{ r: 4, fill: '#14b8a6', strokeWidth: 0 }} activeDot={{ r: 8, strokeWidth: 4, stroke: '#fff' }} />
                                                    </LineChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        {/* Blood Sugar Card */}
                                        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-50">
                                            <div className="flex items-center justify-between mb-8">
                                                <h3 className="text-xl font-black text-slate-900">Blood Sugar</h3>
                                                <Droplets size={24} className="text-indigo-500" />
                                            </div>
                                            <div className="h-[200px] w-full">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <LineChart data={weeklyTrends}>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
                                                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} />
                                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#cbd5e1', fontSize: 10, fontWeight: 700 }} />
                                                        <Tooltip contentStyle={{ borderRadius: '24px', border: 'none' }} />
                                                        <Line type="monotone" dataKey="g" stroke="#6366f1" strokeWidth={4} dot={{ r: 4, fill: '#6366f1', strokeWidth: 0 }} activeDot={{ r: 8, strokeWidth: 4, stroke: '#fff' }} />
                                                    </LineChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>

                                        {/* Symptoms Card */}
                                        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-50">
                                            <h3 className="text-xl font-black text-slate-900 mb-8">Symptoms</h3>
                                            <div className="space-y-5">
                                                {[
                                                    { id: 'swelling', label: 'Swelling' },
                                                    { id: 'headache', label: 'Headache' },
                                                    { id: 'vision', label: 'Blurry Vision' }
                                                ].map((s) => (
                                                    <label key={s.id} className="flex items-center gap-4 cursor-pointer group">
                                                        <div className="relative flex items-center justify-center">
                                                            <input
                                                                type="checkbox"
                                                                className="peer appearance-none w-7 h-7 rounded-xl border-2 border-slate-100 checked:bg-teal-500 checked:border-teal-500 transition-all cursor-pointer"
                                                                defaultChecked={s.id === 'swelling'}
                                                            />
                                                            <CheckCircle2 size={16} className="absolute text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none" />
                                                        </div>
                                                        <span className="text-base font-bold text-slate-400 peer-checked:text-slate-900 transition-colors">{s.label}</span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Weight Trend Card */}
                                        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-50 flex flex-col justify-between">
                                            <div>
                                                <h3 className="text-xl font-black text-slate-900 mb-2">Weight Trend</h3>
                                                <p className="text-sm text-slate-400">Regular tracking active</p>
                                            </div>

                                            <div className="mt-8">
                                                <button
                                                    onClick={handleGenerateReport}
                                                    disabled={isGeneratingReport}
                                                    className="w-full py-5 bg-teal-500 text-white rounded-[1.5rem] font-bold text-lg hover:bg-teal-600 active:scale-95 transition-all shadow-xl shadow-teal-100 flex items-center justify-center gap-3 disabled:opacity-50"
                                                >
                                                    {isGeneratingReport ? (
                                                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                    ) : <Activity size={20} />}
                                                    {isGeneratingReport ? 'Generating...' : 'Generate Weekly Report'}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Clinical Insight Banner - Redesigned */}
                                    <div className="bg-[#0F172A] text-white rounded-[3.5rem] p-12 relative overflow-hidden shadow-2xl mt-8">
                                        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
                                            <div className="max-w-xl">
                                                <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-500/10 text-teal-400 rounded-2xl border border-teal-500/20 mb-6">
                                                    <Sparkles size={16} />
                                                    <span className="text-xs font-black uppercase tracking-widest">AI Clinical Insight</span>
                                                </div>
                                                <h3 className="text-4xl font-black mb-6 leading-tight">Patient Stability Index</h3>
                                                <p className="text-slate-400 text-lg font-medium leading-relaxed">
                                                    {logs.length > 0 ? (
                                                        getRiskStatus(logs[0]).level === 'normal'
                                                            ? "Current vital indicators show high stability. Monitoring should continue at the current frequency with standard prenatal precautions."
                                                            : "Recent variance in vitals detected. Analytical markers suggest closer monitoring of blood pressure trends over the next 48 hours."
                                                    ) : "Please input clinical logs to initialize the patient stability analysis engine."}
                                                </p>
                                            </div>
                                            <div className="flex gap-6">
                                                <div className="bg-white/5 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/10 text-center min-w-[180px]">
                                                    <div className="w-12 h-12 bg-teal-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-teal-400">
                                                        <CheckCircle2 size={24} />
                                                    </div>
                                                    <p className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500 mb-2">Weekly Goal</p>
                                                    <p className="text-3xl font-black">92%</p>
                                                </div>
                                                <div className="bg-white/5 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/10 text-center min-w-[180px]">
                                                    <div className="w-12 h-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-400">
                                                        <TrendingUp size={24} />
                                                    </div>
                                                    <p className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500 mb-2">Stability</p>
                                                    <p className="text-3xl font-black">High</p>
                                                </div>
                                            </div>
                                        </div>
                                        <Sparkles className="absolute -right-20 -bottom-20 w-80 h-80 text-white/5 rotate-12" />
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )
                }

                {
                    activeTab === 'patients-list' && role === 'doctor' && (
                        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="space-y-8 pb-12">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mb-2">Patient Directory</h2>
                                    <p className="text-slate-500">Registry of all connected patients and their reported risk levels.</p>
                                </div>
                                <div className="flex bg-white/50 backdrop-blur-sm p-1.5 rounded-2xl border border-slate-200">
                                    {[
                                        { id: 'all', label: 'All' },
                                        { id: 'urgent', label: 'High Risk', color: 'text-rose-600' },
                                        { id: 'help', label: 'Moderate', color: 'text-amber-600' },
                                        { id: 'normal', label: 'Normal', color: 'text-teal-600' }
                                    ].map(f => (
                                        <button
                                            key={f.id}
                                            onClick={() => setPatientFilter(f.id)}
                                            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${patientFilter === f.id
                                                ? 'bg-slate-900 text-white shadow-lg'
                                                : `text-slate-400 hover:text-slate-600`
                                                }`}
                                        >
                                            {f.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex flex-col gap-4">
                                {patients
                                    .filter(p => {
                                        if (patientFilter === 'all') return true;
                                        const pData = patientHealthData[p.email];
                                        return pData?.risk?.level === patientFilter;
                                    })
                                    .map((p) => {
                                        const pData = patientHealthData[p.email] || { latestLog: null, risk: getRiskStatus(null) };
                                        const risk = pData.risk;
                                        return (
                                            <div key={p.email} className="relative group/card">
                                                <button
                                                    onClick={() => handleSelectPatient(p)}
                                                    className={`p-6 rounded-[2rem] text-left transition-all border-2 w-full flex flex-col md:flex-row items-center gap-6 shadow-sm hover:shadow-xl ${selectedPatient?.email === p.email
                                                        ? 'bg-brand-600 text-white border-brand-600 shadow-brand-100'
                                                        : 'bg-white text-slate-600 border-white shadow-slate-200/30'
                                                        }`}
                                                >
                                                    <div className="flex items-center gap-6 flex-1 w-full">
                                                        <div className={`w-16 h-16 rounded-2xl flex-shrink-0 flex items-center justify-center text-2xl font-black ${selectedPatient?.email === p.email ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-600'}`}>
                                                            {p.name?.[0]?.toUpperCase()}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center gap-3 mb-1">
                                                                <p className="font-black text-xl leading-tight truncate">{p.name || 'Anonymous'}</p>
                                                                <div className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${selectedPatient?.email === p.email
                                                                    ? 'bg-white/20 text-white'
                                                                    : `${risk.bg} ${risk.color} border ${risk.border}`
                                                                    }`}>
                                                                    {risk.label}
                                                                </div>
                                                            </div>
                                                            <p className={`text-sm font-medium ${selectedPatient?.email === p.email ? 'text-brand-100' : 'text-slate-400'}`}>
                                                                Registry ID: {p.email} • Age {p.age} • {p.pregnancyType}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-8 px-6 border-l border-slate-100 h-10">
                                                        <div className="text-center">
                                                            <p className={`text-[10px] font-black uppercase tracking-widest ${selectedPatient?.email === p.email ? 'text-brand-200' : 'text-slate-400'}`}>Latest HR</p>
                                                            <p className="font-bold text-lg">{pData.latestLog?.heartRate || '--'} <span className="text-[10px] opacity-70">bpm</span></p>
                                                        </div>
                                                        <div className="text-center">
                                                            <p className={`text-[10px] font-black uppercase tracking-widest ${selectedPatient?.email === p.email ? 'text-brand-200' : 'text-slate-400'}`}>BP Gauge</p>
                                                            <p className="font-bold text-lg">{pData.latestLog ? `${pData.latestLog.systolic}/${pData.latestLog.diastolic}` : '--/--'}</p>
                                                        </div>
                                                        <div className="hidden lg:block text-center">
                                                            <p className={`text-[10px] font-black uppercase tracking-widest ${selectedPatient?.email === p.email ? 'text-brand-200' : 'text-slate-400'}`}>Last Assessment</p>
                                                            <p className="font-bold text-lg">{pData.latestLog ? new Date(pData.latestLog.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Never'}</p>
                                                        </div>
                                                    </div>

                                                    <div className={`ml-4 p-3 rounded-2xl ${selectedPatient?.email === p.email ? 'bg-white/20 text-white' : 'bg-slate-50 text-slate-400 group-hover/card:bg-brand-50 group-hover/card:text-brand-600'} transition-all`}>
                                                        <ChevronRight size={20} />
                                                    </div>
                                                </button>
                                                <div className="absolute right-4 top-4 flex flex-col gap-2 z-10 opacity-0 group-hover/card:opacity-100 transition-all group-hover/card:translate-x-0 translate-x-4">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openChat(p);
                                                        }}
                                                        className={`p-3 rounded-2xl shadow-xl border border-slate-200 bg-white text-blue-500 hover:scale-110 active:scale-95 transition-all`}
                                                        title="Open Chat"
                                                    >
                                                        <MessageSquare size={16} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleRemovePatient(p.email);
                                                        }}
                                                        className={`p-3 rounded-2xl shadow-xl border border-slate-200 bg-white text-slate-400 hover:text-red-500 hover:scale-110 active:scale-95 transition-all`}
                                                        title="Remove Patient"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}

                                {patients.length === 0 && (
                                    <div className="col-span-full py-20 text-center bg-white/50 rounded-[3rem] border-2 border-dashed border-slate-200">
                                        <UsersIcon size={48} className="mx-auto mb-4 text-slate-200" />
                                        <p className="text-slate-400 font-bold">Your patient directory is empty.</p>
                                        <p className="text-slate-300 text-sm mt-1">Accept connection requests in the notification panel.</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )
                }

                {
                    activeTab === 'reports' && (
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 pb-12">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 mb-2">
                                        {role === 'doctor' ? 'Clinical Report Center' : 'My Clinical Reports'}
                                    </h2>
                                    <p className="text-slate-500">
                                        {role === 'doctor'
                                            ? 'Select a patient to generate a comprehensive AI-powered clinical assessment.'
                                            : 'View your previous clinical assessments or generate a new one based on your latest vitals.'}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                {/* Patient Selection Sidebar for Reports (Doctor Only) */}
                                {role === 'doctor' && (
                                    <div className="lg:col-span-1 space-y-4">
                                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">Select Patient</h3>
                                        <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                                            {patients.map((p) => (
                                                <button
                                                    key={p.email}
                                                    onClick={() => handleSelectPatient(p)}
                                                    className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-4 ${selectedPatient?.email === p.email
                                                        ? 'bg-teal-50 border-teal-500 shadow-md'
                                                        : 'bg-white border-transparent hover:border-slate-200'
                                                        }`}
                                                >
                                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${selectedPatient?.email === p.email ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                                                        {p.name?.[0]?.toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-sm text-slate-900 truncate">{p.name}</p>
                                                        <p className="text-[10px] text-slate-400 truncate">{p.email}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Report Content Area */}
                                <div className={`${role === 'doctor' ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-8`}>
                                    {role === 'doctor' && selectedPatient && (
                                        <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
                                            <button
                                                onClick={() => setSelectedPatient(null)}
                                                className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs hover:bg-slate-200 transition-all"
                                            >
                                                <ChevronRight size={14} className="rotate-180" /> Back to Patients
                                            </button>
                                            <span className="text-sm font-bold text-slate-900">{selectedPatient.name}'s Reports</span>
                                        </div>
                                    )}

                                    {/* Reports List - Only show for patient or if patient is selected by doctor */}
                                    {(role === 'patient' || selectedPatient) ? (
                                        <div className="space-y-8">
                                            {(patientReports && patientReports.length > 0) ? (
                                                <div className="space-y-4">
                                                    <div className="flex justify-between items-end px-2">
                                                        <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Report History</h3>
                                                        <span className="text-[10px] font-bold text-slate-300">{patientReports.length} Reports</span>
                                                    </div>
                                                    <div className="flex flex-col gap-3">
                                                        {patientReports.map((report) => (
                                                            <button
                                                                key={report.id}
                                                                onClick={() => {
                                                                    setReportContent(report.content);
                                                                    setSelectedReportTimestamp(report.timestamp);
                                                                    setIsReportModalOpen(true);
                                                                }}
                                                                className="bg-white p-4 rounded-2xl border-2 border-slate-50 hover:border-teal-500 transition-all text-left shadow-sm group hover:shadow-md flex items-center justify-between gap-6"
                                                            >
                                                                <div className="flex items-center gap-4">
                                                                    <div className="p-3 bg-teal-50 rounded-xl text-teal-600 group-hover:bg-teal-500 group-hover:text-white transition-colors">
                                                                        <Calendar size={20} />
                                                                    </div>
                                                                    <div>
                                                                        <p className="font-bold text-slate-900 leading-tight">Clinical Health Assessment</p>
                                                                        <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                                                                            AI Generated • S.O.A.P Format
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                <div className="flex items-center gap-6">
                                                                    <div className="text-right">
                                                                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-tight">
                                                                            {new Date(report.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                                                                        </span>
                                                                        <span className="block text-[10px] font-bold text-teal-600">
                                                                            {new Date(report.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                        </span>
                                                                    </div>
                                                                    <div className="w-8 h-8 rounded-full border-2 border-slate-50 flex items-center justify-center text-slate-300 group-hover:border-teal-100 group-hover:text-teal-500 transition-colors">
                                                                        <Activity size={14} />
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="bg-white/40 p-12 rounded-[3rem] border-2 border-dashed border-slate-100 text-center">
                                                    <Activity className="mx-auto mb-4 text-slate-200" size={48} />
                                                    <p className="text-slate-400 font-bold">No reports generated yet.</p>
                                                </div>
                                            )}

                                            {/* Generate Report Button */}
                                            <div className="bg-white/60 backdrop-blur-md rounded-[2.5rem] border-2 border-dashed border-slate-200 p-8 text-center h-fit flex flex-col items-center justify-center group hover:border-teal-200 transition-colors max-w-2xl mx-auto">
                                                <div className="flex flex-col items-center">
                                                    <div className="flex items-center gap-4 mb-6">
                                                        <div className="w-12 h-12 bg-teal-50 rounded-2xl flex items-center justify-center text-teal-600 group-hover:scale-110 transition-transform">
                                                            <Sparkles size={24} />
                                                        </div>
                                                        <div className="text-left">
                                                            <h3 className="text-xl font-black text-slate-900 leading-none">Generate Fresh Report</h3>
                                                            <p className="text-xs text-slate-500 font-medium mt-1">
                                                                {role === 'doctor'
                                                                    ? `Analyze ${selectedPatient.name}'s recent clinical progression`
                                                                    : "Analyze your recent clinical data & interaction logs"
                                                                }
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={handleGenerateReport}
                                                        disabled={isGeneratingReport}
                                                        className={`bg-brand-600 hover:bg-brand-700 text-white py-3 px-8 rounded-2xl flex items-center gap-3 text-sm font-bold shadow-lg shadow-brand-200 transition-all active:scale-95 ${isGeneratingReport ? 'opacity-50' : ''}`}
                                                    >
                                                        {isGeneratingReport ? (
                                                            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing Assessment...</>
                                                        ) : (
                                                            <><Activity size={18} /> Generate New Report</>
                                                        )}
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-white/40 backdrop-blur-md p-20 rounded-[3rem] border-2 border-dashed border-slate-200 text-center flex flex-col items-center justify-center animate-in fade-in zoom-in duration-500">
                                            <div className="w-24 h-24 bg-slate-50 rounded-[2rem] flex items-center justify-center text-slate-200 mb-6">
                                                <UsersIcon size={48} />
                                            </div>
                                            <h3 className="text-2xl font-black text-slate-400 mb-2">Patient Select Required</h3>
                                            <p className="text-slate-300 font-medium max-w-xs mx-auto">Please select a patient from the sidebar to view their clinical history and generate reports.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )
                }
            </main >

            <AnimatePresence>
                {isProfileModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsProfileModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative bg-white w-full max-w-xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                            {/* Header - Fixed */}
                            <div className="p-8 pb-4 border-b border-slate-100 bg-white z-10">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h3 className="text-2xl font-black tracking-tight text-slate-900">Account Settings</h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <p className="text-brand-500 text-[10px] uppercase font-black tracking-widest">Manage your clinical profile</p>
                                            <span className="px-2 py-0.5 bg-brand-50 text-brand-600 rounded-full text-[8px] font-black uppercase border border-brand-100 flex items-center gap-1">
                                                <Zap size={8} fill="currentColor" /> Simulation Mode
                                            </span>
                                        </div>
                                    </div>
                                    <button onClick={() => setIsProfileModalOpen(false)} className="p-3 hover:bg-slate-100 rounded-2xl transition-all text-slate-400"><X size={24} /></button>
                                </div>
                            </div>

                            {/* Scrollable Content */}
                            <div className="flex-1 overflow-y-auto p-8 pt-6 custom-scrollbar">
                                <form id="profileForm" onSubmit={handleUpdateProfile} className="space-y-8">
                                    {/* Photo Upload Section */}
                                    <div className="flex flex-col items-center mb-4">
                                        <div className="relative group">
                                            <div className={`w-32 h-32 rounded-[2.5rem] border-4 border-white shadow-2xl flex items-center justify-center overflow-hidden transition-all group-hover:scale-105 ${role === 'doctor' ? 'bg-blue-600' : role === 'guardian' ? 'bg-purple-600' : 'bg-brand-600'}`}>
                                                {profileForm.photo ? (
                                                    <img src={profileForm.photo} alt="Preview" className="w-full h-full object-cover" />
                                                ) : (
                                                    <span className="text-white text-5xl font-black">
                                                        {profileForm.name?.[0]?.toUpperCase() || 'U'}
                                                    </span>
                                                )}
                                            </div>
                                            <label className="absolute -right-2 -bottom-2 p-3 bg-white text-brand-600 rounded-2xl shadow-xl cursor-pointer hover:bg-brand-50 transition-all border-2 border-brand-100">
                                                <Camera size={20} />
                                                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                                            </label>
                                        </div>
                                        <p className="text-[10px] font-bold text-slate-400 mt-4 uppercase tracking-widest">Profile Picture</p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1">Full Identity</label>
                                            <input type="text" className="input-field py-4" placeholder="Full Name" value={profileForm.name} onChange={e => setProfileForm({ ...profileForm, name: e.target.value })} required />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1">Age</label>
                                            <input type="number" className="input-field py-4" placeholder="Age" value={profileForm.age} onChange={e => setProfileForm({ ...profileForm, age: e.target.value })} required />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1 flex justify-between">
                                                <span>Mobile Primary</span>
                                                <span className={`${profileForm.mobile && !profileForm.mobile.startsWith('+') ? 'text-rose-500' : 'text-slate-300'} text-[8px]`}>Required: +CountryCode</span>
                                            </label>
                                            <input
                                                type="tel"
                                                placeholder="+1234567890"
                                                className={`input-field py-4 ${profileForm.mobile && !profileForm.mobile.startsWith('+') ? 'border-rose-300 bg-rose-50/50' : ''}`}
                                                value={profileForm.mobile}
                                                onChange={e => setProfileForm({ ...profileForm, mobile: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1 flex justify-between">
                                                <span>Emergency SOS Contact</span>
                                                <span className={`${profileForm.emergencyContact && !profileForm.emergencyContact.startsWith('+') ? 'text-rose-500' : 'text-slate-300'} text-[8px]`}>Required: +CountryCode</span>
                                            </label>
                                            <div className="relative">
                                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-rose-500">
                                                    <AlertTriangle size={18} />
                                                </div>
                                                <input
                                                    type="tel"
                                                    placeholder="+1234567890"
                                                    className={`input-field py-4 pl-12 ${profileForm.emergencyContact && !profileForm.emergencyContact.startsWith('+') ? 'border-rose-300 bg-rose-50/50' : 'border-rose-100 bg-rose-50/30'}`}
                                                    value={profileForm.emergencyContact}
                                                    onChange={e => setProfileForm({ ...profileForm, emergencyContact: e.target.value })}
                                                />
                                            </div>
                                            <p className="mt-2 text-[9px] text-slate-400 font-medium px-1 italic">
                                                * WhatsApp and SMS are sent in **Simulation Mode** (View logs in Console). Mandate the "+" prefix for international formatting.
                                            </p>
                                        </div>
                                        <div className="col-span-2">
                                            <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1 flex justify-between">
                                                <span>Medicine Schedule (HH:MM, HH:MM)</span>
                                                <span className="text-[10px] text-brand-500">24h Format</span>
                                            </label>
                                            <input type="text" className="input-field py-4" value={profileForm.medicineTimes} onChange={e => setProfileForm({ ...profileForm, medicineTimes: e.target.value })} placeholder="08:00, 14:00, 20:00" />
                                        </div>
                                        {role === 'patient' && (
                                            <div className="col-span-2">
                                                <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1">Clinical Pregnancy Stage</label>
                                                <select className="input-field py-4" value={profileForm.pregnancyType} onChange={e => setProfileForm({ ...profileForm, pregnancyType: e.target.value })}>
                                                    <option value="first">First Pregnancy</option>
                                                    <option value="second">Second Pregnancy</option>
                                                    <option value="other">Other</option>
                                                </select>
                                            </div>
                                        )}
                                        {role === 'doctor' && (
                                            <div className="col-span-2">
                                                <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1">Facility Name</label>
                                                <input type="text" className="input-field py-4" placeholder="City Life Hospital" value={profileForm.hospitalName} onChange={e => setProfileForm({ ...profileForm, hospitalName: e.target.value })} />
                                            </div>
                                        )}
                                    </div>
                                    <div className="pb-4">
                                        <label className="block text-[10px] font-black text-slate-400 mb-2 uppercase tracking-widest px-1">{role === 'patient' ? 'Residential Address' : 'Professional Address'}</label>
                                        <textarea className="input-field min-h-[100px] py-4" placeholder="Street, City, Postal Code" value={profileForm.address} onChange={e => setProfileForm({ ...profileForm, address: e.target.value })} />
                                    </div>
                                </form>
                            </div>

                            {/* Footer - Fixed */}
                            <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex gap-4">
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="px-6 py-4 bg-white text-slate-400 rounded-2xl font-bold flex items-center justify-center gap-2 border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 transition-all active:scale-95"
                                >
                                    <LogOut size={20} /> <span className="hidden sm:inline">Log Out</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleUpdateProfile}
                                    className="flex-1 py-4 bg-brand-600 text-white rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl shadow-brand-200 hover:bg-brand-700 active:scale-95 transition-all group overflow-hidden relative"
                                >
                                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                    <CheckCircle2 size={24} className="relative z-10" />
                                    <span className="relative z-10 text-lg">Save Changes</span>
                                    <motion.div
                                        animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                                        transition={{ repeat: Infinity, duration: 2 }}
                                        className="absolute inset-0 bg-white/40 rounded-full"
                                    />
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isLogModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsLogModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative bg-white w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-2xl font-extrabold tracking-tight">Add Health Log</h3>
                                <button onClick={() => setIsLogModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X size={24} /></button>
                            </div>
                            <form onSubmit={handleSaveLog} className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 mb-1 uppercase px-1">Heart Rate</label>
                                        <input type="number" placeholder="72" className="input-field" value={logForm.heartRate} onChange={e => setLogForm({ ...logForm, heartRate: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 mb-1 uppercase px-1">Glucose</label>
                                        <input type="number" placeholder="95" className="input-field" value={logForm.glucose} onChange={e => setLogForm({ ...logForm, glucose: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 mb-1 uppercase px-1">BP (Systolic)</label>
                                        <input type="number" placeholder="120" className="input-field" value={logForm.systolic} onChange={e => setLogForm({ ...logForm, systolic: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 mb-1 uppercase px-1">BP (Diastolic)</label>
                                        <input type="number" placeholder="80" className="input-field" value={logForm.diastolic} onChange={e => setLogForm({ ...logForm, diastolic: e.target.value })} required />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase px-1">Symptoms</label>
                                    <textarea placeholder="e.g. Mild headache, swelling..." className="input-field min-h-[80px]" value={logForm.symptoms} onChange={e => setLogForm({ ...logForm, symptoms: e.target.value })} />
                                </div>
                                <button type="submit" className="btn-primary w-full py-4 text-lg">Save & Sync</button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Doctor Details Modal */}
            <AnimatePresence>
                {isDoctorModalOpen && selectedViewDoctor && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsDoctorModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative bg-white w-full max-w-xl rounded-[3rem] overflow-hidden shadow-2xl">
                            <div className="absolute right-6 top-6 z-10">
                                <button onClick={() => setIsDoctorModalOpen(false)} className="p-2 bg-white/80 backdrop-blur-sm hover:bg-white rounded-2xl shadow-sm transition-colors"><X size={24} /></button>
                            </div>

                            <div className="bg-brand-600 p-8 text-center text-white relative">
                                <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none overflow-hidden">
                                    <Activity className="absolute -top-10 -left-10 w-48 h-48 rotate-12" />
                                    <Heart className="absolute -bottom-10 -right-10 w-48 h-48 -rotate-12" />
                                </div>

                                <div className="relative inline-block mb-4">
                                    <div className="w-24 h-24 rounded-[2rem] bg-white p-1 shadow-2xl">
                                        <div className="w-full h-full rounded-[1.5rem] bg-blue-50 flex items-center justify-center text-blue-600 text-4xl font-black overflow-hidden uppercase">
                                            {selectedViewDoctor.photo ? <img src={selectedViewDoctor.photo} alt={selectedViewDoctor.name} className="w-full h-full object-cover" /> : (selectedViewDoctor.name?.[0] || 'D')}
                                        </div>
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-green-500 border-4 border-white rounded-xl flex items-center justify-center text-white shadow-lg">
                                        <Activity size={14} />
                                    </div>
                                </div>

                                <h3 className="text-2xl font-extrabold tracking-tight leading-tight mb-1">{selectedViewDoctor.name}</h3>
                                <p className="text-brand-100 font-bold uppercase tracking-[0.2em] text-[10px] mb-2">Medical Specialist</p>
                            </div>

                            <div className="p-6 space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-center">
                                    <div className="bg-slate-50 p-4 rounded-3xl border border-slate-200">
                                        <p className="text-[9px] text-slate-400 font-black uppercase mb-0.5 tracking-widest">Clinical Affiliation</p>
                                        <p className="font-bold text-slate-800 text-sm">{selectedViewDoctor.hospitalName || 'Independent Practice'}</p>
                                    </div>
                                    <div className="bg-slate-50 p-4 rounded-3xl border border-slate-200">
                                        <p className="text-[9px] text-slate-400 font-black uppercase mb-0.5 tracking-widest">Mobile Contact</p>
                                        <p className="font-bold text-slate-800 text-sm">{selectedViewDoctor.mobile || 'Confidential'}</p>
                                    </div>
                                    {selectedViewDoctor.address && (
                                        <div className="bg-slate-50 p-4 rounded-3xl border border-slate-200 sm:col-span-2">
                                            <p className="text-[9px] text-slate-400 font-black uppercase mb-0.5 tracking-widest">Professional Address</p>
                                            <p className="font-bold text-slate-800 text-sm">{selectedViewDoctor.address}</p>
                                        </div>
                                    )}
                                </div>

                                <div className="bg-brand-50/50 p-6 rounded-3xl border border-brand-100/50">
                                    <h4 className="text-[10px] font-black text-brand-600 uppercase mb-2 flex items-center gap-2 tracking-widest">
                                        <Activity size={14} /> Data Access Privacy
                                    </h4>
                                    <p className="text-slate-600 text-[13px] leading-relaxed">
                                        Connecting allows real-time data sharing. Revoke at any time.
                                    </p>
                                </div>

                                {searchStatuses[selectedViewDoctor.email] === 'accepted' ? (
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => {
                                                setIsDoctorModalOpen(false);
                                                openChat(selectedViewDoctor);
                                            }}
                                            className="flex-1 py-4 bg-brand-50 text-brand-600 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 border border-brand-100 hover:bg-brand-100 transition-all active:scale-95 text-xs"
                                        >
                                            <Bell size={16} /> Open Chat
                                        </button>
                                        <div className="flex-1 py-4 bg-green-50 text-green-600 rounded-2xl font-black text-center uppercase tracking-widest flex items-center justify-center gap-3 shadow-sm border border-green-100 text-xs">
                                            <Heart fill="currentColor" size={16} /> Connected
                                        </div>
                                    </div>
                                ) : searchStatuses[selectedViewDoctor.email] === 'pending' ? (
                                    <div className="py-4 bg-orange-50 text-orange-600 rounded-2xl font-black text-center uppercase tracking-widest shadow-sm border border-orange-100 text-xs">
                                        Request Pending
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => {
                                            handleSendFollowRequest(selectedViewDoctor.email);
                                            setIsDoctorModalOpen(false);
                                        }}
                                        className="btn-primary w-full py-4 text-base rounded-2xl flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 group"
                                    >
                                        <Activity size={20} className="group-hover:animate-pulse" /> Connect & Share
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Patient Details Modal (For Doctors) */}
            <AnimatePresence>
                {isPatientModalOpen && selectedPatient && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsPatientModalOpen(false)} className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" />
                        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative bg-white w-full max-w-4xl rounded-[3rem] overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh]">
                            <div className="absolute right-6 top-6 z-10">
                                <button onClick={() => setIsPatientModalOpen(false)} className="p-2 bg-white/80 backdrop-blur-sm hover:bg-white rounded-2xl shadow-sm transition-colors"><X size={24} /></button>
                            </div>

                            {/* Sidebar Info */}
                            <div className="w-full md:w-80 bg-slate-50 p-10 border-r border-slate-200 flex flex-col items-center text-center overflow-y-auto">
                                <div className="w-32 h-32 rounded-[2.5rem] bg-white p-1 shadow-2xl mb-6 flex-shrink-0">
                                    <div className="w-full h-full rounded-[2rem] bg-brand-50 flex items-center justify-center text-brand-600 text-5xl font-black overflow-hidden relative">
                                        {selectedPatient.photo ? <img src={selectedPatient.photo} alt={selectedPatient.name} className="w-full h-full object-cover" /> : (selectedPatient.name?.[0] || 'P')}
                                        <div className={`absolute bottom-2 right-2 w-6 h-6 rounded-full border-4 border-white ${getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).bg} animate-pulse shadow-sm`} />
                                    </div>
                                </div>
                                <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 mb-1">{selectedPatient.name}</h3>
                                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-6">Patient Profile</p>

                                <div className="w-full space-y-3">
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200 flex justify-between items-center text-sm shadow-sm">
                                        <span className="text-slate-400 font-bold uppercase text-[9px]">Age</span>
                                        <span className="text-slate-900 font-black">{selectedPatient.age} Years</span>
                                    </div>
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col items-start gap-1 text-sm shadow-sm text-left">
                                        <span className="text-slate-400 font-bold uppercase text-[9px]">Pregnancy Stage</span>
                                        <span className="text-slate-900 font-black capitalize">{selectedPatient.pregnancyType}</span>
                                    </div>
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col items-start gap-1 text-sm shadow-sm text-left">
                                        <span className="text-slate-400 font-bold uppercase text-[9px]">Contact</span>
                                        <span className="text-slate-900 font-black">{selectedPatient.mobile || 'Private'}</span>
                                    </div>
                                </div>

                                <div className="mt-auto pt-10 w-full text-left">
                                    <div className={`p-6 rounded-[2rem] border ${getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).bg} ${getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).border}`}>
                                        <p className={`${getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).color} font-black text-[10px] uppercase mb-1`}>Status</p>
                                        <p className="font-black text-slate-900">{getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).label}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Main Content */}
                            <div className="flex-1 p-10 overflow-y-auto space-y-10">
                                {/* Risk Assessment */}
                                <section>
                                    <div className={`p-8 rounded-[2.5rem] border relative overflow-hidden ${getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).bg} ${getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).border}`}>
                                        <div className="relative z-10">
                                            <h4 className="text-2xl font-black text-slate-900 mb-3 flex items-center gap-2">
                                                <AlertTriangle className={getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).color} /> Clinical Assessment
                                            </h4>
                                            <div className="text-slate-600 text-sm leading-relaxed mb-6 font-medium">
                                                {patientHealthData[selectedPatient.email]?.latestLog?.symptoms && (
                                                    <div className="mb-4 p-5 bg-white/50 backdrop-blur-sm rounded-3xl border border-white/50 shadow-sm text-slate-800">
                                                        <span className="font-black uppercase text-[10px] text-slate-400 block mb-1">Latest Reported Symptoms:</span>
                                                        <span className="italic">"{patientHealthData[selectedPatient.email].latestLog.symptoms}"</span>
                                                    </div>
                                                )}
                                                <p className="bg-white/30 p-4 rounded-2xl">
                                                    {getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).level === 'urgent' ?
                                                        "CRITICAL: Patient vitals are in the urgent clinical range. Immediate evaluation is required. Recommend direct contact with patient or emergency medical referral." :
                                                        getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).level === 'help' ?
                                                            "ATTENTION: Vitals are outside normal range. This patient requires a follow-up consultation in the next 24-48 hours." :
                                                            "STABLE: Patient vitals are currently within expected ranges. Retain continuous monitoring as scheduled."}
                                                </p>
                                            </div>
                                            <div className="flex gap-4">
                                                <button onClick={() => {
                                                    setIsPatientModalOpen(false);
                                                    openChat(selectedPatient);
                                                }} className="px-6 py-4 bg-brand-50 text-brand-600 rounded-2xl font-bold border border-brand-100 hover:bg-brand-100 transition-all flex items-center gap-2">
                                                    <Bell size={18} /> Chat
                                                </button>
                                                <button className={`flex-1 px-6 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 text-white shadow-lg transition-all active:scale-95 ${getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).level === 'urgent' ? 'bg-rose-600 hover:bg-rose-700' :
                                                    getRiskStatus(patientHealthData[selectedPatient.email]?.latestLog).level === 'help' ? 'bg-orange-500 hover:bg-orange-600' :
                                                        'bg-brand-600 hover:bg-brand-700'
                                                    }`}>
                                                    Take Clinical Action <ChevronRight size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                {/* Vital Stats */}
                                <section>
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                                        <Heart className="text-brand-600" size={16} /> Latest Recorded Vitals
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        {[
                                            { label: "Heart Rate", value: patientHealthData[selectedPatient.email]?.latestLog?.heartRate ? `${patientHealthData[selectedPatient.email].latestLog.heartRate} bpm` : '--', icon: Activity, color: "text-rose-500", bg: "bg-rose-50" },
                                            { label: "Blood Pressure", value: patientHealthData[selectedPatient.email]?.latestLog?.systolic ? `${patientHealthData[selectedPatient.email].latestLog.systolic}/${patientHealthData[selectedPatient.email].latestLog.diastolic}` : '--', icon: Heart, color: "text-brand-600", bg: "bg-brand-50" },
                                            { label: "Glucose", value: patientHealthData[selectedPatient.email]?.latestLog?.glucose ? `${patientHealthData[selectedPatient.email].latestLog.glucose} mg/dL` : '--', icon: Droplets, color: "text-blue-500", bg: "bg-blue-50" }
                                        ].map((stat, i) => (
                                            <div key={i} className="bg-slate-50/50 p-8 rounded-[2.5rem] border border-slate-200 flex flex-col items-center text-center shadow-sm">
                                                <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color} mb-4 shadow-sm`}>
                                                    <stat.icon size={24} />
                                                </div>
                                                <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-wider">{stat.label}</p>
                                                <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                {/* Historical Logs */}
                                <section>
                                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                                        <TrendingUp className="text-blue-500" size={16} /> Complete Health History
                                    </h4>
                                    {logs.length > 0 ? (
                                        <div className="space-y-4">
                                            {logs.map((log) => (
                                                <div key={log.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm hover:border-brand-100 transition-colors group/log">
                                                    <div className="flex justify-between items-center bg-slate-50 px-6 py-3 rounded-2xl border border-slate-200 mb-6">
                                                        <span className="text-[11px] font-black text-slate-800 uppercase tracking-tight">
                                                            {new Date(log.timestamp).toLocaleDateString(undefined, {
                                                                weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
                                                            })} at {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-[9px] font-black uppercase ${getRiskStatus(log).bg} ${getRiskStatus(log).color}`}>
                                                            <div className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                                                            {getRiskStatus(log).label}
                                                        </div>
                                                    </div>
                                                    <div className="grid grid-cols-3 gap-8 px-4 mb-6">
                                                        <div><p className="text-[9px] text-slate-400 uppercase font-black mb-1">Heart Rate</p><p className="text-lg font-black text-slate-900">{log.heartRate} <span className="text-[10px] text-slate-400">bpm</span></p></div>
                                                        <div><p className="text-[9px] text-slate-400 uppercase font-black mb-1">Blood Pressure</p><p className="text-lg font-black text-slate-900">{log.systolic}/{log.diastolic}</p></div>
                                                        <div><p className="text-[9px] text-slate-400 uppercase font-black mb-1">Glucose Level</p><p className="text-lg font-black text-slate-900">{log.glucose} <span className="text-[10px] text-slate-400">mg/dL</span></p></div>
                                                    </div>
                                                    {log.symptoms && (
                                                        <div className="px-6 py-4 bg-brand-50/20 rounded-2xl border border-brand-50/40">
                                                            <p className="text-[9px] text-brand-600 font-black uppercase mb-1 flex items-center gap-1">
                                                                <Activity size={10} /> Reported Symptoms
                                                            </p>
                                                            <p className="text-sm text-slate-700 italic leading-relaxed">"{log.symptoms}"</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="py-20 text-center text-slate-300 border-2 border-dashed border-slate-200 rounded-[3rem]">
                                            <Activity size={48} className="mx-auto mb-4 opacity-20" />
                                            <p className="font-bold text-lg">No clinical history records found.</p>
                                        </div>
                                    )}
                                </section>
                            </div>
                        </motion.div >
                    </div >
                )}
            </AnimatePresence >
            {/* Telemedicine Overlay components */}
            {/* AI Care Assistant — only shown for patients/guardians, not doctors */}
            {role !== 'doctor' && (
                <button
                    onClick={() => setIsAiAssistantOpen(true)}
                    className="fixed bottom-8 left-[18rem] z-40 hover:scale-110 active:scale-95 transition-all group flex items-center gap-3"
                >
                    <div className="relative">
                        <div className="bg-[#0F172A] p-4 rounded-full shadow-2xl border-2 border-teal-400/50 text-white group-hover:border-teal-400 transition-all">
                            <Sparkles size={24} />
                        </div>
                        <span className="absolute top-0 right-0 h-3 w-3 bg-rose-500 rounded-full border-2 border-white"></span>
                    </div>
                    <div className="text-left hidden md:block">
                        <p className="text-[10px] font-extrabold text-teal-600 uppercase tracking-widest">AI powered</p>
                        <p className="text-xs font-bold text-slate-900">Care Assistant</p>
                    </div>
                </button>
            )}

            <AnimatePresence>
                {isAiAssistantOpen && role !== 'doctor' && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-md bg-slate-900/60">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="bg-white w-full max-w-2xl h-[700px] rounded-[3.5rem] shadow-2xl flex flex-col overflow-hidden border-8 border-white"
                        >
                            {/* AI Header */}
                            <div className="p-8 bg-brand-600 text-white flex items-center justify-between shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-3xl" />
                                <div className="flex items-center gap-4 relative z-10">
                                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md">
                                        <Bot size={28} />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black tracking-tight">Momlytics AI</h3>
                                        {(!import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GEMINI_API_KEY === 'your_actual_api_key_here') && (
                                            <span className="text-[10px] bg-amber-400 text-amber-900 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter">Simulation Mode</span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 relative z-10">
                                    <button
                                        onClick={handleClearAiChat}
                                        className="p-3 hover:bg-white/10 rounded-2xl transition-colors"
                                        title="Clear History"
                                    >
                                        <Trash2 size={24} />
                                    </button>
                                    <button onClick={() => setIsAiAssistantOpen(false)} className="p-3 hover:bg-white/10 rounded-2xl transition-colors">
                                        <X size={28} />
                                    </button>
                                </div>
                            </div>

                            {/* AI Chat History */}
                            <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50">
                                {aiChatHistory.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center space-y-6 px-12">
                                        <div className="w-24 h-24 bg-brand-50 rounded-[2.5rem] flex items-center justify-center text-brand-600">
                                            <Sparkles size={48} />
                                        </div>
                                        <div>
                                            <h4 className="text-xl font-black text-slate-900 mb-2">How can I support you today?</h4>
                                            <p className="text-slate-500 leading-relaxed">
                                                I have access to your latest vitals and pregnancy stage. Ask me about nutrition, symptoms, or clarifying your latest health logs.
                                            </p>
                                        </div>
                                        <div className="grid grid-cols-1 gap-3 w-full max-w-sm">
                                            {[
                                                "Are my heart rate readings normal?",
                                                "Explain my latest BP session.",
                                                "Nutrition tips for this week?"
                                            ].map(q => (
                                                <button
                                                    key={q}
                                                    type="button"
                                                    onClick={() => setAiNewMessage(q)}
                                                    className="p-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 hover:border-brand-500 hover:text-brand-600 transition-all text-left"
                                                >
                                                    {q}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    aiChatHistory.map((msg, i) => (
                                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[85%] p-6 rounded-[2rem] text-sm leading-relaxed ${msg.role === 'user'
                                                ? 'bg-brand-600 text-white rounded-tr-none shadow-xl'
                                                : 'bg-white text-slate-800 rounded-tl-none border border-slate-200 shadow-sm'
                                                }`}>
                                                {msg.parts[0].text}
                                            </div>
                                        </div>
                                    ))
                                )}
                                {isAiLoading && (
                                    <div className="flex justify-start">
                                        <div className="bg-white p-6 rounded-[2rem] rounded-tl-none border border-slate-200 shadow-sm flex items-center gap-3">
                                            <div className="flex gap-1">
                                                <div className="w-2 h-2 bg-brand-600 rounded-full animate-bounce" />
                                                <div className="w-2 h-2 bg-brand-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                                                <div className="w-2 h-2 bg-brand-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                                            </div>
                                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Assistant is thinking...</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* AI Input */}
                            <form onSubmit={handleSendAiQuestion} className="p-8 bg-white border-t border-slate-200 flex gap-4">
                                <input
                                    type="text"
                                    placeholder="Ask anything about your health..."
                                    className="flex-1 bg-slate-50 border-none px-8 py-5 rounded-[2rem] text-lg focus:ring-4 focus:ring-brand-50 transition-all font-medium"
                                    value={aiNewMessage}
                                    onChange={e => setAiNewMessage(e.target.value)}
                                    disabled={isAiLoading}
                                />
                                <button
                                    type="submit"
                                    disabled={isAiLoading}
                                    className="p-5 bg-brand-600 text-white rounded-[2rem] shadow-xl hover:bg-brand-700 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    <ChevronRight size={32} />
                                </button>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Clinical Weekly Report Modal */}
            <AnimatePresence>
                {isReportModalOpen && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsReportModalOpen(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative bg-white w-full max-w-4xl max-h-[90vh] rounded-[3rem] overflow-hidden shadow-2xl flex flex-col border-4 border-white"
                        >
                            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div className="flex items-center gap-4">
                                    <div className="p-3 bg-teal-600 rounded-2xl text-white shadow-lg shadow-teal-600/20">
                                        <Download size={24} />
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-slate-900">Clinical Weekly Report</h3>
                                        <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">
                                            Registry ID: {role === 'patient' ? currentUser.email : selectedPatient?.email}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => window.print()}
                                        className="p-3 bg-slate-50 text-slate-500 rounded-2xl hover:bg-slate-100 transition-all border border-slate-200 shadow-sm flex items-center gap-2 font-bold text-xs"
                                        title="Print Clinical PDF"
                                    >
                                        <Activity size={16} /> Print
                                    </button>
                                    <button
                                        onClick={handleDownloadReport}
                                        className="p-3 bg-slate-50 text-slate-500 rounded-2xl hover:bg-slate-100 transition-all border border-slate-200 shadow-sm flex items-center gap-2 font-bold text-xs"
                                        title="Download as Document"
                                    >
                                        <Download size={16} /> Download
                                    </button>
                                    <div className="w-px h-10 bg-slate-200 mx-1" />
                                    <button onClick={() => setIsReportModalOpen(false)} className="p-3 bg-white border border-slate-200 text-slate-400 hover:text-slate-600 rounded-2xl shadow-sm transition-all"><X size={24} /></button>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto p-10 print:p-0">
                                <div className="prose prose-slate max-w-none print:shadow-none">
                                    <div className="whitespace-pre-wrap font-sans text-slate-700 leading-relaxed text-sm">
                                        {reportContent || "No clinical data available for this period."}
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 bg-teal-900 text-white flex items-center justify-between rounded-t-[2.5rem]">
                                <div className="flex items-center gap-3">
                                    <div className="p-2 bg-white/10 rounded-xl"><Sparkles size={20} className="text-teal-300" /></div>
                                    <p className="text-xs font-medium opacity-100 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                                        Saved to My Reports • Data as of {selectedReportTimestamp ? new Date(selectedReportTimestamp).toLocaleString() : new Date().toLocaleString()}
                                    </p>
                                </div>
                                <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Confidential Medical Document</p>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {isChatOpen && activeChatPartner && (
                    <div className="fixed bottom-6 right-6 z-[60] w-full max-w-md h-[650px] pointer-events-none">
                        <motion.div
                            initial={{ opacity: 0, y: 50, scale: 0.9, filter: 'blur(10px)' }}
                            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                            exit={{ opacity: 0, y: 50, scale: 0.9, filter: 'blur(10px)' }}
                            className="w-full h-full bg-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] rounded-[2.5rem] overflow-hidden flex flex-col pointer-events-auto border border-slate-100"
                        >
                            {/* Instagram Header */}
                            <div className="px-6 py-4 flex justify-between items-center border-b border-slate-50 shrink-0 bg-white">
                                <div className="flex items-center gap-4">
                                    <button onClick={() => setIsChatOpen(false)} className="md:hidden p-2 -ml-2 text-slate-900 hover:bg-slate-50 rounded-full transition-colors">
                                        <ChevronRight size={24} className="rotate-180" />
                                    </button>
                                    <div className="relative">
                                        <div className="w-11 h-11 rounded-full p-[2px] bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600">
                                            <div className="w-full h-full rounded-full bg-white p-[2px]">
                                                <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-slate-400 font-black overflow-hidden relative">
                                                    {activeChatPartner.photo ? <img src={activeChatPartner.photo} className="w-full h-full object-cover" /> : activeChatPartner?.name?.[0] || '?'}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-sm text-slate-900 leading-tight">{activeChatPartner.name}</h4>
                                        <p className="text-[10px] text-slate-400 font-bold">Active now</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => handleCallAction('audio')} className="p-2.5 text-slate-900 hover:bg-slate-50 rounded-full transition-colors"><Activity size={20} /></button>
                                    <button onClick={() => handleCallAction('video')} className="p-2.5 text-slate-900 hover:bg-slate-50 rounded-full transition-colors"><Camera size={20} /></button>
                                    <button
                                        onClick={handleDeleteClinicalChat}
                                        title="Delete Conversation"
                                        className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-full transition-colors"
                                    >
                                        <Trash2 size={20} />
                                    </button>
                                    <button onClick={() => setIsChatOpen(false)} className="hidden md:block p-2.5 text-slate-900 hover:bg-slate-50 rounded-full transition-colors"><X size={20} /></button>
                                </div>
                            </div>

                            {/* Messages Area - Instagram Style */}
                            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white scroll-smooth custom-scrollbar">
                                <div className="py-12 flex flex-col items-center text-center">
                                    <div className="w-24 h-24 rounded-full p-[3px] bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600 mb-4">
                                        <div className="w-full h-full rounded-full bg-white p-[3px]">
                                            <div className="w-full h-full rounded-full bg-slate-100 flex items-center justify-center text-slate-400 text-3xl font-black overflow-hidden relative">
                                                {activeChatPartner.photo ? <img src={activeChatPartner.photo} className="w-full h-full object-cover" /> : activeChatPartner?.name?.[0] || '?'}
                                            </div>
                                        </div>
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-900">{activeChatPartner.name}</h3>
                                    <p className="text-sm text-slate-500 mt-1">{activeChatPartner.role === 'doctor' ? activeChatPartner.hospitalName : `Registry ID: ${activeChatPartner.email}`}</p>
                                    <button className="mt-4 px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs rounded-lg transition-colors">View Profile</button>
                                </div>

                                {chatMessages.map((msg, idx) => {
                                    const isMine = msg.from === currentUser?.email;

                                    return (
                                        <div key={msg.id} className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                                            {!isMine && (
                                                <div className="w-7 h-7 rounded-full bg-slate-100 flex-shrink-0 flex items-center justify-center text-[10px] font-black overflow-hidden relative border border-slate-200">
                                                    {activeChatPartner.photo ? <img src={activeChatPartner.photo} className="w-full h-full object-cover" /> : activeChatPartner?.name?.[0] || '?'}
                                                </div>
                                            )}
                                            <div className={`max-w-[75%] group relative`}>
                                                <div className={`rounded-[1.5rem] text-sm leading-relaxed transition-all ${isMine
                                                    ? 'bg-brand-600 text-white rounded-br-[0.3rem]'
                                                    : 'bg-slate-100 text-slate-900 rounded-bl-[0.3rem]'
                                                    } ${msg.type === 'image' || msg.type === 'voice' ? 'p-1 overflow-hidden' : 'px-4 py-2.5'}`}>
                                                    {msg.type === 'image' ? (
                                                        <img src={msg.text} className="max-w-full rounded-[1.2rem] block" alt="Shared photo" />
                                                    ) : msg.type === 'voice' ? (
                                                        <div className="flex items-center gap-3 p-2 min-w-[200px]">
                                                            <button
                                                                onClick={(e) => {
                                                                    const audio = e.currentTarget.nextElementSibling;
                                                                    if (audio.paused) {
                                                                        audio.play();
                                                                    } else {
                                                                        audio.pause();
                                                                    }
                                                                }}
                                                                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isMine ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-brand-600 hover:bg-brand-700 text-white shadow-md'}`}
                                                            >
                                                                <Play size={18} fill="currentColor" />
                                                            </button>
                                                            <audio src={msg.text} className="hidden" onPlay={(e) => {
                                                                e.target.previousElementSibling.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
                                                            }} onPause={(e) => {
                                                                e.target.previousElementSibling.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="currentColor" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
                                                            }} onEnded={(e) => {
                                                                e.target.previousElementSibling.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" fill="currentColor" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
                                                            }} />
                                                            <div className="flex-1 space-y-1">
                                                                <div className="h-1.5 w-full bg-slate-200/30 rounded-full overflow-hidden">
                                                                    <div className={`h-full animate-pulse ${isMine ? 'bg-white' : 'bg-brand-500'}`} style={{ width: '40%' }}></div>
                                                                </div>
                                                                <p className={`text-[9px] font-bold ${isMine ? 'text-white/70' : 'text-slate-400'}`}>Voice Message</p>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        msg.text
                                                    )}
                                                </div>
                                                <p className={`text-[9px] mt-1 font-bold text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity absolute ${isMine ? 'right-2' : 'left-2'} top-full`}>
                                                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Instagram Input */}
                            <div className="p-4 bg-white border-t border-slate-50 shrink-0">
                                <form onSubmit={handleSendMessage} className="flex items-center gap-3 bg-white border border-slate-200 rounded-full px-5 py-2 group focus-within:ring-2 focus-within:ring-brand-500/20 transition-all">
                                    <div className="flex items-center gap-2 text-slate-400">
                                        <label className="hover:text-brand-600 transition-colors cursor-pointer">
                                            <Image size={20} />
                                            <input type="file" className="hidden" accept="image/*" onChange={handleChatImageUpload} />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={isRecording ? stopRecording : startRecording}
                                            className={`transition-all ${isRecording ? 'text-rose-500 animate-pulse' : 'hover:text-brand-600 text-slate-400'}`}
                                        >
                                            <Mic size={20} />
                                        </button>
                                        <button type="button" className="hover:text-brand-600 transition-colors"><Activity size={20} /></button>
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Message..."
                                        className="flex-1 bg-transparent border-none py-2 text-sm focus:ring-0 placeholder:text-slate-400"
                                        value={newMessage}
                                        onChange={e => setNewMessage(e.target.value)}
                                    />
                                    <button
                                        type="submit"
                                        disabled={!newMessage.trim()}
                                        className={`font-bold text-sm transition-all ${newMessage.trim() ? 'text-brand-600 scale-100' : 'text-brand-300 scale-95 cursor-default'}`}
                                    >
                                        Send
                                    </button>
                                </form>
                            </div>
                        </motion.div>
                    </div>
                )}

                {
                    incomingCall && (
                        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-md bg-slate-900/60">
                            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white w-full max-w-sm rounded-[3rem] p-10 text-center shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-brand-500 animate-[loading_2s_infinite]" />
                                <div className="w-24 h-24 rounded-[2rem] bg-brand-50 mx-auto mb-6 flex items-center justify-center relative">
                                    <div className="absolute inset-0 rounded-[2rem] border-4 border-brand-500 animate-ping opacity-20" />
                                    <Activity className="text-brand-600" size={40} />
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 mb-2">Doctor Calling...</h3>
                                <p className="text-slate-500 font-bold text-xs uppercase tracking-widest mb-10">Incoming {incomingCall.callType} call</p>

                                <div className="flex gap-4">
                                    <button onClick={async () => {
                                        await storage.updateMessageStatus(incomingCall.id, 'declined');
                                        setIncomingCall(null);
                                    }} className="flex-1 py-4 bg-rose-50 text-rose-600 rounded-2xl font-bold flex items-center justify-center gap-2 border border-rose-100 hover:bg-rose-100 transition-colors">
                                        <X size={20} /> Decline
                                    </button>
                                    <button onClick={acceptCall} className="flex-1 py-4 bg-brand-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl hover:bg-brand-700 active:scale-95 transition-all">
                                        <Heart size={20} fill="white" /> Accept
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    )
                }

                {
                    isCalling && (
                        <div className="fixed inset-0 z-[100] bg-slate-950 flex flex-col items-center justify-between p-12 text-white">
                            <div className="text-center space-y-4">
                                <div className="w-32 h-32 rounded-[3.5rem] bg-white/10 p-1 mx-auto backdrop-blur-xl">
                                    <div className="w-full h-full rounded-[3rem] bg-brand-600 flex items-center justify-center text-5xl font-black">
                                        {activeChatPartner?.name?.[0] || '?'}
                                    </div>
                                </div>
                                <h3 className="text-3xl font-black">{activeChatPartner?.name}</h3>
                                <p className="text-brand-400 font-black uppercase text-xs tracking-[0.3em]">{callStatus === 'ringing' ? 'Ringing...' : '04:12'}</p>
                            </div>

                            {callType === 'video' && (
                                <div className="absolute inset-0 z-[-1] opacity-40">
                                    <div className="w-full h-full bg-gradient-to-br from-brand-900 to-slate-900" />
                                    <div className="absolute bottom-10 right-10 w-48 h-72 bg-slate-800 rounded-3xl border-2 border-white/20 shadow-2xl flex items-center justify-center">
                                        <User className="text-white/20" size={48} />
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center gap-8 bg-white/10 backdrop-blur-2xl p-6 rounded-[3rem] border border-white/10 shadow-2xl">
                                <button className="p-5 bg-white/10 hover:bg-white/20 rounded-full transition-all active:scale-90"><Settings size={28} /></button>
                                <button className="p-5 bg-white/10 hover:bg-white/20 rounded-full transition-all active:scale-90"><Activity size={28} /></button>
                                <button onClick={endCall} className="p-8 bg-rose-600 hover:bg-rose-700 rounded-full shadow-2xl shadow-rose-900/40 transition-all active:scale-90 scale-110">
                                    <X size={32} />
                                </button>
                                <button className="p-5 bg-white/10 hover:bg-white/20 rounded-full transition-all active:scale-90"><Camera size={28} /></button>
                                <button className="p-5 bg-white/10 hover:bg-white/20 rounded-full transition-all active:scale-90"><LogOut size={28} /></button>
                            </div>
                        </div>
                    )
                }
                {/* Simulation Log Overlay */}
                {showSimLogs && simMessages.length > 0 && (
                    <motion.div
                        initial={{ y: 100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="fixed bottom-6 right-6 w-80 max-h-[400px] z-50 flex flex-col"
                    >
                        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-[2rem] shadow-2xl overflow-hidden flex flex-col">
                            <div className="p-4 bg-slate-800/50 border-b border-slate-700 flex justify-between items-center">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
                                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Simulation Logs</span>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setSimMessages([])}
                                        className="text-slate-500 hover:text-white transition-colors p-1"
                                        title="Clear Logs"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                    <button
                                        onClick={() => setShowSimLogs(false)}
                                        className="text-slate-500 hover:text-white transition-colors p-1"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar min-h-[100px]">
                                <AnimatePresence initial={false}>
                                    {simMessages.map((msg) => (
                                        <motion.div
                                            key={msg.id}
                                            initial={{ x: 20, opacity: 0 }}
                                            animate={{ x: 0, opacity: 1 }}
                                            exit={{ opacity: 0, scale: 0.95 }}
                                            className="bg-slate-800/50 border border-slate-700/50 p-3 rounded-2xl relative group"
                                        >
                                            <div className="flex justify-between items-start mb-1">
                                                <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full ${msg.type === 'WhatsApp' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                                    {msg.type}
                                                </span>
                                                <span className="text-[8px] text-slate-500 font-bold">
                                                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                                </span>
                                            </div>
                                            <p className="text-[10px] text-slate-400 font-bold mb-1">To: {msg.to}</p>
                                            <p className="text-[11px] text-slate-200 leading-relaxed italic">"{msg.message}"</p>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>

                            <div className="p-3 bg-slate-800/30 text-center">
                                <p className="text-[9px] text-slate-500 font-medium">
                                    Simulating outgoing clinical alerts in real-time.
                                </p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence >
        </div >
    );
};

export default Dashboard;
