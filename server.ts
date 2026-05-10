
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import webpush from "web-push";
import * as firebaseAdmin from "firebase-admin";
import fs from "fs";

import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Supabase Client for backend use
const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
// Prefer Service Role Key for server-side to bypass RLS, fallback to Anon Key
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || "";
const supabase = createClient(supabaseUrl, supabaseKey);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json());

  // Configure Web Push
  const publicVapidKey = process.env.VITE_VAPID_PUBLIC_KEY;
  const privateVapidKey = process.env.VAPID_PRIVATE_KEY;

  if (publicVapidKey && privateVapidKey) {
    webpush.setVapidDetails(
      "mailto:your-email@example.com",
      publicVapidKey,
      privateVapidKey
    );
  }

  // Configure Firebase Native Push
  if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY && !firebaseAdmin.apps.length) {
    try {
      const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
      firebaseAdmin.initializeApp({
        credential: firebaseAdmin.credential.cert(serviceAccount)
      });
      console.log('[Firebase] Admin SDK initialized for Native Push.');
    } catch (err) {
      console.error('[Firebase] Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', err);
    }
  }

  // Unified Notification Dispatcher
  async function dispatchNotification(subData: any, payloadObj: any) {
    if (subData.type === 'native' && subData.token) {
      if (!firebaseAdmin.apps.length) throw new Error('Firebase Admin not initialized');
      return firebaseAdmin.messaging().send({
        token: subData.token,
        notification: {
          title: payloadObj.title,
          body: payloadObj.body
        }
      });
    } else {
      return webpush.sendNotification(subData, JSON.stringify(payloadObj));
    }
  }

  // API Routes
  app.get("/api/debug/push-config", (req, res) => {
    res.json({
      hasPublicKey: !!process.env.VITE_VAPID_PUBLIC_KEY,
      hasPrivateKey: !!process.env.VAPID_PRIVATE_KEY,
      publicKeyStart: (process.env.VITE_VAPID_PUBLIC_KEY || "").substring(0, 10),
    });
  });

  const schedulerLogs: string[] = [];
  function addSchedulerLog(msg: string) {
    const timestamp = new Date().toISOString();
    schedulerLogs.unshift(`[${timestamp}] ${msg}`);
    if (schedulerLogs.length > 50) schedulerLogs.pop();
    console.log(`[Scheduler] ${msg}`);
  }

  app.get("/api/debug/reminders", async (req, res) => {
    try {
      const { data: collaborators, error: collabError } = await supabase
        .from('habit_collaborators')
        .select('*, habits(name)');

      const { data: subscriptions, error: subError } = await supabase
        .from('push_subscriptions')
        .select('*');

      res.json({
        time: new Date().toISOString(),
        usingServiceRole: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
        collabCount: collaborators?.length || 0,
        subCount: subscriptions?.length || 0,
        collabError,
        subError,
        schedulerLogs,
        sampleCollab: collaborators?.[0] ? {
          id: collaborators[0].id,
          task_reminders: collaborators[0].task_reminders,
          hasReminders: !!collaborators[0].task_reminders
        } : null,
        sampleSub: subscriptions?.[0] ? {
          user_id: subscriptions[0].user_id,
          hasTimezone: !!subscriptions[0].timezone
        } : null
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/subscribe", async (req, res) => {
    const { subscription, userId, timezone, platform } = req.body;
    if (!subscription || !userId) {
      return res.status(400).json({ error: "Missing subscription or userId" });
    }

    const isNative = platform === 'native';
    const subToSave = isNative ? { type: 'native', token: subscription } : subscription;
    const endpointKey = isNative ? subscription : subscription.endpoint;

    try {
      // Storage: Use Supabase to persist subscriptions
      const { error } = await supabase
        .from('push_subscriptions')
        .upsert({
          user_id: userId,
          endpoint: endpointKey,
          subscription: subToSave,
          timezone: timezone || 'UTC',
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id, endpoint'
        });

      if (error) {
        console.error("[API] Supabase upsert error detail:", error);
        return res.status(500).json({
          error: "Storage error",
          detail: error.message,
          code: error.code,
          hint: error.hint
        });
      }
      res.status(201).json({ success: true });
    } catch (err: any) {
      console.error("Failed to save subscription to Supabase:", err);
      res.status(500).json({ error: "Storage error", message: err.message });
    }
  });

  // Background Job for Task Reminders
  async function checkTaskReminders() {
    try {
      const now = new Date();
      addSchedulerLog("Running reminder check...");

      // Fetch all collaborators with reminders
      const { data: collaborators, error: collabError } = await supabase
        .from('habit_collaborators')
        .select('*, habits(name)');

      if (collabError) {
        addSchedulerLog(`Error fetching collaborators: ${collabError.message}`);
        return;
      }

      if (!collaborators || collaborators.length === 0) {
        addSchedulerLog("No collaborators found.");
        return;
      }

      // Fetch all subscriptions to get timezones
      const { data: subscriptions, error: subError } = await supabase
        .from('push_subscriptions')
        .select('*');

      if (subError || !subscriptions) {
        addSchedulerLog(`Error fetching subscriptions: ${subError?.message || 'Empty'}`);
        return;
      }

      addSchedulerLog(`Checking ${collaborators.length} collaborators against ${subscriptions.length} subscriptions.`);

      for (const collab of collaborators) {
        if (!collab.task_reminders || typeof collab.task_reminders !== 'object') continue;

        const userSubs = subscriptions.filter(s => s.user_id === collab.user_id);
        if (userSubs.length === 0) continue;

        const reminders = collab.task_reminders as Record<string, any>;
        const updatedReminders = { ...reminders };
        let hasChanges = false;
        const todayStr = now.toISOString().split('T')[0];

        for (const [taskId, reminder] of Object.entries(reminders)) {
          const r = reminder as { time: string; enabled: boolean; last_sent?: string; taskName?: string };
          if (!r.enabled || !r.time) continue;
          if (r.last_sent === todayStr) continue;

          // Check for each device subscription
          let sentToAnyDevice = false;
          for (const sub of userSubs) {
            const tz = sub.timezone || 'UTC';
            let userTimeStr = "";

            try {
              const formatter = new Intl.DateTimeFormat('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
                timeZone: tz
              });
              const parts = formatter.formatToParts(now);
              const hour = parts.find(p => p.type === 'hour')?.value;
              const minute = parts.find(p => p.type === 'minute')?.value;
              userTimeStr = `${hour}:${minute}`;
            } catch (tzErr) {
              const hour = now.getUTCHours().toString().padStart(2, '0');
              const minute = now.getUTCMinutes().toString().padStart(2, '0');
              userTimeStr = `${hour}:${minute}`;
            }

            // Normalize r.time to HH:mm if it has seconds or is shorthand
            const targetTime = r.time.split(':').slice(0, 2).map(p => p.padStart(2, '0')).join(':');

            if (userTimeStr === targetTime) {
              addSchedulerLog(`MATCH! User ${collab.user_id} in ${tz} is at ${userTimeStr}. Sending to device: ${sub.endpoint.substring(0, 20)}...`);
              const habitName = collab.habits?.name || 'Habit';
              const taskName = r.taskName || 'Your task';

              const payloadObj = {
                title: `${habitName} Reminder 🔔`,
                body: `Time to complete: ${taskName}`,
                icon: "/icon.png"
              };

              dispatchNotification(sub.subscription, payloadObj).catch(err => {
                addSchedulerLog(`Push error for ${collab.user_id}: ${err.message}`);
              });

              sentToAnyDevice = true;
            }
          }

          if (sentToAnyDevice) {
            updatedReminders[taskId] = { ...r, last_sent: todayStr };
            hasChanges = true;
          }
        }

        if (hasChanges) {
          const { error: updateError } = await supabase
            .from('habit_collaborators')
            .update({ task_reminders: updatedReminders })
            .eq('id', collab.id);

          if (updateError) {
            addSchedulerLog(`Error updating last_sent for collab ${collab.id}: ${updateError.message}`);
          } else {
            addSchedulerLog(`Updated last_sent for user ${collab.user_id}`);
          }
        }
      }
    } catch (err: any) {
      addSchedulerLog(`Critical error: ${err.message}`);
    }
  }

  // Run the reminder check every minute
  setInterval(checkTaskReminders, 60 * 1000);
  // Initial check on startup (optional but good for testing)
  // setTimeout(checkTaskReminders, 5000);

  app.post("/api/notify-partners", async (req, res) => {
    const { partnerIds, habitName, userName, reflection } = req.body;
    console.log(`[API] Notification request for ${userName}'s ${habitName}. Partners: ${partnerIds?.join(', ')}`);

    if (!partnerIds || !Array.isArray(partnerIds) || partnerIds.length === 0) {
      console.warn("[API] No partnerIds provided in request");
      return res.status(400).json({ error: "Invalid partnerIds" });
    }

    try {
      // Fetch subscriptions from Supabase
      const { data: targetSubs, error } = await supabase
        .from('push_subscriptions')
        .select('user_id, subscription')
        .in('user_id', partnerIds);

      if (error) {
        console.error("[API] Supabase fetch error:", error);
        throw error;
      }

      console.log(`[API] Found ${targetSubs?.length || 0} active subscriptions for partners.`);

      if (!targetSubs || targetSubs.length === 0) {
        return res.status(200).json({ success: true, message: "No subscribers found" });
      }

      const bodyText = reflection
        ? `${userName} finished ${habitName} - ${reflection}`
        : `${userName} finished ${habitName}`;

      const payloadObj = {
        title: "Habit Completed! 🚀",
        body: bodyText,
        icon: "/icon.png"
      };

      const notifications = targetSubs.map(sub =>
        dispatchNotification(sub.subscription, payloadObj).then(() => {
          console.log(`[API] Successfully sent notification to user ${sub.user_id}`);
        }).catch(async err => {
          console.error(`[API] Error sending notification to ${sub.user_id}:`, err.message);
          // If 410 Gone or 404 (WebPush) or messaging/registration-token-not-registered (Firebase)
          if (err.statusCode === 410 || err.statusCode === 404 || err.code === 'messaging/registration-token-not-registered') {
            console.log(`[API] Removing stale subscription for user ${sub.user_id}`);
            const subData = sub.subscription as any;
            const endpointKey = subData.type === 'native' ? subData.token : subData.endpoint;
            await supabase
              .from('push_subscriptions')
              .delete()
              .eq('user_id', sub.user_id)
              .eq('endpoint', endpointKey);
          }
        })
      );

      await Promise.all(notifications);
      res.status(200).json({ success: true });
    } catch (err) {
      console.error("[API] Partners notification error:", err);
      res.status(500).json({ error: "Notification dispatch failed" });
    }
  });

  app.post("/api/test-push", async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "Missing userId" });

    try {
      const { data: targetSubs, error } = await supabase
        .from('push_subscriptions')
        .select('user_id, subscription')
        .eq('user_id', userId);

      if (error) throw error;
      if (!targetSubs || targetSubs.length === 0) {
        return res.status(404).json({ error: "No subscription found for this user. Please enable notifications in the app first." });
      }

      const payloadObj = {
        title: "Test Notification ✅",
        body: "Your push notifications are working perfectly!",
        icon: "/icon.png"
      };

      const notifications = targetSubs.map(sub =>
        dispatchNotification(sub.subscription, payloadObj)
      );

      await Promise.all(notifications);
      res.status(200).json({ success: true });
    } catch (err) {
      console.error("[API] Test push error:", err);
      res.status(500).json({ error: "Dispatch failed" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    if (!publicVapidKey || !privateVapidKey) {
      console.warn("VAPID keys are missing! Push notifications will not work.");
      console.log("Generate them with: npx web-push generate-vapid-keys");
    }
  });
}

startServer();
