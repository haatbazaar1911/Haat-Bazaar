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
      admin_audit_logs: {
        Row: {
          action: string
          admin_id: string
          after_data: Json | null
          before_data: Json | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          admin_id?: string
          after_data?: Json | null
          before_data?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogue_products: {
        Row: {
          category_id: string | null
          created_at: string
          created_by: string | null
          default_unit: string
          id: string
          image_path: string | null
          is_active: boolean
          sku: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          default_unit?: string
          id?: string
          image_path?: string | null
          is_active?: boolean
          sku?: string | null
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          default_unit?: string
          id?: string
          image_path?: string | null
          is_active?: boolean
          sku?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalogue_products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogue_products_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          icon: string | null
          id: string
          is_active: boolean
          parent_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          icon?: string | null
          id?: string
          is_active?: boolean
          parent_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          icon?: string | null
          id?: string
          is_active?: boolean
          parent_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_translations: {
        Row: {
          category_id: string
          id: string
          locale: string
          name: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          id?: string
          locale: string
          name: string
        }
        Update: {
          category_id?: string
          id?: string
          locale?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_translations_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      checkouts: {
        Row: {
          address_id: string | null
          created_at: string
          customer_id: string
          customer_note: string | null
          delivery_charge: number
          delivery_snapshot: NonNullable<Json>
          id: string
          market_id: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          status: Database["public"]["Enums"]["checkout_status"]
          subtotal: number
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          address_id?: string | null
          created_at?: string
          customer_id: string
          customer_note?: string | null
          delivery_charge?: number
          delivery_snapshot?: NonNullable<Json>
          id?: string
          market_id: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          status?: Database["public"]["Enums"]["checkout_status"]
          subtotal: number
          total_amount: number
        }
        Update: {
          address_id?: string | null
          created_at?: string
          customer_id?: string
          customer_note?: string | null
          delivery_charge?: number
          delivery_snapshot?: NonNullable<Json>
          id?: string
          market_id?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          status?: Database["public"]["Enums"]["checkout_status"]
          subtotal?: number
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "checkouts_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "customer_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkouts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkouts_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          address_line: string
          created_at: string
          customer_id: string
          delivery_instructions: string | null
          district: string
          id: string
          label: string
          landmark: string | null
          market_id: string | null
          phone: string
          recipient_name: string
          village: string
        }
        ComputedFields: never
        Insert: {
          address_line: string
          created_at?: string
          customer_id: string
          delivery_instructions?: string | null
          district: string
          id?: string
          label?: string
          landmark?: string | null
          market_id?: string | null
          phone: string
          recipient_name: string
          village: string
        }
        Update: {
          address_line?: string
          created_at?: string
          customer_id?: string
          delivery_instructions?: string | null
          district?: string
          id?: string
          label?: string
          landmark?: string | null
          market_id?: string | null
          phone?: string
          recipient_name?: string
          village?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_addresses_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      deliveries: {
        Row: {
          assigned_at: string | null
          cod_collected: number
          created_at: string
          delivered_at: string | null
          delivery_note: string | null
          delivery_snapshot: NonNullable<Json>
          id: string
          order_id: string
          partner_id: string | null
          picked_up_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          cod_collected?: number
          created_at?: string
          delivered_at?: string | null
          delivery_note?: string | null
          delivery_snapshot?: NonNullable<Json>
          id?: string
          order_id: string
          partner_id?: string | null
          picked_up_at?: string | null
          status?: string
        }
        Update: {
          assigned_at?: string | null
          cod_collected?: number
          created_at?: string
          delivered_at?: string | null
          delivery_note?: string | null
          delivery_snapshot?: NonNullable<Json>
          id?: string
          order_id?: string
          partner_id?: string | null
          picked_up_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deliveries_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      market_translations: {
        Row: {
          id: string
          locale: string
          market_id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          locale: string
          market_id: string
          name: string
        }
        Update: {
          id?: string
          locale?: string
          market_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "market_translations_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      markets: {
        Row: {
          created_at: string
          district: string
          id: string
          is_active: boolean
          name: string
          slug: string
          village: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          district: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          village: string
        }
        Update: {
          created_at?: string
          district?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          village?: string
        }
        Relationships: []
      }
      market_delivery_coverage: {
        Row: {
          is_verified: boolean
          market_id: string
          notes: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          is_verified?: boolean
          market_id: string
          notes?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          is_verified?: boolean
          market_id?: string
          notes?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "market_delivery_coverage_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: true
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor_id: string | null
          checkout_id: string | null
          created_at: string
          event_type: string
          from_status: string | null
          id: string
          note: string | null
          order_id: string | null
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          checkout_id?: string | null
          created_at?: string
          event_type: string
          from_status?: string | null
          id?: string
          note?: string | null
          order_id?: string | null
          to_status?: string | null
        }
        Update: {
          actor_id?: string | null
          checkout_id?: string | null
          created_at?: string
          event_type?: string
          from_status?: string | null
          id?: string
          note?: string | null
          order_id?: string | null
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_checkout_id_fkey"
            columns: ["checkout_id"]
            isOneToOne: false
            referencedRelation: "checkouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          line_total: number
          listing_id: string | null
          order_id: string
          product_id: string | null
          product_name_snapshot: string
          quantity: number
          unit_price: number
          unit_snapshot: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          line_total: number
          listing_id?: string | null
          order_id: string
          product_id?: string | null
          product_name_snapshot: string
          quantity: number
          unit_price: number
          unit_snapshot: string
        }
        Update: {
          id?: string
          line_total?: number
          listing_id?: string | null
          order_id?: string
          product_id?: string | null
          product_name_snapshot?: string
          quantity?: number
          unit_price?: number
          unit_snapshot?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "shop_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "catalogue_products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          checkout_id: string
          created_at: string
          id: string
          packed_at: string | null
          shop_id: string
          shop_note: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          checkout_id: string
          created_at?: string
          id?: string
          packed_at?: string | null
          shop_id: string
          shop_note?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
        }
        Update: {
          accepted_at?: string | null
          checkout_id?: string
          created_at?: string
          id?: string
          packed_at?: string | null
          shop_id?: string
          shop_note?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_checkout_id_fkey"
            columns: ["checkout_id"]
            isOneToOne: false
            referencedRelation: "checkouts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      product_submissions: {
        Row: {
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          image_path: string | null
          locale: string
          name: string
          product_id: string | null
          proposed_unit: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          shop_id: string
          status: Database["public"]["Enums"]["submission_status"]
          submitted_by: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          locale?: string
          name: string
          product_id?: string | null
          proposed_unit?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          shop_id: string
          status?: Database["public"]["Enums"]["submission_status"]
          submitted_by: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          locale?: string
          name?: string
          product_id?: string | null
          proposed_unit?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          shop_id?: string
          status?: Database["public"]["Enums"]["submission_status"]
          submitted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_submissions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_submissions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "catalogue_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_submissions_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_submissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_translations: {
        Row: {
          description: string | null
          id: string
          locale: string
          name: string
          product_id: string
          search_aliases: string[]
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          id?: string
          locale: string
          name: string
          product_id: string
          search_aliases?: string[]
        }
        Update: {
          description?: string | null
          id?: string
          locale?: string
          name?: string
          product_id?: string
          search_aliases?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "product_translations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "catalogue_products"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          phone: string | null
          preferred_language: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          preferred_language?: string
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          preferred_language?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_listings: {
        Row: {
          created_at: string
          id: string
          is_available: boolean
          price: number
          product_id: string
          shop_id: string
          status: Database["public"]["Enums"]["listing_status"]
          stock_quantity: number
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_available?: boolean
          price: number
          product_id: string
          shop_id: string
          status?: Database["public"]["Enums"]["listing_status"]
          stock_quantity?: number
          unit: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_available?: boolean
          price?: number
          product_id?: string
          shop_id?: string
          status?: Database["public"]["Enums"]["listing_status"]
          stock_quantity?: number
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_listings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "catalogue_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_listings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_members: {
        Row: {
          created_at: string
          membership_role: string
          shop_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          membership_role?: string
          shop_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          membership_role?: string
          shop_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_members_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_open: boolean
          market_id: string
          name: string
          owner_name: string | null
          phone: string | null
          slug: string
          status: Database["public"]["Enums"]["shop_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_open?: boolean
          market_id: string
          name: string
          owner_name?: string | null
          phone?: string | null
          slug: string
          status?: Database["public"]["Enums"]["shop_status"]
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_open?: boolean
          market_id?: string
          name?: string
          owner_name?: string | null
          phone?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["shop_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shops_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shops_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "markets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_assign_delivery: {
        Args: { p_order_id: string; p_partner_id: string }
        Returns: string
      }
      admin_cancel_order: {
        Args: { p_order_id: string; p_note?: string | null }
        Returns: undefined
      }
      admin_create_catalogue_product: {
        Args: {
          p_category_id?: string
          p_description?: string
          p_locale: string
          p_name: string
          p_unit: string
        }
        Returns: string
      }
      admin_create_category: {
        Args: { p_icon?: string; p_locale?: string; p_name: string }
        Returns: string
      }
      admin_create_market: {
        Args: { p_district: string; p_name: string; p_village: string }
        Returns: string
      }
      admin_list_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          id: string
          phone: string
          role: string
        }[]
      }
      admin_list_shops: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          name: string
          owner_name: string
          phone: string
          status: Database["public"]["Enums"]["shop_status"]
        }[]
      }
      admin_review_product_submission: {
        Args: {
          decision: Database["public"]["Enums"]["submission_status"]
          review_note?: string
          target_submission: string
        }
        Returns: string
      }
      admin_review_shop: {
        Args: {
          decision: Database["public"]["Enums"]["shop_status"]
          review_note?: string
          target_shop: string
        }
        Returns: undefined
      }
      admin_set_listing_status: {
        Args: {
          p_listing_id: string
          p_status: Database["public"]["Enums"]["listing_status"]
        }
        Returns: undefined
      }
      admin_set_market_active: {
        Args: { p_is_active: boolean; p_market_id: string }
        Returns: undefined
      }
      admin_set_market_delivery_coverage: {
        Args: { p_is_verified: boolean; p_market_id: string; p_notes?: string | null }
        Returns: undefined
      }
      admin_set_profile_role: {
        Args: { p_role: string; p_user_id: string }
        Returns: undefined
      }
      create_customer_checkout: {
        Args: {
          p_address_id: string
          p_customer_note?: string
          p_items: Json
          p_locale?: string
          p_market_id: string
        }
        Returns: string
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_assigned_delivery_partner: {
        Args: { target_order: string }
        Returns: boolean
      }
      is_shop_member: { Args: { target_shop: string }; Returns: boolean }
      partner_update_delivery: {
        Args: {
          collected_amount?: number
          next_status: string
          note?: string
          target_order: string
        }
        Returns: undefined
      }
      shop_update_profile: {
        Args: {
          p_address: string
          p_description: string
          p_is_open: boolean
          p_name: string
          p_owner_name: string
          p_phone: string
          p_shop_id: string
        }
        Returns: undefined
      }
      shop_update_order: {
        Args: {
          next_status: Database["public"]["Enums"]["order_status"]
          note?: string
          target_order: string
        }
        Returns: undefined
      }
      submit_shop_application: {
        Args: {
          p_address: string
          p_description?: string
          p_market_id: string
          p_owner_name: string
          p_phone: string
          p_shop_name: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "customer" | "shopkeeper" | "delivery_partner" | "admin"
      checkout_status:
        | "placed"
        | "partially_accepted"
        | "accepted"
        | "preparing"
        | "ready_for_delivery"
        | "out_for_delivery"
        | "completed"
        | "cancelled"
      listing_status: "active" | "paused" | "suspended" | "out_of_stock"
      order_status:
        | "pending"
        | "accepted"
        | "rejected"
        | "packing"
        | "packed"
        | "assigned"
        | "picked_up"
        | "out_for_delivery"
        | "delivered"
        | "cancelled"
      payment_method: "cod"
      payment_status: "pending" | "collected" | "settled" | "failed"
      shop_status: "pending" | "approved" | "suspended" | "rejected"
      submission_status: "pending" | "approved" | "rejected"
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
      app_role: ["customer", "shopkeeper", "delivery_partner", "admin"],
      checkout_status: [
        "placed",
        "partially_accepted",
        "accepted",
        "preparing",
        "ready_for_delivery",
        "out_for_delivery",
        "completed",
        "cancelled",
      ],
      listing_status: ["active", "paused", "suspended", "out_of_stock"],
      order_status: [
        "pending",
        "accepted",
        "rejected",
        "packing",
        "packed",
        "assigned",
        "picked_up",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      payment_method: ["cod"],
      payment_status: ["pending", "collected", "settled", "failed"],
      shop_status: ["pending", "approved", "suspended", "rejected"],
      submission_status: ["pending", "approved", "rejected"],
    },
  },
} as const
