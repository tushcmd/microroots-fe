export interface Session {
  name: string | null
  role: string | null
  staffNumber?: string
}

export interface StaffPosition {
  id: number
  position_title?: string | null
  position_name?: string | null
  position_description?: string | null
}
export interface StaffProfile {
  id: number
  first_name: string | null
  last_name: string | null
  email_address: string
  phone_number: string | null
  staff_number: string
  country_name: string | null
  type_of_employment: string | null
  is_profile_active: boolean
  staff_position_details?: StaffPosition | null
  staff_position?: string | null
  staff_position_id?: number | null
  date_joined?: string | null
}

export interface ProductCategory {
  id: number
  category_name: string | null
  category_description: string | null
}

export interface Product {
  id: number
  product_name: string | null
  category: string | null
  retail_price: number | string | null
  quantity: number | string | null
  quantity_available?: number | string | null
  minimum_quantity: number | string | null
  product_category_id?: number | null
  supplier_id?: number | null
  // TODO(backend): unconfirmed - mirrors how `category` is a denormalized name
  // alongside `product_category_id`; assuming the same shape exists for supplier.
  supplier_name?: string | null
  unit_of_measurement?: string | null
  discount_type?: string | null
  recommended_discount?: number | string | null
}

export interface StockPurchase {
  id: number
  product_name: string | null
  quantity: number | string | null
  stock_price_per_unit: number | string | null
  stock_batch_number: string | null
  date: string | null
  product_id?: number | null
  created_at?: string | null
  purchase_date?: string | null
  createdAt?: string | null
}

export interface Role {
  id: number
  role_title: string | null
  role_number: string | null
  role_description?: string | null
  description?: string | null
}

export interface RoleInstance {
  id: number
  role: { id: number; role_title: string | null; role_number: string | null } | null
  sub_role: { role_number: string | number | null } | null
}

export interface StaffImage {
  image_id: string
  image_url: string
}

// --- Delivery & logistics --------------------------------------------------
// NOTE: Only endpoint paths + methods were documented for this module (no
// request/response field schema). Field names below are inferred from the
// conventions already used by Product/ProductCategory/StaffProfile on this
// same backend (snake_case, `<entity>_name`, `<entity>_id` mutation keys).
// TODO(backend): confirm against a real response.
export interface Supplier {
  id: number
  supplier_name: string | null
  phone_number?: string | null
  email_address?: string | null
}

export interface SupplierImage {
  image_id: string
  image_url: string
  supplier_id?: number | null
}

export interface Rider {
  id: number
  first_name: string | null
  last_name: string | null
  phone_number?: string | null
  email_address?: string | null
}

// --- Customer profile --------------------------------------------------
// Same caveat as the delivery module: only endpoint paths/methods were
// documented. Field names below mirror StaffProfile/Supplier conventions.
// TODO(backend): confirm against a real response.
export interface CustomerProfile {
  id: number
  first_name: string | null
  last_name: string | null
  phone_number: string | null
  email_address?: string | null
}

export interface CustomerProfileImage {
  image_id: string
  image_url: string
  customer_profile_id?: number | null
}

// --- Customer orders & order items --------------------------------------
// Same caveat: only endpoint paths/methods were documented, no field schema.
// Deliberately minimal - status/total fields are NOT included since the
// docs don't define them (per the task's instruction to only show fields
// the docs define); add them back once a real response is confirmed.
// TODO(backend): confirm field names against a real response.
export interface CustomerOrder {
  id: number
  customer_profile_id: number | null
  created_at?: string | null
  order_date?: string | null
}

export interface CustomerOrderItem {
  id: number
  customer_order_id: number | null
  product_id: number | null
  quantity: number | string | null
}

// --- Finance --------------------------------------------------------------
// Same caveat: only endpoint paths/methods were documented, no field schema.
// TODO(backend): confirm field names against a real response.
export interface Expense {
  id: number
  expense_name: string | null
  amount: number | string | null
  description?: string | null
}

export interface ExpensePayment {
  id: number
  expense_id: number | null
  amount: number | string | null
  payment_date?: string | null
}

export interface OrderPayment {
  id: number
  customer_order_id: number | null
  amount: number | string | null
  payment_date?: string | null
}

export const UNIT_OF_MEASUREMENT = ["piece", "metre", "kg", "other", "not_selected"] as const
export type UnitOfMeasurement = (typeof UNIT_OF_MEASUREMENT)[number]

export const DISCOUNT_TYPE = ["percentage", "fixed", "not_selected"] as const
export type DiscountType = (typeof DISCOUNT_TYPE)[number]
