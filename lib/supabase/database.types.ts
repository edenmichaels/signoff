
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
                },"install_checklists": {
                  Row: {
                    "created_at": string,"finished_at": string | null,"finished_by": string | null,"id": string,"items": NonNullable<Json>,"job_id": string,"shop_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"finished_at"?: string | null,"finished_by"?: string | null,"id"?: string,"items"?: NonNullable<Json>,"job_id": string,"shop_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"finished_at"?: string | null,"finished_by"?: string | null,"id"?: string,"items"?: NonNullable<Json>,"job_id"?: string,"shop_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "install_checklists_job_id_shop_id_fkey"
      columns: ["job_id","shop_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "install_checklists_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"install_signoffs": {
                  Row: {
                    "id": string,"job_id": string,"proof_id": string | null,"recorded_by": string | null,"shop_id": string,"signature_path": string,"signed_at": string,"signed_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"job_id": string,"proof_id"?: string | null,"recorded_by"?: string | null,"shop_id": string,"signature_path": string,"signed_at"?: string,"signed_name": string
                  }
                  Update: {
                    "id"?: string,"job_id"?: string,"proof_id"?: string | null,"recorded_by"?: string | null,"shop_id"?: string,"signature_path"?: string,"signed_at"?: string,"signed_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "install_signoffs_job_id_shop_id_fkey"
      columns: ["job_id","shop_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "install_signoffs_proof_id_shop_id_fkey"
      columns: ["proof_id","shop_id"]
isOneToOne: false
      referencedRelation: "proofs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "install_signoffs_shop_id_fkey"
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
                },"job_materials": {
                  Row: {
                    "created_at": string,"id": string,"in_rack": boolean,"job_id": string,"note": string | null,"order_line_id": string | null,"product_id": string,"proof_id": string | null,"qty": number,"shop_id": string,"unit": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"in_rack"?: boolean,"job_id": string,"note"?: string | null,"order_line_id"?: string | null,"product_id": string,"proof_id"?: string | null,"qty": number,"shop_id": string,"unit": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"in_rack"?: boolean,"job_id"?: string,"note"?: string | null,"order_line_id"?: string | null,"product_id"?: string,"proof_id"?: string | null,"qty"?: number,"shop_id"?: string,"unit"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_materials_job_id_shop_id_fkey"
      columns: ["job_id","shop_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "job_materials_order_line_id_fkey"
      columns: ["order_line_id"]
isOneToOne: false
      referencedRelation: "material_order_lines"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "job_materials_product_id_shop_id_fkey"
      columns: ["product_id","shop_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "job_materials_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"job_photos": {
                  Row: {
                    "created_at": string,"id": string,"job_id": string,"note": string | null,"path": string,"shop_id": string,"stage": string,"taken_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"job_id": string,"note"?: string | null,"path": string,"shop_id": string,"stage": string,"taken_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"job_id"?: string,"note"?: string | null,"path"?: string,"shop_id"?: string,"stage"?: string,"taken_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_photos_job_id_shop_id_fkey"
      columns: ["job_id","shop_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "job_photos_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "assigned_to": string | null,"created_at": string,"customer_id": string,"deposit_paid_amount": number | null,"deposit_paid_at": string | null,"due_date": string | null,"id": string,"install_date": string | null,"is_curved": boolean,"is_outdoor": boolean,"job_number": string,"job_type": string,"notes": string | null,"shop_id": string,"site_id": string | null,"status": Database["public"]['Enums']["job_status"],"title": string,"updated_at": string,"vehicle_colour": string | null,"vehicle_make_model": string | null,"vehicle_rego": string | null,"wrap_coverage": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "assigned_to"?: string | null,"created_at"?: string,"customer_id": string,"deposit_paid_amount"?: number | null,"deposit_paid_at"?: string | null,"due_date"?: string | null,"id"?: string,"install_date"?: string | null,"is_curved"?: boolean,"is_outdoor"?: boolean,"job_number"?: string,"job_type"?: string,"notes"?: string | null,"shop_id": string,"site_id"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"title": string,"updated_at"?: string,"vehicle_colour"?: string | null,"vehicle_make_model"?: string | null,"vehicle_rego"?: string | null,"wrap_coverage"?: string | null
                  }
                  Update: {
                    "assigned_to"?: string | null,"created_at"?: string,"customer_id"?: string,"deposit_paid_amount"?: number | null,"deposit_paid_at"?: string | null,"due_date"?: string | null,"id"?: string,"install_date"?: string | null,"is_curved"?: boolean,"is_outdoor"?: boolean,"job_number"?: string,"job_type"?: string,"notes"?: string | null,"shop_id"?: string,"site_id"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"title"?: string,"updated_at"?: string,"vehicle_colour"?: string | null,"vehicle_make_model"?: string | null,"vehicle_rego"?: string | null,"wrap_coverage"?: string | null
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
                },"material_categories": {
                  Row: {
                    "created_at": string,"default_waste_pct": number,"group": Database["public"]['Enums']["material_group"],"id": string,"name": string,"shop_id": string,"sold_by": Database["public"]['Enums']["sold_by"],"sort": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_waste_pct"?: number,"group": Database["public"]['Enums']["material_group"],"id"?: string,"name": string,"shop_id": string,"sold_by": Database["public"]['Enums']["sold_by"],"sort"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_waste_pct"?: number,"group"?: Database["public"]['Enums']["material_group"],"id"?: string,"name"?: string,"shop_id"?: string,"sold_by"?: Database["public"]['Enums']["sold_by"],"sort"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "material_categories_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"material_order_lines": {
                  Row: {
                    "created_at": string,"id": string,"line_total_minor": number,"order_id": string,"product_id": string,"qty": number,"shop_id": string,"unit": string,"unit_price_minor": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"line_total_minor": number,"order_id": string,"product_id": string,"qty": number,"shop_id": string,"unit": string,"unit_price_minor": number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"line_total_minor"?: number,"order_id"?: string,"product_id"?: string,"qty"?: number,"shop_id"?: string,"unit"?: string,"unit_price_minor"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "material_order_lines_order_id_shop_id_fkey"
      columns: ["order_id","shop_id"]
isOneToOne: false
      referencedRelation: "material_orders"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "material_order_lines_product_id_shop_id_fkey"
      columns: ["product_id","shop_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "material_order_lines_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"material_orders": {
                  Row: {
                    "created_at": string,"id": string,"notes": string | null,"received_at": string | null,"sent_at": string | null,"sent_via": Database["public"]['Enums']["order_channel"] | null,"shop_id": string,"status": Database["public"]['Enums']["order_status"],"supplier_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"notes"?: string | null,"received_at"?: string | null,"sent_at"?: string | null,"sent_via"?: Database["public"]['Enums']["order_channel"] | null,"shop_id": string,"status"?: Database["public"]['Enums']["order_status"],"supplier_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"notes"?: string | null,"received_at"?: string | null,"sent_at"?: string | null,"sent_via"?: Database["public"]['Enums']["order_channel"] | null,"shop_id"?: string,"status"?: Database["public"]['Enums']["order_status"],"supplier_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "material_orders_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "material_orders_supplier_id_shop_id_fkey"
      columns: ["supplier_id","shop_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id","shop_id"]
    }
                  ]
                },"products": {
                  Row: {
                    "active": boolean,"category_id": string,"colour_code": string | null,"colour_name": string | null,"created_at": string,"datasheet_url": string | null,"film_type": Database["public"]['Enums']["film_type"] | null,"id": string,"indoor_outdoor": Database["public"]['Enums']["indoor_outdoor"] | null,"install_notes": string | null,"length_mm": number | null,"life_years": number | null,"name": string,"needs_laminate_outdoors": boolean,"price_minor": number,"price_unit": Database["public"]['Enums']["price_unit"],"price_updated_at": string,"roll_length_m": number | null,"roll_width_mm": number | null,"sheet_h_mm": number | null,"sheet_w_mm": number | null,"shop_id": string,"supplier_code": string | null,"supplier_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category_id": string,"colour_code"?: string | null,"colour_name"?: string | null,"created_at"?: string,"datasheet_url"?: string | null,"film_type"?: Database["public"]['Enums']["film_type"] | null,"id"?: string,"indoor_outdoor"?: Database["public"]['Enums']["indoor_outdoor"] | null,"install_notes"?: string | null,"length_mm"?: number | null,"life_years"?: number | null,"name": string,"needs_laminate_outdoors"?: boolean,"price_minor"?: number,"price_unit": Database["public"]['Enums']["price_unit"],"price_updated_at"?: string,"roll_length_m"?: number | null,"roll_width_mm"?: number | null,"sheet_h_mm"?: number | null,"sheet_w_mm"?: number | null,"shop_id": string,"supplier_code"?: string | null,"supplier_id": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"category_id"?: string,"colour_code"?: string | null,"colour_name"?: string | null,"created_at"?: string,"datasheet_url"?: string | null,"film_type"?: Database["public"]['Enums']["film_type"] | null,"id"?: string,"indoor_outdoor"?: Database["public"]['Enums']["indoor_outdoor"] | null,"install_notes"?: string | null,"length_mm"?: number | null,"life_years"?: number | null,"name"?: string,"needs_laminate_outdoors"?: boolean,"price_minor"?: number,"price_unit"?: Database["public"]['Enums']["price_unit"],"price_updated_at"?: string,"roll_length_m"?: number | null,"roll_width_mm"?: number | null,"sheet_h_mm"?: number | null,"sheet_w_mm"?: number | null,"shop_id"?: string,"supplier_code"?: string | null,"supplier_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_category_id_shop_id_fkey"
      columns: ["category_id","shop_id"]
isOneToOne: false
      referencedRelation: "material_categories"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "products_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_supplier_id_shop_id_fkey"
      columns: ["supplier_id","shop_id"]
isOneToOne: false
      referencedRelation: "suppliers"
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
                },"quote_lines": {
                  Row: {
                    "created_at": string,"height_mm": number,"id": string,"labour_hours": number,"material_name": string,"position": number,"product_id": string | null,"qty": number,"quote_id": string,"shop_id": string,"sign_type": string,"updated_at": string,"vinyl_m2": number,"vinyl_product_id": string | null,"width_mm": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"height_mm": number,"id"?: string,"labour_hours"?: number,"material_name": string,"position"?: number,"product_id"?: string | null,"qty": number,"quote_id": string,"shop_id": string,"sign_type": string,"updated_at"?: string,"vinyl_m2"?: number,"vinyl_product_id"?: string | null,"width_mm": number
                  }
                  Update: {
                    "created_at"?: string,"height_mm"?: number,"id"?: string,"labour_hours"?: number,"material_name"?: string,"position"?: number,"product_id"?: string | null,"qty"?: number,"quote_id"?: string,"shop_id"?: string,"sign_type"?: string,"updated_at"?: string,"vinyl_m2"?: number,"vinyl_product_id"?: string | null,"width_mm"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_lines_product_id_shop_id_fkey"
      columns: ["product_id","shop_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "quote_lines_quote_id_shop_id_fkey"
      columns: ["quote_id","shop_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "quote_lines_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quote_lines_vinyl_product_fk"
      columns: ["vinyl_product_id","shop_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id","shop_id"]
    }
                  ]
                },"quote_links": {
                  Row: {
                    "created_at": string,"created_by": string | null,"emailed_to": string | null,"expires_at": string,"id": string,"quote_id": string,"revoked": boolean,"shop_id": string,"token_hash": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"emailed_to"?: string | null,"expires_at": string,"id"?: string,"quote_id": string,"revoked"?: boolean,"shop_id": string,"token_hash": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"emailed_to"?: string | null,"expires_at"?: string,"id"?: string,"quote_id"?: string,"revoked"?: boolean,"shop_id"?: string,"token_hash"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_links_quote_id_shop_id_fkey"
      columns: ["quote_id","shop_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "quote_links_shop_id_fkey"
      columns: ["shop_id"]
isOneToOne: false
      referencedRelation: "shops"
      referencedColumns: ["id"]
    }
                  ]
                },"quotes": {
                  Row: {
                    "answered_at": string | null,"answered_comment": string | null,"answered_ip": unknown,"answered_name": string | null,"answered_user_agent": string | null,"answered_via": string | null,"created_at": string,"id": string,"job_id": string,"labour_rate_minor": number,"markup_pct": number,"sent_at": string | null,"sent_snapshot": Json | null,"shop_id": string,"status": string,"tax_rate": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string | null,"answered_comment"?: string | null,"answered_ip"?: unknown,"answered_name"?: string | null,"answered_user_agent"?: string | null,"answered_via"?: string | null,"created_at"?: string,"id"?: string,"job_id": string,"labour_rate_minor": number,"markup_pct": number,"sent_at"?: string | null,"sent_snapshot"?: Json | null,"shop_id": string,"status"?: string,"tax_rate": number,"updated_at"?: string
                  }
                  Update: {
                    "answered_at"?: string | null,"answered_comment"?: string | null,"answered_ip"?: unknown,"answered_name"?: string | null,"answered_user_agent"?: string | null,"answered_via"?: string | null,"created_at"?: string,"id"?: string,"job_id"?: string,"labour_rate_minor"?: number,"markup_pct"?: number,"sent_at"?: string | null,"sent_snapshot"?: Json | null,"shop_id"?: string,"status"?: string,"tax_rate"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotes_job_id_shop_id_fkey"
      columns: ["job_id","shop_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id","shop_id"]
    },{
      foreignKeyName: "quotes_shop_id_fkey"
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
                    "address": string | null,"approval_expiry_days": number,"approval_reminder_days": number,"brand_color": string | null,"created_at": string,"currency": string,"deposit_percent": number,"highlight_color": string | null,"id": string,"is_demo": boolean,"job_prefix": string,"kerf_mm": number,"labour_rate_minor": number,"logo_path": string | null,"markup_pct": number,"name": string,"proof_disclaimer": string,"tax_name": string,"tax_rate": number,"units": Database["public"]['Enums']["length_units"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"approval_expiry_days"?: number,"approval_reminder_days"?: number,"brand_color"?: string | null,"created_at"?: string,"currency"?: string,"deposit_percent"?: number,"highlight_color"?: string | null,"id"?: string,"is_demo"?: boolean,"job_prefix"?: string,"kerf_mm"?: number,"labour_rate_minor"?: number,"logo_path"?: string | null,"markup_pct"?: number,"name": string,"proof_disclaimer"?: string,"tax_name"?: string,"tax_rate"?: number,"units"?: Database["public"]['Enums']["length_units"],"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"approval_expiry_days"?: number,"approval_reminder_days"?: number,"brand_color"?: string | null,"created_at"?: string,"currency"?: string,"deposit_percent"?: number,"highlight_color"?: string | null,"id"?: string,"is_demo"?: boolean,"job_prefix"?: string,"kerf_mm"?: number,"labour_rate_minor"?: number,"logo_path"?: string | null,"markup_pct"?: number,"name"?: string,"proof_disclaimer"?: string,"tax_name"?: string,"tax_rate"?: number,"units"?: Database["public"]['Enums']["length_units"],"updated_at"?: string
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
      foreignKeyName: "sign_item_materials_product_fk"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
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
                },"suppliers": {
                  Row: {
                    "address": string | null,"branch": string | null,"created_at": string,"email": string,"favourite": boolean,"id": string,"name": string,"notes": string | null,"osm_id": string | null,"phone": string,"shop_id": string,"source": Database["public"]['Enums']["supplier_source"],"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"branch"?: string | null,"created_at"?: string,"email": string,"favourite"?: boolean,"id"?: string,"name": string,"notes"?: string | null,"osm_id"?: string | null,"phone": string,"shop_id": string,"source"?: Database["public"]['Enums']["supplier_source"],"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"branch"?: string | null,"created_at"?: string,"email"?: string,"favourite"?: boolean,"id"?: string,"name"?: string,"notes"?: string | null,"osm_id"?: string | null,"phone"?: string,"shop_id"?: string,"source"?: Database["public"]['Enums']["supplier_source"],"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "suppliers_shop_id_fkey"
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
"add_default_categories":
{ Args: { "p_shop": string }; Returns: undefined
                           },
"add_job_to_draft_orders":
{ Args: { "p_job": string }; Returns: number
                           },
"answer_quote":
{ Args: { "p_accept": boolean,"p_comment": string,"p_ip": unknown,"p_name": string,"p_token_hash": string,"p_user_agent": string }; Returns: undefined
                           },
"answer_quote_for_customer":
{ Args: { "p_accept": boolean,"p_comment"?: string,"p_name": string,"p_quote": string }; Returns: undefined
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
"finish_install":
{ Args: { "p_job": string }; Returns: undefined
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
"quote_accepted_move_job":
{ Args: { "p_quote": string }; Returns: undefined
                           },
"quote_link_for":
{ Args: { "p_token_hash": string }; Returns: {
              "created_at": string,
"created_by": string | null,
"emailed_to": string | null,
"expires_at": string,
"id": string,
"quote_id": string,
"revoked": boolean,
"shop_id": string,
"token_hash": string,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "quote_links"
        isOneToOne: true
        isSetofReturn: false
      } },
"quote_page":
{ Args: { "p_token_hash": string }; Returns: Json
                           },
"record_proof_view":
{ Args: { "p_ip": unknown,"p_token_hash": string,"p_user_agent": string }; Returns: undefined
                           },
"reopen_install":
{ Args: { "p_job": string }; Returns: undefined
                           },
"reopen_quote":
{ Args: { "p_quote": string }; Returns: undefined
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
"send_quote":
{ Args: { "p_email"?: string,"p_quote": string,"p_snapshot": Json,"p_token_hash": string }; Returns: string
                           },
"storage_job_id":
{ Args: { "p_name": string }; Returns: string
                           },
"storage_shop_id":
{ Args: { "p_name": string }; Returns: string
                           }
          }
          Enums: {
            "approval_action": "viewed"|"approved"|"changes_requested","artwork_kind": "pdf"|"svg"|"png"|"jpg","film_type": "cast"|"calendered","indoor_outdoor": "indoor"|"outdoor"|"both","job_status": "enquiry"|"quoted"|"proofing"|"approved"|"in_production"|"installed"|"invoiced"|"cancelled","length_units": "mm"|"in","material_coverage": "full_face"|"lettering"|"backing"|"frame","material_group": "films"|"rigid"|"lengths"|"illumination"|"hardware","member_role": "owner"|"office"|"designer"|"installer","order_channel": "email"|"phone","order_status": "draft"|"sent"|"received","price_unit": "per_lm"|"per_roll"|"per_sheet"|"per_length"|"per_unit","proof_status": "draft"|"sent"|"changes_requested"|"approved"|"superseded","sold_by": "roll"|"sheet"|"length"|"unit","supplier_source": "manual"|"directory"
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
            "approval_action": ["viewed", "approved", "changes_requested"],"artwork_kind": ["pdf", "svg", "png", "jpg"],"film_type": ["cast", "calendered"],"indoor_outdoor": ["indoor", "outdoor", "both"],"job_status": ["enquiry", "quoted", "proofing", "approved", "in_production", "installed", "invoiced", "cancelled"],"length_units": ["mm", "in"],"material_coverage": ["full_face", "lettering", "backing", "frame"],"material_group": ["films", "rigid", "lengths", "illumination", "hardware"],"member_role": ["owner", "office", "designer", "installer"],"order_channel": ["email", "phone"],"order_status": ["draft", "sent", "received"],"price_unit": ["per_lm", "per_roll", "per_sheet", "per_length", "per_unit"],"proof_status": ["draft", "sent", "changes_requested", "approved", "superseded"],"sold_by": ["roll", "sheet", "length", "unit"],"supplier_source": ["manual", "directory"]
          }
        }
} as const
