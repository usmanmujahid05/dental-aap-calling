export const tools = [
  {
    type: 'function',
    name: 'bookAppointment',
    description: 'Book a new dental appointment for a patient. Prevent double booking and check business hours. Do not book appointments in the past.',
    parameters: {
      type: 'object',
      properties: {
        patient_phone: { type: 'string', description: 'Patient phone number in E.164 format, e.g. +12345678901' },
        patient_name: { type: 'string', description: 'Full name of the patient' },
        service_type: { type: 'string', description: 'Type of service, e.g., checkup, cleaning, filling, extraction, emergency' },
        starts_at: { type: 'string', description: 'ISO 8601 formatted start time' },
        duration_minutes: { type: 'number', description: 'Duration in minutes. Typically 30 for checkup/cleaning, 60 for fillings, 15 for emergency.' }
      },
      required: ['patient_phone', 'patient_name', 'service_type', 'starts_at', 'duration_minutes']
    }
  },
  {
    type: 'function',
    name: 'rescheduleAppointment',
    description: 'Reschedule an existing appointment to a new time. Returns success or an error message if the time is unavailable.',
    parameters: {
      type: 'object',
      properties: {
        appointment_id: { type: 'string', description: 'The UUID of the appointment to reschedule' },
        new_starts_at: { type: 'string', description: 'The new ISO 8601 formatted start time' },
        new_duration_minutes: { type: 'number', description: 'The new duration in minutes' }
      },
      required: ['appointment_id', 'new_starts_at', 'new_duration_minutes']
    }
  },
  {
    type: 'function',
    name: 'cancelAppointment',
    description: 'Cancel an existing appointment.',
    parameters: {
      type: 'object',
      properties: {
        appointment_id: { type: 'string', description: 'The UUID of the appointment to cancel' }
      },
      required: ['appointment_id']
    }
  },
  {
    type: 'function',
    name: 'lookupAppointment',
    description: 'Look up a patients upcoming appointments by phone number.',
    parameters: {
      type: 'object',
      properties: {
        patient_phone: { type: 'string', description: 'Patient phone number' }
      },
      required: ['patient_phone']
    }
  },
  {
    type: 'function',
    name: 'getClinicHours',
    description: 'Get the operating hours of the clinic.',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    type: 'function',
    name: 'getClinicServices',
    description: 'Get a list of services provided by the clinic.',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    type: 'function',
    name: 'getClinicLocation',
    description: 'Get the location or address of the clinic.',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    type: 'function',
    name: 'transferToReceptionist',
    description: 'Transfer the call to a human receptionist. Use this when the user is frustrated or explicitly asks for a human.',
    parameters: {
      type: 'object',
      properties: {
        reason: { type: 'string', description: 'Reason for the transfer' }
      },
      required: ['reason']
    }
  },
  {
    type: 'function',
    name: 'sendSMSConfirmation',
    description: 'Send an SMS message to the patient (e.g., appointment confirmation or general info).',
    parameters: {
      type: 'object',
      properties: {
        patient_phone: { type: 'string', description: 'Patient phone number' },
        message: { type: 'string', description: 'The text message to send' }
      },
      required: ['patient_phone', 'message']
    }
  },
  {
    type: 'function',
    name: 'createPatient',
    description: 'Create a new patient record in the system.',
    parameters: {
      type: 'object',
      properties: {
        full_name: { type: 'string', description: 'Full name of the patient' },
        phone: { type: 'string', description: 'Phone number in E.164 format' }
      },
      required: ['full_name', 'phone']
    }
  },
  {
    type: 'function',
    name: 'lookupPatient',
    description: 'Look up an existing patient by their phone number to get their name or ID.',
    parameters: {
      type: 'object',
      properties: {
        phone: { type: 'string', description: 'Phone number in E.164 format' }
      },
      required: ['phone']
    }
  }
];
