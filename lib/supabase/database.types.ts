
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "approval_events": {
                  Row: {
                    "action": Database["public"]['Enums']["approval_action"],"comment": string | null,"created_at": string,"customer_name": string | null,"id": string,"ip": unknown,"link_id": string | null,"pin_x": number | null,"pin_y": number | null,"proof_id": string,"shop_id": string,"user_agent": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["approval_action"],"comment"?: string | null,"created_at"?: string,"customer_name"?: string | null,"id"?: string,"ip"?: unknown,"link_id"?: string | null,"pin_x"?: number | null,"pin_y"?: number | null,"proof_id": string,"shop_id": string,"user_agent"?: string | null
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["approval_action"],"comment"?: string | null,"created_at"?: string,"customer_name"?: string | null,"id"?: string,"ip"?: unknown,"link_id"?: string | null,"pin_x"?: number | null,"pin_y"?: number | null,"proof_id"?: string,"shop_id"?: string,"user_agent"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "approval_events_link_id_fkey"
      columns: ["link_id"]
isOneToOne: false
      referencedRelation: "approval_links"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "approval_events_proof_id_shop_id_fkey"
      columns: ["proof_id","shop_id"]
isOneToOne: false
      referencedRelation: "proofs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "approval_events_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"approval_links": {
                  Row: {
                    "created_at": string,"created_by": string | null,"emailed_to": string | null,"expires_at": string,"id": string,"proof_id": string,"reminder_sent_at": string | null,"revoked": boolean,"shop_id": string,"token_hash": string,"updated_at": string,"approval_link_state": string | null
                  }
                  ComputedFields: "approval_link_state"
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"emailed_to"?: string | null,"expires_at": string,"id"?: string,"proof_id": string,"reminder_sent_at"?: string | null,"revoked"?: boolean,"shop_id": string,"token_hash": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"emailed_to"?: string | null,"expires_at"?: string,"id"?: string,"proof_id"?: string,"reminder_sent_at"?: string | null,"revoked"?: boolean,"shop_id"?: string,"token_hash"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "approval_links_proof_id_shop_id_fkey"
      columns: ["proof_id","shop_id"]
isOneToOne: false
      referencedRelation: "proofs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "approval_links_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "billing_address": string | null,"contact_name": string | null,"created_at": string,"email": string | null,"id": string,"name": string,"notes": string | null,"phone": string | null,"shop_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_address"?: string | null,"contact_name"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"phone"?: string | null,"shop_id": string,"updated_at"?: string
                  }
                  Update: {
                    "billing_address"?: string | null,"contact_name"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"phone"?: string | null,"shop_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"job_counters": {
                  Row: {
                    "last_number": number,"shop_id": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "last_number"?: number,"shop_id": string,"year": number
                  }
                  Update: {
                    "last_number"?: number,"shop_id"?: string,"year"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_counters_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "assigned_to": string | null,"created_at": string,"customer_id": string,"due_date": string | null,"id": string,"job_number": string,"notes": string | null,"shop_id": string,"site_id": string | null,"status": Database["public"]['Enums']["job_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"created_at"?: string,"customer_id": string,"due_date"?: string | null,"id"?: string,"job_number"?: string,"notes"?: string | null,"shop_id": string,"site_id"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "assigned_to"?: string | null,"created_at"?: string,"customer_id"?: string,"due_date"?: string | null,"id"?: string,"job_number"?: string,"notes"?: string | null,"shop_id"?: string,"site_id"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "jobs_customer_id_shop_id_fkey"
      columns: ["customer_id","shop_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "jobs_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "jobs_site_id_shop_id_fkey"
      columns: ["site_id","shop_id"]
isOneToOne: false
      referencedRelation: "sites"
      referencedColumns: ["id","shop_id"]
    }
                  ]
                },"proofs": {
                  Row: {
                    "artwork_height_mm": number | null,"artwork_kind": Database["public"]['Enums']["artwork_kind"] | null,"artwork_name": string | null,"artwork_path": string | null,"artwork_px_height": number | null,"artwork_px_width": number | null,"artwork_width_mm": number | null,"created_at": string,"created_by": string | null,"disclaimer": string | null,"id": string,"job_id": string,"locked": boolean,"mockup_photo_path": string | null,"mockup_placement": Json | null,"pdf_path": string | null,"preview_path": string | null,"revision": string,"shop_id": string,"status": Database["public"]['Enums']["proof_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "artwork_height_mm"?: number | null,"artwork_kind"?: Database["public"]['Enums']["artwork_kind"] | null,"artwork_name"?: string | null,"artwork_path"?: string | null,"artwork_px_height"?: number | null,"artwork_px_width"?: number | null,"artwork_width_mm"?: number | null,"created_at"?: string,"created_by"?: string | null,"disclaimer"?: string | null,"id"?: string,"job_id": string,"locked"?: boolean,"mockup_photo_path"?: string | null,"mockup_placement"?: Json | null,"pdf_path"?: string | null,"preview_path"?: string | null,"revision"?: string,"shop_id": string,"status"?: Database["public"]['Enums']["proof_status"],"updated_at"?: string
                  }
                  Update: {
                    "artwork_height_mm"?: number | null,"artwork_kind"?: Database["public"]['Enums']["artwork_kind"] | null,"artwork_name"?: string | null,"artwork_path"?: string | null,"artwork_px_height"?: number | null,"artwork_px_width"?: number | null,"artwork_width_mm"?: number | null,"created_at"?: string,"created_by"?: string | null,"disclaimer"?: string | null,"id"?: string,"job_id"?: string,"locked"?: boolean,"mockup_photo_path"?: string | null,"mockup_placement"?: Json | null,"pdf_path"?: string | null,"preview_path"?: string | null,"revision"?: string,"shop_id"?: string,"status"?: Database["public"]['Enums']["proof_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "proofs_job_id_shop_id_fkey"
      columns: ["job_id","shop_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "proofs_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_invites": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"id": string,"invited_by": string | null,"role": Database["public"]['Enums']["member_role"],"shop_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"id"?: string,"invited_by"?: string | null,"role": Database["public"]['Enums']["member_role"],"shop_id": string,"updated_at"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"invited_by"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"shop_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_invites_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shop_members": {
                  Row: {
                    "created_at": string,"email": string | null,"id": string,"role": Database["public"]['Enums']["member_role"],"shop_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"role": Database["public"]['Enums']["member_role"],"shop_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"role"?: Database["public"]['Enums']["member_role"],"shop_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shop_members_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"shops": {
                  Row: {
                    "address": string | null,"approval_expiry_days": number,"approval_reminder_days": number,"created_at": string,"currency": string,"id": string,"is_demo": boolean,"job_prefix": string,"logo_path": string | null,"name": string,"proof_disclaimer": string,"tax_name": string,"tax_rate": number,"units": Database["public"]['Enums']["length_units"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"approval_expiry_days"?: number,"approval_reminder_days"?: number,"created_at"?: string,"currency"?: string,"id"?: string,"is_demo"?: boolean,"job_prefix"?: string,"logo_path"?: string | null,"name": string,"proof_disclaimer"?: string,"tax_name"?: string,"tax_rate"?: number,"units"?: Database["public"]['Enums']["length_units"],"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"approval_expiry_days"?: number,"approval_reminder_days"?: number,"created_at"?: string,"currency"?: string,"id"?: string,"is_demo"?: boolean,"job_prefix"?: string,"logo_path"?: string | null,"name"?: string,"proof_disclaimer"?: string,"tax_name"?: string,"tax_rate"?: number,"units"?: Database["public"]['Enums']["length_units"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sign_item_materials": {
                  Row: {
                    "colour_code": string | null,"coverage": Database["public"]['Enums']["material_coverage"],"coverage_pct": number | null,"created_at": string,"id": string,"material_name": string,"product_id": string | null,"shop_id": string,"sign_item_id": string,"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "colour_code"?: string | null,"coverage"?: Database["public"]['Enums']["material_coverage"],"coverage_pct"?: number | null,"created_at"?: string,"id"?: string,"material_name": string,"product_id"?: string | null,"shop_id": string,"sign_item_id": string,"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "colour_code"?: string | null,"coverage"?: Database["public"]['Enums']["material_coverage"],"coverage_pct"?: number | null,"created_at"?: string,"id"?: string,"material_name"?: string,"product_id"?: string | null,"shop_id"?: string,"sign_item_id"?: string,"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sign_item_materials_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sign_item_materials_sign_item_id_shop_id_fkey"
      columns: ["sign_item_id","shop_id"]
isOneToOne: false
      referencedRelation: "sign_items"
      referencedColumns: ["id","shop_id"]
    }
                  ]
                },"sign_items": {
                  Row: {
                    "created_at": string,"fixing": string | null,"height_mm": number,"id": string,"name": string,"notes": string | null,"proof_id": string,"qty": number,"shop_id": string,"sort": number,"updated_at": string,"width_mm": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"fixing"?: string | null,"height_mm": number,"id"?: string,"name": string,"notes"?: string | null,"proof_id": string,"qty"?: number,"shop_id": string,"sort"?: number,"updated_at"?: string,"width_mm": number
                  }
                  Update: {
                    "created_at"?: string,"fixing"?: string | null,"height_mm"?: number,"id"?: string,"name"?: string,"notes"?: string | null,"proof_id"?: string,"qty"?: number,"shop_id"?: string,"sort"?: number,"updated_at"?: string,"width_mm"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "sign_items_proof_id_shop_id_fkey"
      columns: ["proof_id","shop_id"]
isOneToOne: false
      referencedRelation: "proofs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "sign_items_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"sites": {
                  Row: {
                    "address": string,"created_at": string,"customer_id": string,"id": string,"notes": string | null,"shop_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"created_at"?: string,"customer_id": string,"id"?: string,"notes"?: string | null,"shop_id": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"created_at"?: string,"customer_id"?: string,"id"?: string,"notes"?: string | null,"shop_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sites_customer_id_shop_id_fkey"
      columns: ["customer_id","shop_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "sites_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_my_invites":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"answerable_link":
{ Args: { "p_token_hash": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"emailed_to": string | null,
"expires_at": string,
"id": string,
"proof_id": string,
"reminder_sent_at": string | null,
"revoked": boolean,
"shop_id": string,
"token_hash": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "approval_links"
        isOneToOne: true
        isSetofReturn: false
      } },
"approval_link_for":
{ Args: { "p_token_hash": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"emailed_to": string | null,
"expires_at": string,
"id": string,
"proof_id": string,
"reminder_sent_at": string | null,
"revoked": boolean,
"shop_id": string,
"token_hash": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "approval_links"
        isOneToOne: true
        isSetofReturn: false
      } },
"approval_link_state":
{ Args: { "l": Omit<Database["public"]['Tables']["approval_links"]['Row'], Database["public"]['Tables']["approval_links"]['ComputedFields']> }; Returns: string
                           },
"approval_page":
{ Args: { "p_token_hash": string }; Returns: Json
                           },
"approve_proof":
{ Args: { "p_ip": unknown,"p_name": string,"p_token_hash": string,"p_user_agent": string }; Returns: string
                           },
"can_see_job":
{ Args: { "p_job": string }; Returns: boolean
                           },
"create_shop":
{ Args: { "p_currency"?: string,"p_name": string,"p_tax_name"?: string,"p_tax_rate"?: number,"p_units"?: Database["public"]['Enums']["length_units"] }; Returns: string
                           },
"has_shop_role":
{ Args: { "p_roles": (Database["public"]['Enums']["member_role"])[],"p_shop": string }; Returns: boolean
                           },
"is_shop_member":
{ Args: { "p_shop": string }; Returns: boolean
                           },
"job_has_approved_proof":
{ Args: { "p_job": string }; Returns: boolean
                           },
"job_status_move_allowed":
{ Args: { "p_from": Database["public"]['Enums']["job_status"],"p_to": Database["public"]['Enums']["job_status"] }; Returns: boolean
                           },
"new_proof_revision":
{ Args: { "p_copy_from"?: string,"p_job": string }; Returns: string
                           },
"record_proof_view":
{ Args: { "p_ip": unknown,"p_token_hash": string,"p_user_agent": string }; Returns: undefined
                           },
"request_proof_changes":
{ Args: { "p_comments": Json,"p_ip": unknown,"p_name": string,"p_token_hash": string,"p_user_agent": string }; Returns: string
                           },
"revision_index":
{ Args: { "p_letter": string }; Returns: number
                           },
"revision_letter":
{ Args: { "p_index": number }; Returns: string
                           },
"revoke_approval_link":
{ Args: { "p_link": string }; Returns: undefined
                           },
"send_proof":
{ Args: { "p_email"?: string,"p_proof": string,"p_token_hash": string }; Returns: string
                           },
"storage_shop_id":
{ Args: { "p_name": string }; Returns: string
                           }
          }
          Enums: {
            "approval_action": "viewed"|"approved"|"changes_requested","artwork_kind": "pdf"|"svg"|"png"|"jpg","job_status": "enquiry"|"quoted"|"proofing"|"approved"|"in_production"|"installed"|"invoiced"|"cancelled","length_units": "mm"|"in","material_coverage": "full_face"|"lettering"|"backing"|"frame","member_role": "owner"|"office"|"designer"|"installer","proof_status": "draft"|"sent"|"changes_requested"|"approved"|"superseded"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "approval_action": ["viewed", "approved", "changes_requested"],"artwork_kind": ["pdf", "svg", "png", "jpg"],"job_status": ["enquiry", "quoted", "proofing", "approved", "in_production", "installed", "invoiced", "cancelled"],"length_units": ["mm", "in"],"material_coverage": ["full_face", "lettering", "backing", "frame"],"member_role": ["owner", "office", "designer", "installer"],"proof_status": ["draft", "sent", "changes_requested", "approved", "superseded"]
          }
        }
} as const
