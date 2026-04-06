// Snapshot of the current Supabase public schema types.
// Regenerate this file with scripts/generate-supabase-types.sh after schema changes.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      accounts: {
        Row: {
          account_id: string;
          tenant_id: string;
          firebase_uid: string;
          name: string;
          phone: string | null;
          email: string | null;
          role: string;
          status: string;
          last_login_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          account_id?: string;
          tenant_id: string;
          firebase_uid: string;
          name: string;
          phone?: string | null;
          email?: string | null;
          role: string;
          status?: string;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["accounts"]["Insert"]>;
        Relationships: [];
      };
      confirmed_shifts: {
        Row: {
          confirmed_shift_id: string;
          tenant_id: string;
          member_id: string;
          date: string;
          shift_type: string;
          course_name: string | null;
          memo: string | null;
          confirmed_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          confirmed_shift_id?: string;
          tenant_id: string;
          member_id: string;
          date: string;
          shift_type: string;
          course_name?: string | null;
          memo?: string | null;
          confirmed_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["confirmed_shifts"]["Insert"]>;
        Relationships: [];
      };
      documents: {
        Row: {
          document_id: string;
          tenant_id: string;
          title: string;
          document_type: string;
          target_role: string;
          member_id: string | null;
          document_date: string;
          file_name: string;
          download_url: string | null;
          storage_path: string | null;
          detail_items: Json;
          status: string;
          note: string | null;
          issued_at: string | null;
          acknowledged_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          document_id?: string;
          tenant_id: string;
          title: string;
          document_type: string;
          target_role: string;
          member_id?: string | null;
          document_date: string;
          file_name: string;
          download_url?: string | null;
          storage_path?: string | null;
          detail_items?: Json;
          status?: string;
          note?: string | null;
          issued_at?: string | null;
          acknowledged_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["documents"]["Insert"]>;
        Relationships: [];
      };
      members: {
        Row: {
          member_id: string;
          tenant_id: string;
          account_id: string | null;
          name: string;
          office_names: Json;
          position: string | null;
          contract_employment_type: string | null;
          contract_category: string | null;
          contract_compensation_type: string | null;
          phone: string | null;
          license_number: string | null;
          license_expiry: string | null;
          license_images: Json;
          invoice_number: string | null;
          employment_status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          member_id?: string;
          tenant_id: string;
          account_id?: string | null;
          name: string;
          office_names?: Json;
          position?: string | null;
          contract_employment_type?: string | null;
          contract_category?: string | null;
          contract_compensation_type?: string | null;
          phone?: string | null;
          license_number?: string | null;
          license_expiry?: string | null;
          license_images?: Json;
          invoice_number?: string | null;
          employment_status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["members"]["Insert"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          notification_id: string;
          tenant_id: string;
          target_role: string;
          member_id: string | null;
          category: string;
          title: string;
          body: string;
          link_tab: string | null;
          read_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          notification_id?: string;
          tenant_id: string;
          target_role: string;
          member_id?: string | null;
          category: string;
          title: string;
          body: string;
          link_tab?: string | null;
          read_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>;
        Relationships: [];
      };
      payrolls: {
        Row: {
          payroll_id: string;
          tenant_id: string;
          member_id: string;
          payroll_month: string;
          base_amount: number;
          allowance_amount: number;
          deduction_amount: number;
          net_amount: number;
          status: string;
          note: string | null;
          sent_at: string | null;
          confirmed_at: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          payroll_id?: string;
          tenant_id: string;
          member_id: string;
          payroll_month: string;
          base_amount?: number;
          allowance_amount?: number;
          deduction_amount?: number;
          net_amount?: number;
          status?: string;
          note?: string | null;
          sent_at?: string | null;
          confirmed_at?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["payrolls"]["Insert"]>;
        Relationships: [];
      };
      reports: {
        Row: {
          report_id: string;
          tenant_id: string;
          member_id: string;
          type: string;
          title: string;
          occurred_at: string;
          status: string;
          seen_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          report_id?: string;
          tenant_id: string;
          member_id: string;
          type: string;
          title: string;
          occurred_at: string;
          status?: string;
          seen_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reports"]["Insert"]>;
        Relationships: [];
      };
      rollcall_records: {
        Row: {
          rollcall_id: string;
          tenant_id: string;
          member_id: string;
          type: string;
          executed_at: string;
          vehicle_number: string | null;
          condition_status: string | null;
          alert_status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          rollcall_id?: string;
          tenant_id: string;
          member_id: string;
          type: string;
          executed_at: string;
          vehicle_number?: string | null;
          condition_status?: string | null;
          alert_status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["rollcall_records"]["Insert"]>;
        Relationships: [];
      };
      shift_requests: {
        Row: {
          request_id: string;
          tenant_id: string;
          member_id: string;
          date: string;
          shift_type: string;
          status: string;
          memo: string | null;
          requested_at: string;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          request_id?: string;
          tenant_id: string;
          member_id: string;
          date: string;
          shift_type: string;
          status?: string;
          memo?: string | null;
          requested_at?: string;
          reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["shift_requests"]["Insert"]>;
        Relationships: [];
      };
      tasks: {
        Row: {
          task_id: string;
          tenant_id: string;
          title: string;
          description: string | null;
          status: string;
          priority: string;
          due_date: string | null;
          assignee_member_ids: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          task_id?: string;
          tenant_id: string;
          title: string;
          description?: string | null;
          status: string;
          priority?: string;
          due_date?: string | null;
          assignee_member_ids?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["tasks"]["Insert"]>;
        Relationships: [];
      };
      tenants: {
        Row: {
          tenant_id: string;
          tenant_name: string;
          company_name: string;
          status: string;
          plan_code: string;
          billing_status: string;
          feature_flags: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          tenant_id?: string;
          tenant_name: string;
          company_name: string;
          status?: string;
          plan_code?: string;
          billing_status?: string;
          feature_flags?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["tenants"]["Insert"]>;
        Relationships: [];
      };
      vehicles: {
        Row: {
          vehicle_id: string;
          tenant_id: string;
          car_name: string;
          plate_number: string;
          inspection_expiry: string | null;
          insurance_expiry: string | null;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          vehicle_id?: string;
          tenant_id: string;
          car_name: string;
          plate_number: string;
          inspection_expiry?: string | null;
          insurance_expiry?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["vehicles"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
