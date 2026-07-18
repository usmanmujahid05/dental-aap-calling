import { AppointmentService } from './services/appointment-service';
import { PatientService } from './services/patient-service';
import { ClinicService } from './services/clinic-service';
import { SmsService } from './services/sms-service';

export class FunctionExecutor {
  static async execute(toolName: string, args: any, context: { clinicId: string, callId: string }) {
    const { clinicId, callId } = context;

    try {
      switch (toolName) {
        case 'bookAppointment': {
          let patient = await PatientService.lookupPatient(clinicId, args.patient_phone);
          if (!patient) {
            patient = await PatientService.createPatient(clinicId, args.patient_name, args.patient_phone);
          }
          const appointment = await AppointmentService.bookAppointment(
            clinicId,
            patient.id,
            callId,
            args.service_type,
            new Date(args.starts_at),
            args.duration_minutes
          );
          return { success: true, appointment_id: appointment.id, message: 'Appointment booked successfully.' };
        }

        case 'rescheduleAppointment': {
          const appointment = await AppointmentService.rescheduleAppointment(
            clinicId,
            args.appointment_id,
            new Date(args.new_starts_at),
            args.new_duration_minutes
          );
          return { success: true, appointment_id: appointment.id, message: 'Appointment rescheduled successfully.' };
        }

        case 'cancelAppointment': {
          await AppointmentService.cancelAppointment(clinicId, args.appointment_id);
          return { success: true, message: 'Appointment cancelled successfully.' };
        }

        case 'lookupAppointment': {
          const appointments = await AppointmentService.getAppointmentsByPatientPhone(clinicId, args.patient_phone);
          return { success: true, appointments };
        }

        case 'getClinicHours': {
          const hours = await ClinicService.getClinicHours(clinicId);
          return { success: true, hours };
        }

        case 'getClinicServices': {
          const services = await ClinicService.getClinicServices(clinicId);
          return { success: true, services };
        }

        case 'getClinicLocation': {
          const location = await ClinicService.getClinicLocation(clinicId);
          return { success: true, location };
        }

        case 'transferToReceptionist': {
          // Logic to signal Twilio to transfer the call, for now we return a command
          // The gateway could listen to this return value and emit a specific Twilio command
          return { success: true, action: 'transfer_call', reason: args.reason };
        }

        case 'sendSMSConfirmation': {
          await SmsService.sendSMS(clinicId, args.patient_phone, args.message);
          return { success: true, message: 'SMS sent successfully.' };
        }

        case 'createPatient': {
          const patient = await PatientService.createPatient(clinicId, args.full_name, args.phone);
          return { success: true, patient_id: patient.id };
        }

        case 'lookupPatient': {
          const patient = await PatientService.lookupPatient(clinicId, args.phone);
          return { success: true, patient };
        }

        default:
          return { error: `Unknown tool: ${toolName}` };
      }
    } catch (err: any) {
      console.error(`Error executing ${toolName}:`, err);
      return { error: err.message };
    }
  }
}

