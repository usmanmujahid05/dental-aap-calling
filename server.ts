import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { supabaseAdmin } from "./src/lib/supabase/admin";
import { requireAuth } from "./src/lib/auth/middleware";
import twilioWebhooks from "./src/api/webhooks/twilio";
import { NotificationScheduler } from "./src/services/notifications/scheduler";
import { setupVoiceGateway } from "./src/api/webhooks/voice-gateway";

const scheduler = new NotificationScheduler();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Stripe webhook MUST be before express.json() to parse raw body

  app.use("/api/webhooks/stripe", express.raw({ type: "application/json" }), (await import("./src/api/webhooks/stripe")).default);

  // Security Headers
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    next();
  });

  // Health and Readiness Endpoints
  app.get("/api/health", (req, res) => res.status(200).json({ status: "ok", timestamp: new Date().toISOString() }));
  app.get("/api/ready", (req, res) => res.status(200).json({ status: "ready" }));

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ==========================================
  // Auth Routes
  // ==========================================
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, fullName, clinicName } = req.body;
      
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName }
      });

      if (authError) {
        res.status(400).json({ error: authError.message });
        return;
      }
      const user = authData.user;

      const { data: clinicData, error: clinicError } = await supabaseAdmin
        .from('clinics')
        .insert({ name: clinicName, status: 'active' })
        .select('id')
        .single();

      if (clinicError) {
        await supabaseAdmin.auth.admin.deleteUser(user.id);
        res.status(400).json({ error: clinicError.message });
        return;
      }

      const clinicId = clinicData.id;

      const { error: userRecordError } = await supabaseAdmin
        .from('users')
        .insert({
          id: user.id,
          clinic_id: clinicId,
          role: 'owner',
          full_name: fullName,
          email: email
        });

      if (userRecordError) {
        await supabaseAdmin.auth.admin.deleteUser(user.id);
        res.status(400).json({ error: userRecordError.message });
        return;
      }

      await supabaseAdmin.auth.admin.updateUserById(user.id, {
        app_metadata: { clinic_id: clinicId, role: 'owner' }
      });

      res.json({ message: "Registration successful" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // API Routes (Placeholders per Architecture)
  // ==========================================

  // Webhooks (public, signature-verified)
  app.use("/api/webhooks/twilio", twilioWebhooks);

  // Internal (Voice Gateway -> App, service token)
  app.post("/api/internal/availability", (req, res) => res.json({ slots: [] }));
  app.post("/api/internal/appointments", (req, res) => res.json({ appointment: {} }));
  app.patch("/api/internal/appointments/:id", (req, res) => res.json({ appointment: {} }));
  app.post("/api/internal/patients/lookup", (req, res) => res.json({ patient: null }));
  app.post("/api/internal/kb/search", (req, res) => res.json({ chunks: [] }));
  app.post("/api/internal/calls/:id/escalate", (req, res) => res.json({ transferNumber: "" }));

  // Dashboard v1 CRUD (session-authenticated, RLS-scoped)
  app.get("/api/v1/calls", requireAuth, (req, res) => res.json({ data: [] }));
  app.get("/api/v1/appointments", requireAuth, (req, res) => res.json({ data: [] }));
  app.get("/api/v1/patients", requireAuth, (req, res) => res.json({ data: [] }));
  
  app.use("/api/v1/knowledge-base", (await import("./src/api/v1/knowledge-base")).default);
  app.use("/api/v1/settings/clinic", (await import("./src/api/v1/clinic")).default);
  app.use("/api/v1/notifications", (await import("./src/api/v1/notifications")).default);
  app.use("/api/v1/billing", (await import("./src/api/v1/billing")).default);
  app.use("/api/v1/admin", (await import("./src/api/v1/admin")).default);
  
  app.get("/api/v1/analytics/overview", requireAuth, (req, res) => res.json({ data: {} }));

  // Vite middleware for development (React SPA Fallback)
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    scheduler.start(); // Start background jobs
  });

  setupVoiceGateway(server);
}

startServer();
