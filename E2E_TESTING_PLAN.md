# End-to-End Testing Plan: DentalFlow AI

This document outlines the testing strategy for verifying the core flow of DentalFlow AI, ensuring high reliability for a production SaaS environment.

## 1. Multi-Tenant Clinic Registration & Onboarding
**Goal:** Verify a clinic can sign up and configure their isolated environment without errors.
- **Test Case 1.1:** Sign up with a new email and clinic name. Ensure a new `User` and `Clinic` record are created.
- **Test Case 1.2:** Login as the new user. Verify the user is redirected to the `/dashboard/onboarding` page.
- **Test Case 1.3:** Complete the onboarding wizard (Clinic Details, Business Hours, Twilio Number, AI Greeting).
- **Test Case 1.4:** Verify the user is redirected to the main dashboard after completion.
- **Test Case 1.5 (Isolation):** Create a second clinic account. Ensure Clinic A cannot access Clinic B's dashboard, appointments, calls, or settings.

## 2. Subscription & Billing (Stripe)
**Goal:** Verify that clinics can subscribe to a plan and billing events are processed accurately.
- **Test Case 2.1:** Navigate to the Billing page. Ensure the "Free Tier" or "Trial" status is displayed.
- **Test Case 2.2:** Click "Subscribe" for the Professional Plan. Complete the Stripe checkout session using a test card.
- **Test Case 2.3:** Verify the Stripe Webhook (`checkout.session.completed`) successfully updates the clinic's `subscriptions` record to `active` and `pro`.
- **Test Case 2.4:** Verify the billing page reflects the new active subscription status.
- **Test Case 2.5:** Cancel the subscription in the Stripe Customer Portal and verify the webhook updates the app's status to `canceled` or `past_due`.

## 3. Inbound Call & AI Voice Assistant
**Goal:** Verify the Twilio Voice integration routes correctly to the OpenAI Realtime Assistant.
- **Test Case 3.1:** Call the Twilio phone number registered to the clinic.
- **Test Case 3.2:** Verify the call is answered by the AI using the custom greeting configured during onboarding.
- **Test Case 3.3:** Have a simulated conversation (e.g., "I have a toothache"). Verify the AI attempts to lookup availability.

## 4. Appointment Booking & Knowledge Base Function Calling
**Goal:** Verify the AI can successfully invoke function calls and book appointments in the database.
- **Test Case 4.1:** Ask the AI about business hours or services. Verify it triggers the Knowledge Base search function and responds accurately.
- **Test Case 4.2:** Request to book an appointment (e.g., "I need a cleaning on Tuesday at 10 AM").
- **Test Case 4.3:** Provide a patient name and phone number. Verify the AI executes the `book_appointment` tool.
- **Test Case 4.4:** Check the database to confirm the new `Appointment` record is created and linked to the correct `clinic_id`.

## 5. Notification Engine (SMS & Email)
**Goal:** Verify the patient receives confirmation upon booking.
- **Test Case 5.1:** Immediately after the AI books the appointment, verify an SMS/Email is dispatched to the patient's phone number/email using the Notification Scheduler.
- **Test Case 5.2:** Confirm the message content includes the correct clinic name, appointment date, and time.

## 6. Dashboard Synchronization
**Goal:** Verify real-time visibility for the clinic staff.
- **Test Case 6.1:** Refresh the clinic dashboard (or rely on real-time sockets if configured). Verify the newly booked appointment appears in the calendar.
- **Test Case 6.2:** Navigate to the "Calls" tab. Verify a Call Log was generated for the inbound call, containing a transcription or summary of the patient interaction.

## 7. Edge Cases & Resilience
- **Test Case 7.1:** Call the AI and ask for an unavailable time slot. Verify it proposes alternative times.
- **Test Case 7.2:** Verify Twilio webhooks are securely validated, rejecting requests from unknown origins.
- **Test Case 7.3:** Attempt to access API routes without a valid JWT or clinic association. Verify a `401 Unauthorized` or `403 Forbidden` response is returned.
