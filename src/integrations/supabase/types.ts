export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      bills: {
        Row: {
          bill_number: number
          confirmed_by_name: string | null
          created_at: string
          discount: number
          id: string
          is_sample: boolean
          paid_at: string | null
          payment_method: string | null
          payment_status: string
          public_token: string
          service_charge: number
          subtotal: number
          table_id: string | null
          table_number: number
          tax_amount: number
          total: number
        }
        ComputedFields: never
        Insert: {
          bill_number?: number
          confirmed_by_name?: string | null
          created_at?: string
          discount?: number
          id?: string
          is_sample?: boolean
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string
          public_token?: string
          service_charge?: number
          subtotal?: number
          table_id?: string | null
          table_number: number
          tax_amount?: number
          total?: number
        }
        Update: {
          bill_number?: number
          confirmed_by_name?: string | null
          created_at?: string
          discount?: number
          id?: string
          is_sample?: boolean
          paid_at?: string | null
          payment_method?: string | null
          payment_status?: string
          public_token?: string
          service_charge?: number
          subtotal?: number
          table_id?: string | null
          table_number?: number
          tax_amount?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "bills_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          ambience: number | null
          bill_id: string | null
          comment: string | null
          created_at: string
          food: number | null
          id: string
          is_sample: boolean
          overall: number
          service: number | null
          table_number: number | null
        }
        ComputedFields: never
        Insert: {
          ambience?: number | null
          bill_id?: string | null
          comment?: string | null
          created_at?: string
          food?: number | null
          id?: string
          is_sample?: boolean
          overall: number
          service?: number | null
          table_number?: number | null
        }
        Update: {
          ambience?: number | null
          bill_id?: string | null
          comment?: string | null
          created_at?: string
          food?: number | null
          id?: string
          is_sample?: boolean
          overall?: number
          service?: number | null
          table_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: true
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          current_stock: number
          id: string
          is_sample: boolean
          min_stock: number
          name: string
          purchase_price: number
          sku: string
          supplier: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          current_stock?: number
          id?: string
          is_sample?: boolean
          min_stock?: number
          name: string
          purchase_price?: number
          sku: string
          supplier?: string
          unit?: string
          updated_at?: string
        }
        Update: {
          current_stock?: number
          id?: string
          is_sample?: boolean
          min_stock?: number
          name?: string
          purchase_price?: number
          sku?: string
          supplier?: string
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      inventory_transactions: {
        Row: {
          actor_name: string | null
          balance_after: number
          created_at: string
          id: string
          inventory_item_id: string
          note: string | null
          order_id: string | null
          quantity: number
          supplier: string | null
          type: string
          unit_cost: number | null
        }
        ComputedFields: never
        Insert: {
          actor_name?: string | null
          balance_after: number
          created_at?: string
          id?: string
          inventory_item_id: string
          note?: string | null
          order_id?: string | null
          quantity: number
          supplier?: string | null
          type: string
          unit_cost?: number | null
        }
        Update: {
          actor_name?: string | null
          balance_after?: number
          created_at?: string
          id?: string
          inventory_item_id?: string
          note?: string | null
          order_id?: string | null
          quantity?: number
          supplier?: string | null
          type?: string
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_transactions_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_addons: {
        Row: {
          id: string
          menu_item_id: string
          name: string
          price: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          menu_item_id: string
          name: string
          price?: number
          sort_order?: number
        }
        Update: {
          id?: string
          menu_item_id?: string
          name?: string
          price?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_addons_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      menu_item_variants: {
        Row: {
          id: string
          menu_item_id: string
          name: string
          price: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          menu_item_id: string
          name: string
          price: number
          sort_order?: number
        }
        Update: {
          id?: string
          menu_item_id?: string
          name?: string
          price?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_item_variants_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          category_id: string
          created_at: string
          description: string
          id: string
          image_url: string | null
          in_stock: boolean
          is_available: boolean
          is_bestseller: boolean
          is_special: boolean
          is_veg: boolean
          name: string
          prep_minutes: number
          price: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          in_stock?: boolean
          is_available?: boolean
          is_bestseller?: boolean
          is_special?: boolean
          is_veg?: boolean
          name: string
          prep_minutes?: number
          price: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          in_stock?: boolean
          is_available?: boolean
          is_bestseller?: boolean
          is_special?: boolean
          is_veg?: boolean
          name?: string
          prep_minutes?: number
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          addons: NonNullable<Json>
          created_at: string
          id: string
          is_prepared: boolean
          menu_item_id: string | null
          name: string
          notes: string | null
          order_id: string
          quantity: number
          unit_price: number
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          addons?: NonNullable<Json>
          created_at?: string
          id?: string
          is_prepared?: boolean
          menu_item_id?: string | null
          name: string
          notes?: string | null
          order_id: string
          quantity: number
          unit_price: number
          variant_name?: string | null
        }
        Update: {
          addons?: NonNullable<Json>
          created_at?: string
          id?: string
          is_prepared?: boolean
          menu_item_id?: string | null
          name?: string
          notes?: string | null
          order_id?: string
          quantity?: number
          unit_price?: number
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          actor_id: string | null
          actor_name: string | null
          created_at: string
          id: string
          note: string | null
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          note?: string | null
          order_id: string
          status: string
        }
        Update: {
          actor_id?: string | null
          actor_name?: string | null
          created_at?: string
          id?: string
          note?: string | null
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          bill_id: string | null
          cancel_reason: string | null
          confirmed_at: string | null
          created_at: string
          customer_name: string | null
          customer_phone: string | null
          est_minutes: number
          id: string
          is_sample: boolean
          kitchen_staff_id: string | null
          notes: string | null
          order_number: number
          payment_preference: string
          public_token: string
          ready_at: string | null
          served_at: string | null
          service_charge: number
          status: string
          stock_deducted: boolean
          subtotal: number
          table_id: string | null
          table_number: number
          tax_amount: number
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bill_id?: string | null
          cancel_reason?: string | null
          confirmed_at?: string | null
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          est_minutes?: number
          id?: string
          is_sample?: boolean
          kitchen_staff_id?: string | null
          notes?: string | null
          order_number?: number
          payment_preference?: string
          public_token?: string
          ready_at?: string | null
          served_at?: string | null
          service_charge?: number
          status?: string
          stock_deducted?: boolean
          subtotal?: number
          table_id?: string | null
          table_number: number
          tax_amount?: number
          total?: number
          updated_at?: string
        }
        Update: {
          bill_id?: string | null
          cancel_reason?: string | null
          confirmed_at?: string | null
          created_at?: string
          customer_name?: string | null
          customer_phone?: string | null
          est_minutes?: number
          id?: string
          is_sample?: boolean
          kitchen_staff_id?: string | null
          notes?: string | null
          order_number?: number
          payment_preference?: string
          public_token?: string
          ready_at?: string | null
          served_at?: string | null
          service_charge?: number
          status?: string
          stock_deducted?: boolean
          subtotal?: number
          table_id?: string | null
          table_number?: number
          tax_amount?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_kitchen_staff_id_fkey"
            columns: ["kitchen_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount: number
          bill_id: string
          created_at: string
          id: string
          note: string | null
          provider: string
          provider_order_id: string | null
          provider_payment_id: string | null
          reference: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bill_id: string
          created_at?: string
          id?: string
          note?: string | null
          provider: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          reference?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          bill_id?: string
          created_at?: string
          id?: string
          note?: string | null
          provider?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          reference?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      recipe_ingredients: {
        Row: {
          id: string
          inventory_item_id: string
          menu_item_id: string
          quantity: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          inventory_item_id: string
          menu_item_id: string
          quantity: number
        }
        Update: {
          id?: string
          inventory_item_id?: string
          menu_item_id?: string
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "recipe_ingredients_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_ingredients_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_settings: {
        Row: {
          auto_confirm_orders: boolean
          cash_enabled: boolean
          default_prep_minutes: number
          google_review_url: string
          id: number
          notify_low_stock: boolean
          notify_new_order: boolean
          notify_payment: boolean
          notify_waiter_request: boolean
          online_ordering_enabled: boolean
          online_payment_enabled: boolean
          qr_ordering_enabled: boolean
          service_charge_percent: number
          stock_deduct_on: string
          tax_percent: number
          updated_at: string
          whatsapp_order_updates: boolean
          whatsapp_review_requests: boolean
          wifi_enabled: boolean
          wifi_password: string
          wifi_ssid: string
        }
        ComputedFields: never
        Insert: {
          auto_confirm_orders?: boolean
          cash_enabled?: boolean
          default_prep_minutes?: number
          google_review_url?: string
          id?: number
          notify_low_stock?: boolean
          notify_new_order?: boolean
          notify_payment?: boolean
          notify_waiter_request?: boolean
          online_ordering_enabled?: boolean
          online_payment_enabled?: boolean
          qr_ordering_enabled?: boolean
          service_charge_percent?: number
          stock_deduct_on?: string
          tax_percent?: number
          updated_at?: string
          whatsapp_order_updates?: boolean
          whatsapp_review_requests?: boolean
          wifi_enabled?: boolean
          wifi_password?: string
          wifi_ssid?: string
        }
        Update: {
          auto_confirm_orders?: boolean
          cash_enabled?: boolean
          default_prep_minutes?: number
          google_review_url?: string
          id?: number
          notify_low_stock?: boolean
          notify_new_order?: boolean
          notify_payment?: boolean
          notify_waiter_request?: boolean
          online_ordering_enabled?: boolean
          online_payment_enabled?: boolean
          qr_ordering_enabled?: boolean
          service_charge_percent?: number
          stock_deduct_on?: string
          tax_percent?: number
          updated_at?: string
          whatsapp_order_updates?: boolean
          whatsapp_review_requests?: boolean
          wifi_enabled?: boolean
          wifi_password?: string
          wifi_ssid?: string
        }
        Relationships: []
      }
      restaurants: {
        Row: {
          address: string
          business_hours: string
          closing_time: string
          email: string
          gstin: string
          id: number
          is_open: boolean
          logo_url: string | null
          name: string
          opening_time: string
          phone: string
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          business_hours?: string
          closing_time?: string
          email?: string
          gstin?: string
          id?: number
          is_open?: boolean
          logo_url?: string | null
          name?: string
          opening_time?: string
          phone?: string
          tagline?: string
          updated_at?: string
        }
        Update: {
          address?: string
          business_hours?: string
          closing_time?: string
          email?: string
          gstin?: string
          id?: number
          is_open?: boolean
          logo_url?: string | null
          name?: string
          opening_time?: string
          phone?: string
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff_attendance: {
        Row: {
          clock_in: string
          clock_out: string | null
          id: string
          staff_id: string
        }
        ComputedFields: never
        Insert: {
          clock_in?: string
          clock_out?: string | null
          id?: string
          staff_id: string
        }
        Update: {
          clock_in?: string
          clock_out?: string | null
          id?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_attendance_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_members: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          is_sample: boolean
          name: string
          phone: string
          role: string
          shift_end: string | null
          shift_start: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_sample?: boolean
          name: string
          phone?: string
          role: string
          shift_end?: string | null
          shift_start?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_sample?: boolean
          name?: string
          phone?: string
          role?: string
          shift_end?: string | null
          shift_start?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      table_qr_tokens: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          table_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          table_id: string
          token?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          table_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_qr_tokens_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      tables: {
        Row: {
          capacity: number
          created_at: string
          id: string
          number: number
          status: string
          waiter_id: string | null
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          created_at?: string
          id?: string
          number: number
          status?: string
          waiter_id?: string | null
        }
        Update: {
          capacity?: number
          created_at?: string
          id?: string
          number?: number
          status?: string
          waiter_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tables_waiter_id_fkey"
            columns: ["waiter_id"]
            isOneToOne: false
            referencedRelation: "staff_members"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waiter_requests: {
        Row: {
          created_at: string
          handled_by_name: string | null
          id: string
          is_sample: boolean
          note: string | null
          request_type: string
          status: string
          table_id: string
          table_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handled_by_name?: string | null
          id?: string
          is_sample?: boolean
          note?: string | null
          request_type: string
          status?: string
          table_id: string
          table_number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          handled_by_name?: string | null
          id?: string
          is_sample?: boolean
          note?: string | null
          request_type?: string
          status?: string
          table_id?: string
          table_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "waiter_requests_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          attempts: number
          bill_id: string | null
          created_at: string
          delivered_at: string | null
          error: string | null
          failed_at: string | null
          id: string
          kind: string
          next_attempt_at: string
          order_id: string | null
          provider_message_id: string | null
          read_at: string | null
          sent_at: string | null
          status: string
          to_phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          bill_id?: string | null
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          failed_at?: string | null
          id?: string
          kind: string
          next_attempt_at?: string
          order_id?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          to_phone: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          bill_id?: string | null
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          failed_at?: string | null
          id?: string
          kind?: string
          next_attempt_at?: string
          order_id?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          to_phone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_webhook_events: {
        Row: {
          attempts: number
          delivery_id: string
          event: string
          id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          received_at: string
          status_message_ids: string[]
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          delivery_id: string
          event: string
          id?: string
          next_attempt_at?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
          status_message_ids?: string[]
        }
        Update: {
          attempts?: number
          delivery_id?: string
          event?: string
          id?: string
          next_attempt_at?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
          status_message_ids?: string[]
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _apply_order_status: {
        Args: {
          _actor_id: string
          _actor_name: string
          _order_id: string
          _reason: string
          _status: string
        }
        Returns: undefined
      }
      _create_bill_for_table: { Args: { _table_id: string }; Returns: string }
      _mark_bill_paid: {
        Args: {
          _actor: string
          _bill_id: string
          _method: string
          _provider: string
          _provider_order_id: string
          _provider_payment_id: string
        }
        Returns: undefined
      }
      _recalc_bill: { Args: { _bill_id: string }; Returns: undefined }
      _whatsapp_apply_status: {
        Args: {
          _at: string
          _error: string
          _message_id: string
          _status: string
        }
        Returns: boolean
      }
      _whatsapp_claim: {
        Args: { _limit: number }
        Returns: {
          attempts: number
          bill_id: string | null
          created_at: string
          delivered_at: string | null
          error: string | null
          failed_at: string | null
          id: string
          kind: string
          next_attempt_at: string
          order_id: string | null
          provider_message_id: string | null
          read_at: string | null
          sent_at: string | null
          status: string
          to_phone: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "whatsapp_messages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      actor_name: { Args: Record<PropertyKey, never>; Returns: string }
      attach_order_phone: {
        Args: { _order_token: string; _phone: string }
        Returns: undefined
      }
      call_waiter: {
        Args: { _note?: string; _token: string; _type: string }
        Returns: Json
      }
      choose_bill_payment: {
        Args: { _method: string; _token: string }
        Returns: undefined
      }
      clear_sample_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_bill: { Args: { _token: string }; Returns: Json }
      get_order: { Args: { _token: string }; Returns: Json }
      get_table_context: { Args: { _token: string }; Returns: Json }
      has_any_role: {
        Args: { _roles: Database["public"]["Enums"]["app_role"][] }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      new_token: { Args: Record<PropertyKey, never>; Returns: string }
      place_order: {
        Args: {
          _customer_name?: string
          _items: Json
          _notes?: string
          _payment_preference: string
          _token: string
        }
        Returns: Json
      }
      request_bill: { Args: { _token: string }; Returns: Json }
      request_bill_by_order: { Args: { _order_token: string }; Returns: Json }
      staff_adjust_stock: {
        Args: {
          _item_id: string
          _note?: string
          _quantity: number
          _supplier?: string
          _type: string
          _unit_cost?: number
        }
        Returns: undefined
      }
      staff_apply_discount: {
        Args: { _amount: number; _bill_id: string }
        Returns: undefined
      }
      staff_assign_kitchen: {
        Args: { _order_id: string; _staff_id: string }
        Returns: undefined
      }
      staff_clock: {
        Args: { _action: string; _staff_id: string }
        Returns: undefined
      }
      staff_confirm_cash_payment: {
        Args: { _bill_id: string }
        Returns: undefined
      }
      staff_generate_bill: { Args: { _table_id: string }; Returns: string }
      staff_regenerate_qr: { Args: { _table_id: string }; Returns: string }
      staff_set_order_status: {
        Args: { _order_id: string; _reason?: string; _status: string }
        Returns: undefined
      }
      staff_toggle_item_prepared: {
        Args: { _item_id: string; _prepared: boolean }
        Returns: undefined
      }
      submit_feedback: {
        Args: {
          _ambience: number
          _bill_token: string
          _comment?: string
          _food: number
          _overall: number
          _service: number
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "owner" | "manager" | "kitchen" | "waiter" | "cashier"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["owner", "manager", "kitchen", "waiter", "cashier"],
    },
  },
} as const
