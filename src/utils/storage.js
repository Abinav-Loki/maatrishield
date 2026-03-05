// Storage utility for Pregnancy Risk Detector PWA - Supabase Implementation
import { supabase } from './supabase';
import { db } from './db';

const mapping = {
    logToSupabase: (log) => {
        const parseValue = (val) => {
            const parsed = parseInt(val);
            return isNaN(parsed) ? null : parsed;
        };
        return {
            heart_rate: parseValue(log.heartRate),
            systolic: parseValue(log.systolic),
            diastolic: parseValue(log.diastolic),
            glucose_fasting: parseValue(log.glucose),
            notes: log.symptoms || '',
            risk_level: log.riskLevel || 'normal',
            timestamp: log.timestamp || new Date().toISOString()
        };
    },
    logFromSupabase: (dbLog) => ({
        ...dbLog,
        heartRate: dbLog.heart_rate,
        glucose: dbLog.glucose_fasting,
        riskLevel: dbLog.risk_level,
        symptoms: dbLog.notes || dbLog.symptoms // Fallback for old data if any
    }),
    profileToSupabase: (profile) => {
        const dbProfile = {
            name: profile.name,
            age: profile.age ? parseInt(profile.age) : null,
            mobile: profile.mobile,
            emergency_contact: profile.emergencyContact,
            medicine_times: profile.medicineTimes,
            address: profile.address,
            photo: profile.photo,
            hospital_name: profile.hospitalName,
            pregnancy_type: profile.pregnancyType,
            // NOTE: Do NOT include email or role in update payloads.
            // email has a UNIQUE constraint and causes conflicts.
            // role should not be changed via profile settings.
        };
        // Remove undefined/null keys to avoid Supabase errors
        return Object.fromEntries(Object.entries(dbProfile).filter(([_, v]) => v !== undefined && v !== null));
    },
    profileFromSupabase: (dbProfile) => {
        if (!dbProfile) return null;
        return {
            ...dbProfile,
            hospitalName: dbProfile.hospital_name,
            pregnancyType: dbProfile.pregnancy_type,
            emergencyContact: dbProfile.emergency_contact,
            medicineTimes: dbProfile.medicine_times
        };
    }
};

const storage = {
    // --- User Auth ---
    getUsers: async () => {
        const { data, error } = await supabase
            .from('profiles')
            .select('*');
        if (error) console.error('Error fetching users:', error);
        return (data || []).map(mapping.profileFromSupabase);
    },

    updateProfile: async (email, updates) => {
        const dbUpdates = mapping.profileToSupabase(updates);

        // Get the auth user to obtain UUID (needed for RLS: auth.uid() = id)
        const { data: { user: authUser } } = await supabase.auth.getUser();

        let query = supabase.from('profiles').update(dbUpdates).select().single();

        if (authUser) {
            // Use UUID for matching — satisfies RLS policy "auth.uid() = id"
            query = supabase.from('profiles').update(dbUpdates).eq('id', authUser.id).select().single();
        } else {
            // Fallback: update by email (less secure, may fail with strict RLS)
            query = supabase.from('profiles').update(dbUpdates).eq('email', email.toLowerCase()).select().single();
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error updating profile:', error);
            // Graceful fallback: return local state update so UI doesn't break
            return { ...dbUpdates, email, hospitalName: dbUpdates.hospital_name, emergencyContact: dbUpdates.emergency_contact, medicineTimes: dbUpdates.medicine_times };
        }
        return mapping.profileFromSupabase(data);
    },

    saveUser: async (user) => {
        const { email, password, ...profileInfo } = user;

        // 1. Sign up user in Auth
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: email.toLowerCase(),
            password
        });

        if (authError) {
            console.error('Auth signup error:', authError);
            throw authError;
        }

        if (!authData.user) {
            throw new Error('Signup failed - no user returned.');
        }

        // 2. Insert into profiles with the auth user ID
        const dbUser = mapping.profileToSupabase({ ...profileInfo, email: email.toLowerCase() });
        const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .insert([{
                id: authData.user.id,
                ...dbUser
            }])
            .select()
            .single();

        if (profileError) {
            console.error('Profile insertion error:', profileError);
            throw profileError;
        }

        return mapping.profileFromSupabase(profileData);
    },

    verifyUser: async (email, password) => {
        // 1. Sign in via Auth
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
            email: email.toLowerCase(),
            password
        });

        if (authError) {
            console.error('Auth signin error:', authError);
            return null;
        }

        // 2. Fetch profile data
        const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', authData.user.id)
            .single();

        if (profileError) {
            console.error('Error fetching profile:', profileError);
            return null;
        }

        return mapping.profileFromSupabase(profileData);
    },

    // --- Patient Data ---
    getPatientData: async (email) => {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('email', email.toLowerCase())
            .eq('role', 'patient')
            .single();
        if (error) return null;
        return mapping.profileFromSupabase(data);
    },

    // --- Health Logs ---
    getLogs: async (email) => {
        const { data, error } = await supabase
            .from('health_logs')
            .select('*')
            .eq('user_email', email)
            .order('timestamp', { ascending: false });
        if (error) {
            console.error('Error fetching logs:', error);
            return [];
        }
        return (data || []).map(mapping.logFromSupabase);
    },

    saveLog: async (email, log) => {
        console.log(`[Storage] Saving log for ${email}`, log);

        const timestamp = log.timestamp || new Date().toISOString();
        const localLog = {
            user_email: email.toLowerCase(),
            timestamp: timestamp,
            data: log, // Original log object
            synced: 0
        };

        // 1. Save to Local IndexedDB
        const id = await db.vitals.add(localLog);
        console.log('[Storage] Saved log to local DB with ID:', id);

        // 2. Try to sync to Supabase if online
        if (navigator.onLine) {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    const dbLog = mapping.logToSupabase(log);
                    const { error } = await supabase
                        .from('health_logs')
                        .insert([{
                            ...dbLog,
                            user_email: email.toLowerCase(),
                            user_id: user.id
                        }]);

                    if (!error) {
                        await db.vitals.update(id, { synced: 1 });
                        console.log('[Storage] Synced log to Supabase');
                    }
                }
            } catch (syncError) {
                console.warn('[Storage] Background sync failed, will retry later:', syncError);
            }
        }

        return mapping.logFromSupabase({ ...mapping.logToSupabase(log), id });
    },

    getLatestVitals: async (email) => {
        const logs = await storage.getLogs(email);
        return logs.length > 0 ? logs[0] : null;
    },

    // --- Doctor Data ---
    searchDoctors: async (query) => {
        if (!query) return [];
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('role', 'doctor')
            .or(`name.ilike.%${query}%,hospital_name.ilike.%${query}%,mobile.ilike.%${query}%`);
        if (error) {
            console.error('Error searching doctors:', error);
            return [];
        }
        return (data || []).map(mapping.profileFromSupabase);
    },

    // --- Connections (Follow System) ---
    getConnections: async () => {
        const { data, error } = await supabase
            .from('connections')
            .select('*');
        if (error) {
            console.error('Error fetching connections:', error);
            return [];
        }
        return data || [];
    },

    sendConnectionRequest: async (fromEmail, toEmail) => {
        console.log(`[Storage] Sending connection request from ${fromEmail} to ${toEmail}`);
        // 1. Get current logged in user ID
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            console.error('[Storage] No authenticated user found for request');
            return false;
        }

        // 2. Resolve recipient's user ID from profiles
        const { data: recipient } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', toEmail.toLowerCase())
            .maybeSingle();
        console.log(`[Storage] Resolved recipient ID: ${recipient?.id || 'null'}`);

        // 3. Check for existing connection
        const { data: existing } = await supabase
            .from('connections')
            .select('id')
            .eq('from_email', fromEmail.toLowerCase())
            .eq('to_email', toEmail.toLowerCase())
            .maybeSingle();

        if (existing) {
            console.log('[Storage] Connection request already exists');
            return true;
        }

        // 4. Insert with IDs and Emails
        const { error } = await supabase
            .from('connections')
            .insert([{
                from_user_id: user.id,
                to_user_id: recipient?.id,
                from_email: fromEmail.toLowerCase(),
                to_email: toEmail.toLowerCase(),
                status: 'pending'
            }]);
        if (error) {
            console.error('[Storage] Error sending connection request:', error);
            return false;
        }
        console.log('[Storage] Connection request sent successfully');
        return true;
    },

    getPendingRequests: async (email) => {
        console.log(`[Storage] Fetching pending requests for: ${email}`);
        const { data: { user } } = await supabase.auth.getUser();
        const activeEmail = (user?.email || email).toLowerCase();

        let query = supabase
            .from('connections')
            .select('*')
            .eq('status', 'pending');

        if (user?.id) {
            query = query.or(`to_email.eq.${activeEmail},to_user_id.eq.${user.id}`);
        } else {
            query = query.eq('to_email', activeEmail);
        }

        const { data, error } = await query;

        if (error) {
            console.error('[Storage] Error fetching pending requests:', error);
            return [];
        }
        console.log(`[Storage] Found ${data?.length || 0} pending requests for ${activeEmail}`);
        return data || [];
    },

    handleConnectionRequest: async (requestId, status) => {
        const { error } = await supabase
            .from('connections')
            .update({ status })
            .eq('id', requestId);
        if (error) console.error('Error handling request:', error);
        return true;
    },

    getConnectionStatus: async (fromEmail, toEmail) => {
        const f = fromEmail.toLowerCase();
        const t = toEmail.toLowerCase();
        const { data, error } = await supabase
            .from('connections')
            .select('status')
            .or(`and(from_email.eq.${f},to_email.eq.${t}),and(from_email.eq.${t},to_email.eq.${f})`)
            .maybeSingle();
        if (error && error.code !== 'PGRST116') console.error('Error fetching connection status:', error);
        return data ? data.status : null;
    },

    removeConnection: async (email1, email2) => {
        const { error } = await supabase
            .from('connections')
            .delete()
            .or(`and(from_email.eq.${email1},to_email.eq.${email2}),and(from_email.eq.${email2},to_email.eq.${email1})`);
        if (error) console.error('Error removing connection:', error);
        return true;
    },

    getAuthorizedPatients: async (doctorEmail) => {
        const { data: connections, error: connError } = await supabase
            .from('connections')
            .select('from_email')
            .eq('to_email', doctorEmail)
            .eq('status', 'accepted');

        if (connError || !connections) return [];
        const emails = connections.map(c => c.from_email);

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .in('email', emails);
        if (error) console.error('Error fetching authorized patients:', error);
        return (data || []).map(mapping.profileFromSupabase);
    },

    getConnectedDoctors: async (patientEmail) => {
        const { data: connections, error: connError } = await supabase
            .from('connections')
            .select('to_email')
            .eq('from_email', patientEmail)
            .eq('status', 'accepted');

        if (connError || !connections) return [];
        const emails = connections.map(c => c.to_email);

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .in('email', emails);
        if (error) console.error('Error fetching connected doctors:', error);
        return (data || []).map(mapping.profileFromSupabase);
    },

    getPatientByEmail: async (email) => {
        return await storage.getPatientData(email);
    },

    // --- Telemedicine & Chat ---
    getMessages: async (email1, email2) => {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .or(`and(from_email.eq.${email1},to_email.eq.${email2}),and(from_email.eq.${email2},to_email.eq.${email1})`)
            .order('timestamp', { ascending: true });
        if (error) {
            console.error('Error fetching messages:', error);
            return [];
        }
        return data || [];
    },

    saveMessage: async (msg) => {
        const timestamp = new Date().toISOString();
        const localMsg = {
            from_email: msg.from,
            to_email: msg.to,
            text: msg.text,
            type: msg.type || 'text',
            status: msg.status || 'sent',
            timestamp,
            synced: 0
        };

        // 1. Save to local DB
        const id = await db.messages.add(localMsg);

        // 2. Try to sync
        if (navigator.onLine) {
            try {
                const { error } = await supabase
                    .from('messages')
                    .insert([{
                        from_email: msg.from,
                        to_email: msg.to,
                        text: msg.text,
                        type: msg.type || 'text',
                        status: msg.status || 'sent',
                        timestamp
                    }]);

                if (!error) {
                    await db.messages.update(id, { synced: 1 });
                }
            } catch (e) {
                console.warn('[Storage] Message sync failed:', e);
            }
        }

        return { ...localMsg, id };
    },

    sendCallRequest: async (from, to, type) => {
        return await storage.saveMessage({
            from,
            to,
            text: `📞 Requested a ${type} call`,
            type: 'call_request',
            status: 'pending'
        });
    },

    updateMessageStatus: async (messageId, status) => {
        const { error } = await supabase
            .from('messages')
            .update({ status })
            .eq('id', messageId);
        if (error) console.error('Error updating message status:', error);
        return true;
    },

    clearMessages: async (email1, email2) => {
        const { error } = await supabase
            .from('messages')
            .delete()
            .or(`and(from_email.eq.${email1},to_email.eq.${email2}),and(from_email.eq.${email2},to_email.eq.${email1})`);
        if (error) console.error('Error clearing messages:', error);
        return true;
    },

    // --- AI History Persistence ---
    getAiHistory: async (email) => {
        const { data, error } = await supabase
            .from('ai_history')
            .select('history')
            .eq('user_email', email)
            .maybeSingle();
        if (error && error.code !== 'PGRST116') console.error('Error fetching AI history:', error);
        return data ? data.history : [];
    },

    saveAiHistory: async (email, history) => {
        const updatedAt = new Date().toISOString();

        // 1. Save to local
        await db.ai_chat.put({
            user_email: email.toLowerCase(),
            history,
            updatedAt,
            synced: 0
        });

        // 2. Try sync
        if (navigator.onLine) {
            try {
                const { data: existing } = await supabase
                    .from('ai_history')
                    .select('id')
                    .eq('user_email', email.toLowerCase())
                    .maybeSingle();

                const dbData = { history, updated_at: updatedAt };
                let res;
                if (existing) {
                    res = await supabase
                        .from('ai_history')
                        .update(dbData)
                        .eq('id', existing.id);
                } else {
                    res = await supabase
                        .from('ai_history')
                        .insert([{ user_email: email.toLowerCase(), ...dbData }]);
                }

                if (!res.error) {
                    await db.ai_chat.update(email.toLowerCase(), { synced: 1 });
                }
            } catch (e) {
                console.warn('[Storage] AI History sync failed:', e);
            }
        }
        return true;
    },

    // --- Background Sync ---
    syncOfflineData: async () => {
        if (!navigator.onLine) return;
        console.log('[Storage] Starting background sync...');

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // 1. Sync Vitals
        const pendingVitals = await db.vitals.where('synced').equals(0).toArray();
        for (const item of pendingVitals) {
            const dbLog = mapping.logToSupabase(item.data);
            const { error } = await supabase
                .from('health_logs')
                .insert([{
                    ...dbLog,
                    user_email: item.user_email,
                    user_id: user.id,
                    timestamp: item.timestamp
                }]);
            if (!error) await db.vitals.update(item.id, { synced: 1 });
        }

        // 2. Sync Messages
        const pendingMessages = await db.messages.where('synced').equals(0).toArray();
        for (const msg of pendingMessages) {
            const { error } = await supabase
                .from('messages')
                .insert([{
                    from_email: msg.from_email,
                    to_email: msg.to_email,
                    text: msg.text,
                    type: msg.type,
                    status: msg.status,
                    timestamp: msg.timestamp
                }]);
            if (!error) await db.messages.update(msg.id, { synced: 1 });
        }

        // 3. Sync AI Chat
        const pendingAiChat = await db.ai_chat.where('synced').equals(0).toArray();
        for (const chat of pendingAiChat) {
            const { data: existing } = await supabase
                .from('ai_history')
                .select('id')
                .eq('user_email', chat.user_email)
                .maybeSingle();

            const dbData = { history: chat.history, updated_at: chat.updatedAt };
            let res;
            if (existing) {
                res = await supabase.from('ai_history').update(dbData).eq('id', existing.id);
            } else {
                res = await supabase.from('ai_history').insert([{ user_email: chat.user_email, ...dbData }]);
            }
            if (!res.error) await db.ai_chat.update(chat.user_email, { synced: 1 });
        }

        // 4. Sync Clinical Reports
        const pendingReports = await db.clinical_reports.where('synced').equals(0).toArray();
        for (const report of pendingReports) {
            const { error } = await supabase
                .from('clinical_reports')
                .insert([{
                    patient_email: report.patient_email,
                    content: report.content,
                    timestamp: report.timestamp
                }]);
            if (!error) await db.clinical_reports.update(report.id, { synced: 1 });
        }

        console.log('[Storage] Background sync completed.');
    },

    // --- Clinical Reports ---
    saveClinicalReport: async (patientEmail, reportData) => {
        const timestamp = new Date().toISOString();

        // Always save to local DB first
        const localId = await db.clinical_reports.add({
            patient_email: patientEmail,
            content: reportData,
            timestamp,
            synced: 0
        });

        const { data, error } = await supabase
            .from('clinical_reports')
            .insert([{
                patient_email: patientEmail,
                content: reportData,
                timestamp
            }])
            .select()
            .single();

        if (!error && data) {
            await db.clinical_reports.update(localId, { synced: 1 });
            return data;
        }

        if (error) console.error('Error saving clinical report to cloud:', error);

        // Return a mock object if cloud save fails so UI continues to work
        return { id: localId, patient_email: patientEmail, content: reportData, timestamp };
    },

    getClinicalReports: async (patientEmail) => {
        // Fetch from local DB
        const localReports = await db.clinical_reports
            .where('patient_email')
            .equals(patientEmail)
            .toArray();

        // Fetch from Supabase
        const { data: remoteReports, error } = await supabase
            .from('clinical_reports')
            .select('*')
            .eq('patient_email', patientEmail)
            .order('timestamp', { ascending: false });

        if (error) {
            console.error('Error fetching clinical reports from cloud:', error);
            // Return local reports if cloud fails
            return localReports.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        }

        // Merge and de-duplicate by timestamp/content if necessary
        // For simplicity, we trust the cloud as source of truth but include unsynced local ones
        const unsyncedLocal = localReports.filter(lr => lr.synced === 0);

        const merged = [...unsyncedLocal, ...(remoteReports || [])];
        return merged.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    },

    // --- Notifications ---
    getNotifications: async (email) => {
        return await db.notifications
            .where('user_email')
            .equals(email)
            .reverse()
            .sortBy('timestamp');
    },

    addNotification: async (email, type, message) => {
        return await db.notifications.add({
            user_email: email,
            type,
            message,
            timestamp: new Date().toISOString(),
            read: 0
        });
    },

    markNotificationsAsRead: async (email) => {
        return await db.notifications
            .where('user_email')
            .equals(email)
            .modify({ read: 1 });
    },

    deleteReadNotifications: async (email) => {
        return await db.notifications
            .where('user_email')
            .equals(email)
            .filter(n => n.read === 1 || n.read === true)
            .delete();
    },

    clearAllNotifications: async (email) => {
        return await db.notifications
            .where('user_email')
            .equals(email)
            .delete();
    },

    getLastWaterReminder: async (email) => {
        const waterNotes = await db.notifications
            .where('user_email')
            .equals(email)
            .filter(n => n.type === 'water')
            .reverse()
            .sortBy('timestamp');
        return waterNotes[0] || null;
    },

    addSOS: async (senderEmail, senderName) => {
        // Broadcast SOS to all connected partners
        const connections = await db.connections
            .where('p_email').equals(senderEmail)
            .or('d_email').equals(senderEmail)
            .toArray();

        const targets = connections.map(c => c.p_email === senderEmail ? c.d_email : c.p_email);

        for (const targetEmail of [...new Set(targets)]) {
            await db.notifications.add({
                user_email: targetEmail,
                type: 'SOS',
                message: `EMERGENCY SOS: ${senderName} (${senderEmail}) is requesting immediate help!`,
                timestamp: Date.now(),
                read: 0
            });
        }

        // Also add to the sender's own notifications for log
        return await db.notifications.add({
            user_email: senderEmail,
            type: 'SOS',
            message: `Emergency SOS sent to your clinical team. Help is on the way.`,
            timestamp: Date.now(),
            read: 0
        });
    }
};

export default storage;
