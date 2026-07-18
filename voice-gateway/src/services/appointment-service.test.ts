import { describe, it, expect } from 'vitest';
import { AppointmentService } from './appointment-service';

describe('AppointmentService', () => {
  it('should prevent booking in the past', async () => {
    await expect(AppointmentService.bookAppointment(
      'clinic-1',
      'patient-1',
      'call-1',
      'checkup',
      new Date('2000-01-01'),
      30
    )).rejects.toThrow('Cannot book an appointment in the past.');
  });

  it('should prevent rescheduling to the past', async () => {
    await expect(AppointmentService.rescheduleAppointment(
      'clinic-1',
      'appointment-1',
      new Date('2000-01-01'),
      30
    )).rejects.toThrow('Cannot reschedule to the past.');
  });
});
