export class BillingService {
  static async getSubscription(clinicId: string) {
    throw new Error('Not implemented');
  }

  static async createCheckoutSession(clinicId: string, plan: string) {
    throw new Error('Not implemented');
  }

  static async createPortalSession(clinicId: string) {
    throw new Error('Not implemented');
  }
}
