# AI Function Calling Engine & Appointment System

This document outlines the setup and details of the AI Function Calling Engine and the Appointment Management System.

## Overview
The function calling engine allows the OpenAI Realtime API to perform business logic like booking appointments, looking up patients, checking hours, and sending SMS confirmations.

It enforces strict business rules such as preventing double-booking, verifying clinic hours, and enforcing valid appointment structures.

## Available Functions
- `bookAppointment`: Books a new appointment (creates a patient if none exists). Prevents double booking.
- `rescheduleAppointment`: Reschedules an existing appointment, verifying new slot availability.
- `cancelAppointment`: Cancels an appointment.
- `lookupAppointment`: Fetches upcoming appointments for a patient.
- `getClinicHours`: Returns operating hours.
- `getClinicServices`: Returns available services and durations.
- `getClinicLocation`: Returns the clinic location.
- `transferToReceptionist`: Signals a transfer to a human.
- `sendSMSConfirmation`: Logs an SMS message to the database (ready for Twilio SMS integration).
- `createPatient` / `lookupPatient`: Patient record management.

## Architecture

1. **OpenAI Client (`openai-realtime.ts`)**: 
   - Receives function call events (`response.function_call_arguments.done`) from OpenAI.
   - Parses the JSON arguments.
   - Forwards them to the `FunctionExecutor`.
   - Sends the returned JSON string back to OpenAI as a `function_call_output` item, and triggers `response.create` for the AI to continue the conversation.

2. **Function Executor (`function-executor.ts`)**:
   - Acts as a secure routing layer.
   - Handles the injection of `clinicId` and `callId` into the service layer so the AI cannot access other clinics' data.
   - Safely catches exceptions and returns them to the AI so the AI can apologize or retry gracefully.

3. **Services (`services/`)**:
   - `AppointmentService`: Enforces business logic (past dates, overlapping check, time calculation).
   - `ClinicService`: Fetches clinic-specific business hours.
   - `PatientService`: Lookups and creation of patients.
   - `SmsService`: SMS logging.

## Local Testing
1. Make sure your local database is running and the `.env` has the `SUPABASE_SERVICE_ROLE_KEY`.
2. Start the gateway `npm run dev`.
3. Call the Twilio number.
4. Say: "I want to book an appointment for tomorrow."
5. The AI should ask for your name and phone number.
6. Provide them, and the AI will book the appointment, logging the result to Supabase.
7. Say: "Can you send me an SMS confirmation?"
8. The AI will call `sendSMSConfirmation` and you will see a new row in the `sms_logs` table.

## Notes
- Ensure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are valid.
- The `bookAppointment` logic automatically creates a patient record if the phone number does not exist.
