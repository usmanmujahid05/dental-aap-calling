export interface Database {
  public: {
    Tables: {
      clinics: {
        Row: {
          id: string;
          name: string;
          slug: string | null;
          twilio_phone_number: string | null;
          timezone: string;
          business_hours: any | null;
          ai_config: any | null;
          status: 'active' | 'suspended' | 'trial' | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug?: string | null;
          twilio_phone_number?: string | null;
          timezone?: string;
          business_hours?: any | null;
          ai_config?: any | null;
          status?: 'active' | 'suspended' | 'trial' | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['clinics']['Insert']>;
      };
      users: {
        Row: {
          id: string;
          clinic_id: string;
          role: 'owner' | 'receptionist' | 'admin' | null;
          full_name: string | null;
          email: string | null;
          phone: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          clinic_id: string;
          role?: 'owner' | 'receptionist' | 'admin' | null;
          full_name?: string | null;
          email?: string | null;
          phone?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
      };
      patients: {
        Row: {
          id: string;
          clinic_id: string;
          full_name: string | null;
          phone: string;
          email: string | null;
          date_of_birth: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          full_name?: string | null;
          phone: string;
          email?: string | null;
          date_of_birth?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['patients']['Insert']>;
      };
      calls: {
        Row: {
          id: string;
          clinic_id: string;
          patient_id: string | null;
          twilio_call_sid: string;
          direction: 'inbound' | 'outbound' | null;
          from_number: string | null;
          to_number: string | null;
          status: string | null;
          outcome: string | null;
          duration_seconds: number | null;
          recording_url: string | null;
          started_at: string;
          ended_at: string | null;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          patient_id?: string | null;
          twilio_call_sid: string;
          direction?: 'inbound' | 'outbound' | null;
          from_number?: string | null;
          to_number?: string | null;
          status?: string | null;
          outcome?: string | null;
          duration_seconds?: number | null;
          recording_url?: string | null;
          started_at?: string;
          ended_at?: string | null;
        };
        Update: Partial<Database['public']['Tables']['calls']['Insert']>;
      };
      appointments: {
        Row: {
          id: string;
          clinic_id: string;
          patient_id: string;
          call_id: string | null;
          service_type: string | null;
          starts_at: string;
          ends_at: string;
          status: 'scheduled' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed' | 'no_show' | null;
          created_by: 'ai' | 'staff' | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          patient_id: string;
          call_id?: string | null;
          service_type?: string | null;
          starts_at: string;
          ends_at: string;
          status?: 'scheduled' | 'confirmed' | 'rescheduled' | 'cancelled' | 'completed' | 'no_show' | null;
          created_by?: 'ai' | 'staff' | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database['public']['Tables']['appointments']['Insert']>;
      };
    };
  };
}
