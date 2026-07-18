# Production Deployment & DevOps Guide

This guide outlines the infrastructure and deployment configuration for DentalFlow AI to ensure high availability, security, and performance.

## 1. Infrastructure Overview

The application is a full-stack Node.js environment utilizing Express, Vite, and WebSockets.
Because Twilio requires a persistent WebSocket stream to bridge audio to the OpenAI Realtime API, this application **should not be deployed to Serverless platforms (like Vercel serverless functions) that terminate WebSocket connections quickly**.

**Recommended Hosting Providers:**
*   **Google Cloud Run:** Set `execution_environment: gen2` to support WebSockets.
*   **Railway / Render:** Standard containerized deployments work perfectly.
*   **AWS ECS / EC2:** Fully supported via the provided `docker-compose.yml`.

*(Note: A `vercel.json` is included for frontend-only static deployments if you split the architecture, but is not recommended for the unified full-stack WebSocket architecture.)*

## 2. Docker Configuration

A production-ready `Dockerfile` and `docker-compose.yml` are provided in the root directory.

**To build and run locally:**
```bash
docker-compose up --build
```
This builds an optimized alpine Node.js container, stripping out `devDependencies` for a minimal attack surface and faster boot times.

## 3. Environment Variable Configuration

Ensure the following variables are securely configured in your production environment vault (e.g., GitHub Secrets, Cloud Secret Manager, or Railway Variables).

```env
# Database (Supabase)
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"

# AI Voice
OPENAI_API_KEY="sk-..."

# Voice Gateway & SMS
TWILIO_ACCOUNT_SID="AC..."
TWILIO_AUTH_TOKEN="..."
TWILIO_PHONE_NUMBER="+1234567890"
GATEWAY_SECRET="long-secure-random-string" # Used to sign WebSocket JWTs

# Billing
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
```

## 4. Continuous Integration (CI/CD)

A GitHub Actions workflow is located at `.github/workflows/ci.yml`. On every `push` and `pull_request` to the `main` branch, it automatically:
1. Installs dependencies securely (`npm ci`).
2. Runs static analysis (`npm run lint`).
3. Executes a strict TypeScript production build (`npm run build`).

## 5. Security Enhancements

*   **Security Headers:** `server.ts` now injects `X-Content-Type-Options`, `X-Frame-Options: DENY`, `X-XSS-Protection`, and `Strict-Transport-Security` headers to prevent clickjacking and XSS attacks.
*   **Webhook Validation:** Both Twilio and Stripe webhooks natively validate signatures to ensure external calls originate directly from their respective platforms.
*   **WebSocket Security:** The voice gateway authenticates incoming Twilio streams by strictly requiring a JWT signed by your `GATEWAY_SECRET`.

## 6. Monitoring & Performance Optimization

*   **Endpoints:**
    *   `GET /api/health` - Liveness probe, returns `200 OK` (Used by Docker Healthcheck and load balancers).
    *   `GET /api/ready` - Readiness probe.
*   **Database Optimization:** Apply the following indexes to your Supabase instance to prevent slow table scans as the dataset grows:
    ```sql
    CREATE INDEX idx_appointments_clinic_time ON appointments(clinic_id, start_time);
    CREATE INDEX idx_patients_clinic_phone ON patients(clinic_id, phone);
    CREATE INDEX idx_notifications_status_time ON notifications(status, scheduled_for);
    ```

## 7. Operations Runbook

*   **Issue:** Missing audio in Twilio calls.
    *   **Action:** Check the Gateway WebSocket connection. Verify that `GATEWAY_SECRET` matches across the app. Ensure the host provider allows persistent `upgrade: websocket` connections.
*   **Issue:** AI fails to book appointments.
    *   **Action:** Check Supabase RLS policies and ensure the `supabaseAdmin` client uses the correct `SUPABASE_SERVICE_ROLE_KEY`. Verify `OPENAI_API_KEY` has function-calling access to GPT-4o-Realtime.
*   **Issue:** Stripe subscriptions not syncing.
    *   **Action:** Verify the Stripe webhook endpoint (`/api/webhooks/stripe`) is receiving events in the Stripe Dashboard. Check `STRIPE_WEBHOOK_SECRET`.

## 8. Launch Checklist

- [ ] Supabase production database deployed and RLS enabled.
- [ ] Supabase database indexing applied (`initial_schema.sql` or manual).
- [ ] Twilio Webhook URL points to `https://yourdomain.com/api/webhooks/twilio`.
- [ ] Stripe Webhook URL points to `https://yourdomain.com/api/webhooks/stripe` and listens for `checkout.session.completed`.
- [ ] Environment variables injected securely into the production host.
- [ ] DNS A-records configured and SSL certificates active.
- [ ] Healthcheck `/api/health` returns `{"status":"ok"}`.
