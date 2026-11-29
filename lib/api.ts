"use client"

// Browser-side API client. Calls same-origin Next.js routes which proxy to Django.
// The auth token lives in an httpOnly cookie and is never exposed to JS.

export interface ApiResponse<T> {
  message: string
  payload?: T
  [key: string]: unknown
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

type AuthHandler = (() => void) | null
let onAuthExpired: AuthHandler = null

export function setAuthExpiredHandler(handler: AuthHandler) {
  onAuthExpired = handler
}

function detailOf(body: unknown): string | undefined {
  if (body && typeof body === "object" && "detail" in body) {
    const d = (body as { detail?: unknown }).detail
    return typeof d === "string" ? d : undefined
  }
  return undefined
}

function isInvalidTokenDetail(body: unknown): boolean {
  const detail = detailOf(body)
  return (
    detail === "Invalid token." ||
    detail === "Authentication credentials were not provided."
  )
}

async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const init = { ...options }
  const headers = new Headers(init.headers || {})
  if (!(init.body instanceof FormData) && init.body != null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  init.headers = headers
  init.credentials = "same-origin"
  init.cache = "no-store"

  let response: Response
  try {
    response = await fetch(`/api/proxy${endpoint}`, init)
  } catch {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }

  const contentType = response.headers.get("content-type") || ""
  const text = await response.text()
  let json: unknown = null
  if (contentType.includes("application/json") && text) {
    try {
      json = JSON.parse(text)
    } catch {
      json = null
    }
  }

  if (!response.ok) {
    if (response.status === 502) {
      throw new ApiError("Unable to reach the server. Check your connection.", 0)
    }
    const msg = json && typeof json === "object" && "message" in json && typeof (json as { message?: unknown }).message === "string"
      ? (json as { message: string }).message
      : undefined
    if (response.status === 401 && (isInvalidTokenDetail(json) || msg === "Not signed in" || text === "Not signed in")) {
      onAuthExpired?.()
      throw new ApiError("Session expired", 401)
    }
    throw new ApiError(msg || response.statusText, response.status)
  }

  return (json ?? {}) as ApiResponse<T>
}

function asList<T>(res: ApiResponse<unknown>, keys: string[] = []): T[] {
  if (Array.isArray(res)) return res as T[]
  if (Array.isArray(res.payload)) return res.payload as T[]
  for (const key of keys) {
    if (Array.isArray(res[key])) return res[key] as T[]
  }
  if (res.payload && typeof res.payload === "object") {
    const payload = res.payload as Record<string, unknown>
    for (const key of keys) {
      if (Array.isArray(payload[key])) return payload[key] as T[]
    }
  }
  return []
}

function asFlag(res: ApiResponse<unknown>, key: string) {
  if (typeof res[key] === "boolean") return res[key] as boolean
  if (res.payload && typeof res.payload === "object" && !Array.isArray(res.payload)) {
    const value = (res.payload as Record<string, unknown>)[key]
    if (typeof value === "boolean") return value
  }
  return false
}

async function authJson<T>(path: string, body: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    })
  } catch {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }
  const text = await response.text()
  let json: unknown = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }
  if (!response.ok) {
    if (response.status === 502) {
      throw new ApiError("Unable to reach the server. Check your connection.", 0)
    }
    const msg = json && typeof json === "object" && "message" in json && typeof (json as { message?: unknown }).message === "string"
      ? (json as { message: string }).message
      : response.statusText
    throw new ApiError(msg, response.status)
  }
  return json as T
}

// --- Setup (first-run admin) ---------------------------------------------

export async function checkAdminProfile(): Promise<boolean> {
  const res = await apiCall<unknown>("/staff-profile/check-admin-profile/")
  return asFlag(res, "admin_profile_exists")
}

export async function createAdminProfile(username: string): Promise<void> {
  await apiCall("/staff-profile/create-admin-profile/", {
    method: "POST",
    body: JSON.stringify({ username }),
  })
}

// --- Auth -------------------------------------------------------------

export async function staffLogin(
  staff_number: string,
  password: string,
): Promise<{ name: string | null; role: string | null; staffNumber?: string }> {
  return authJson("/api/auth/login", { staff_number, password })
}

export async function staffLogout(): Promise<void> {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", cache: "no-store" })
  } catch {
    // ignore
  }
}

export async function getSession(): Promise<{ name: string | null; role: string | null; staffNumber?: string } | null> {
  try {
    const res = await fetch("/api/auth/session", { credentials: "same-origin", cache: "no-store" })
    if (!res.ok) return null
    return res.json() as Promise<{ name: string | null; role: string | null; staffNumber?: string }>
  } catch {
    return null
  }
}

// --- Staff profiles -----------------------------------------------------

export async function getAllStaffProfiles() {
  const res = await apiCall<unknown>("/staff-profile/get-all-staff-profiles/")
  return asList(res, ["staff_profiles", "profiles"])
}

export async function createStaffProfile(email: string): Promise<void> {
  await apiCall("/staff-profile/create-staff-profile/", {
    method: "POST",
    body: JSON.stringify({ username: email }),
  })
}

export async function getAllStaffPositions() {
  const res = await apiCall<unknown>("/staff-profile/get-all-staff-positions/")
  return asList(res, ["staff_positions", "positions"])
}

export async function createStaffPosition(data: { position_title: string; position_description: string }): Promise<void> {
  await apiCall("/staff-profile/create-staff-position/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateStaffPosition(
  data: { position_id: number; position_title: string; position_description: string },
): Promise<void> {
  await apiCall("/staff-profile/update-staff-position/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function updateStaffProfile(data: { staff_profile_id: number } & Record<string, unknown>): Promise<void> {
  await apiCall("/staff-profile/update-staff-profile/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function changeMyStaffPassword(password: string): Promise<void> {
  await apiCall("/staff-profile/change-my-staff-password/", {
    method: "POST",
    body: JSON.stringify({ password }),
  })
}

export async function getAllAvailableRoles() {
  const res = await apiCall<unknown>("/staff-profile/get-all-available-roles/")
  return asList(res, ["roles", "available_roles"])
}

// --- Products & inventory -------------------------------------------------

export async function getAllProducts() {
  const res = await apiCall<unknown>("/products/get-all-products/")
  return asList(res, ["products"])
}

export async function addProduct(productData: {
  product_category_id: number
  supplier_id: number
  product_name: string
  unit_of_measurement: string
  minimum_quantity: string
  retail_price: string
  discount_type: string
  recommended_discount: string
  quantity: string
}): Promise<void> {
  await apiCall("/products/add-product/", {
    method: "POST",
    body: JSON.stringify(productData),
  })
}

export async function getAllStockPurchases() {
  const res = await apiCall<unknown>("/products/get-all-stock-purchase-inventories/")
  return asList(res, ["stock_purchase_inventories"])
}

export async function addStockPurchase(data: { product_id: number; quantity: string; stock_price_per_unit: string }): Promise<void> {
  await apiCall("/products/add-stock-purchase-inventory/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function getAllProductCategories() {
  const res = await apiCall<unknown>("/products/get-all-product-categories/")
  return asList(res, ["product_categories"])
}

export async function addProductCategory(data: { category_name: string; description: string }): Promise<void> {
  await apiCall("/products/add-product-category/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deleteProductCategory(product_category_id: number): Promise<void> {
  await apiCall("/products/delete-single-product-category/", {
    method: "POST",
    body: JSON.stringify({ product_category_id }),
  })
}

// --- Staff: delete + roles ------------------------------------------------

export async function deleteStaffProfile(id: number): Promise<void> {
  await apiCall(`/staff-profile/delete-staff-profile/${id}/`, { method: "DELETE" })
}

export async function deleteStaffPosition(id: number): Promise<void> {
  await apiCall(`/staff-profile/delete-staff-position/${id}/`, { method: "DELETE" })
}

export async function getStaffRoles(staff_profile_id: number) {
  const res = await apiCall<unknown>("/staff-profile/get-this-staff-roles/", {
    method: "POST",
    body: JSON.stringify({ staff_profile_id }),
  })
  return asList(res, ["roles", "role_instances"])
}

export async function editStaffRoles(
  staff_profile_id: number,
  role_instance_list: { role_id: number; sub_role_numbers: string[] }[],
): Promise<void> {
  await apiCall("/staff-profile/edit-staff-roles/", {
    method: "POST",
    body: JSON.stringify({ staff_profile_id, role_instance_list }),
  })
}

// --- Products: edit + delete ---------------------------------------------

export async function editProduct(data: {
  product_id: number
  product_category_id: number
  supplier_id: number
  product_name: string
  unit_of_measurement: string
  minimum_quantity: string
  retail_price: string
  discount_type: string
  recommended_discount: string
}): Promise<void> {
  await apiCall("/products/edit-single-product/", { method: "POST", body: JSON.stringify(data) })
}

export async function deleteProduct(product_id: number): Promise<void> {
  await apiCall("/products/delete-single-product/", {
    method: "POST",
    body: JSON.stringify({ product_id }),
  })
}

export async function editStockPurchase(data: {
  stock_purchase_inventory_id: number
  product_id: number
  quantity: string
  stock_price_per_unit: string
}): Promise<void> {
  await apiCall("/products/edit-single-stock-purchase-inventories/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deleteStockPurchase(stock_purchase_inventory_id: number): Promise<void> {
  await apiCall("/products/delete-single-stock-purchase-inventory/", {
    method: "POST",
    body: JSON.stringify({ stock_purchase_inventory_id }),
  })
}

// --- Staff images ---------------------------------------------------------

export function mediaUrl(path: string) {
  const base = (process.env.NEXT_PUBLIC_MEDIA_URL || "http://169.58.210.23").replace(/\/+$/, "")
  try {
    const { pathname } = new URL(path, base)
    return `${base}${pathname}`
  } catch {
    return `${base}${path}`
  }
}

export async function getStaffImages(staff_profile_id: number) {
  const res = await apiCall<unknown>("/staff-profile/get-all-staff-images/", {
    method: "POST",
    body: JSON.stringify({ staff_profile_id }),
  })
  return asList<{ image_id: string; image_url: string }>(res, ["image_list"])
}

export async function addStaffImage(staff_profile_id: number, file: File): Promise<void> {
  const form = new FormData()
  form.append("staff_profile_id", String(staff_profile_id))
  form.append("images", file)

  let response: Response
  try {
    response = await fetch("/api/proxy/staff-profile/add-staff-image/", {
      method: "POST",
      body: form,
      credentials: "same-origin",
      cache: "no-store",
    })
  } catch {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }
  if (response.status === 502) {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }
  if (!response.ok) throw new ApiError("Couldn't upload the photo.", response.status)
}

export async function deleteStaffImage(image_id: number): Promise<void> {
  await apiCall("/staff-profile/delete-staff-image/", {
    method: "POST",
    body: JSON.stringify({ image_id }),
  })
}

// --- Delivery & logistics: suppliers ---------------------------------------
// NOTE: only endpoint paths/methods were documented (see AGENTS task docs);
// field names are inferred from this backend's existing conventions
// (`<entity>_name`, `<entity>_id` mutation keys). TODO(backend): confirm.

export async function getAllSuppliers() {
  const res = await apiCall<unknown>("/delivery-and-logistics/get-all-suppliers/")
  return asList(res, ["suppliers"])
}

export async function addSupplier(data: {
  supplier_name: string
  phone_number?: string
  email_address?: string
}): Promise<void> {
  await apiCall("/delivery-and-logistics/add-supplier/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function editSupplier(
  data: { supplier_id: number } & Record<string, unknown>,
): Promise<void> {
  await apiCall("/delivery-and-logistics/edit-single-supplier/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deleteSupplier(supplier_id: number): Promise<void> {
  await apiCall("/delivery-and-logistics/delete-single-supplier/", {
    method: "POST",
    body: JSON.stringify({ supplier_id }),
  })
}

export async function getAllSupplierImages() {
  const res = await apiCall<unknown>("/delivery-and-logistics/get-all-supplier-images/")
  // GET with no body - unlike the staff image list (POST filtered by staff_profile_id),
  // the docs show this as a plain GET, so assume it returns every supplier's images
  // and callers filter client-side by supplier_id. TODO(backend): confirm filtering.
  return asList<{ image_id: string; image_url: string; supplier_id?: number }>(res, [
    "image_list",
    "images",
  ])
}

export async function addSupplierImage(supplier_id: number, file: File): Promise<void> {
  const form = new FormData()
  form.append("supplier_id", String(supplier_id))
  form.append("images", file)

  let response: Response
  try {
    response = await fetch("/api/proxy/delivery-and-logistics/add-supplier-image/", {
      method: "POST",
      body: form,
      credentials: "same-origin",
      cache: "no-store",
    })
  } catch {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }
  if (response.status === 502) {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }
  if (!response.ok) throw new ApiError("Couldn't upload the photo.", response.status)
}

export async function deleteSupplierImage(image_id: number): Promise<void> {
  await apiCall("/delivery-and-logistics/delete-single-supplier-image/", {
    method: "POST",
    body: JSON.stringify({ image_id }),
  })
}

// --- Delivery & logistics: riders -------------------------------------------

export async function getAllRiders() {
  const res = await apiCall<unknown>("/delivery-and-logistics/get-all-riders/")
  return asList(res, ["riders"])
}

export async function addRider(data: {
  first_name: string
  last_name: string
  phone_number?: string
  email_address?: string
}): Promise<void> {
  await apiCall("/delivery-and-logistics/add-rider/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function editRider(
  data: { rider_id: number } & Record<string, unknown>,
): Promise<void> {
  await apiCall("/delivery-and-logistics/edit-single-rider/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deleteRider(rider_id: number): Promise<void> {
  await apiCall("/delivery-and-logistics/delete-single-rider/", {
    method: "POST",
    body: JSON.stringify({ rider_id }),
  })
}

// --- Customer profile --------------------------------------------------------
// NOTE: only endpoint paths/methods were documented; field names inferred
// from this backend's existing conventions. TODO(backend): confirm.

export async function getAllCustomerProfiles() {
  const res = await apiCall<unknown>("/customer-profile/get-all-customer-profiles/")
  return asList(res, ["customer_profiles", "customers"])
}

export async function addCustomerProfile(data: {
  first_name: string
  last_name: string
  phone_number: string
  email_address?: string
}): Promise<void> {
  await apiCall("/customer-profile/add-customer-profile/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function editCustomerProfile(
  data: { customer_profile_id: number } & Record<string, unknown>,
): Promise<void> {
  await apiCall("/customer-profile/edit-single-customer-profile/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deleteCustomerProfile(customer_profile_id: number): Promise<void> {
  await apiCall("/customer-profile/delete-single-customer-profile/", {
    method: "POST",
    body: JSON.stringify({ customer_profile_id }),
  })
}

export async function getAllCustomerProfileImages() {
  const res = await apiCall<unknown>("/customer-profile/get-all-customer-profile-images/")
  // GET with no body, like supplier images - assume it returns every customer's
  // images and callers filter client-side. TODO(backend): confirm filtering.
  return asList<{ image_id: string; image_url: string; customer_profile_id?: number }>(res, [
    "image_list",
    "images",
  ])
}

export async function addCustomerProfileImage(customer_profile_id: number, file: File): Promise<void> {
  const form = new FormData()
  form.append("customer_profile_id", String(customer_profile_id))
  form.append("images", file)

  let response: Response
  try {
    response = await fetch("/api/proxy/customer-profile/add-customer-profile-image/", {
      method: "POST",
      body: form,
      credentials: "same-origin",
      cache: "no-store",
    })
  } catch {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }
  if (response.status === 502) {
    throw new ApiError("Unable to reach the server. Check your connection.", 0)
  }
  if (!response.ok) throw new ApiError("Couldn't upload the photo.", response.status)
}

export async function deleteCustomerProfileImage(image_id: number): Promise<void> {
  await apiCall("/customer-profile/delete-single-customer-profile-image/", {
    method: "POST",
    body: JSON.stringify({ image_id }),
  })
}

// --- Customer orders & order items -------------------------------------------
// NOTE: only endpoint paths/methods were documented; field names inferred
// from this backend's conventions. TODO(backend): confirm.

export async function getAllCustomerOrders() {
  const res = await apiCall<unknown>("/customer-profile/get-all-customer-orders/")
  return asList(res, ["customer_orders", "orders"])
}

export async function addCustomerOrder(data: {
  customer_profile_id: number
}): Promise<void> {
  await apiCall("/customer-profile/add-customer-order/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function editCustomerOrder(
  data: { customer_order_id: number } & Record<string, unknown>,
): Promise<void> {
  await apiCall("/customer-profile/edit-single-customer-order/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deleteCustomerOrder(customer_order_id: number): Promise<void> {
  await apiCall("/customer-profile/delete-single-customer-order/", {
    method: "POST",
    body: JSON.stringify({ customer_order_id }),
  })
}

export async function getAllCustomerOrderItems() {
  const res = await apiCall<unknown>("/customer-profile/get-all-customer-order-items/")
  return asList(res, ["customer_order_items", "order_items"])
}

export async function addCustomerOrderItem(data: {
  customer_order_id: number
  product_id: number
  quantity: string
}): Promise<void> {
  await apiCall("/customer-profile/add-customer-order-item/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function editCustomerOrderItem(
  data: { customer_order_item_id: number } & Record<string, unknown>,
): Promise<void> {
  await apiCall("/customer-profile/edit-single-customer-order-item/", {
    method: "POST",
    body: JSON.stringify(data),
  })
}

export async function deleteCustomerOrderItem(customer_order_item_id: number): Promise<void> {
  await apiCall("/customer-profile/delete-single-customer-order-item/", {
    method: "POST",
    body: JSON.stringify({ customer_order_item_id }),
  })
}

// --- Finance ------------------------------------------------------------------
// NOTE: only endpoint paths/methods were documented; field names inferred
// from this backend's conventions. TODO(backend): confirm.

export async function getAllExpenses() {
  const res = await apiCall<unknown>("/finance/get-all-expenses/")
  return asList(res, ["expenses"])
}

export async function addExpense(data: {
  expense_name: string
  amount: string
  description?: string
}): Promise<void> {
  await apiCall("/finance/add-expense/", { method: "POST", body: JSON.stringify(data) })
}

export async function editExpense(data: { expense_id: number } & Record<string, unknown>): Promise<void> {
  await apiCall("/finance/edit-single-expense/", { method: "POST", body: JSON.stringify(data) })
}

export async function deleteExpense(expense_id: number): Promise<void> {
  await apiCall("/finance/delete-single-expense/", { method: "POST", body: JSON.stringify({ expense_id }) })
}

export async function getAllExpensePayments() {
  const res = await apiCall<unknown>("/finance/get-all-expense-payments/")
  return asList(res, ["expense_payments"])
}

export async function addExpensePayment(data: {
  expense_id: number
  amount: string
  payment_date?: string
}): Promise<void> {
  await apiCall("/finance/add-expense-payment/", { method: "POST", body: JSON.stringify(data) })
}

export async function editExpensePayment(
  data: { expense_payment_id: number } & Record<string, unknown>,
): Promise<void> {
  await apiCall("/finance/edit-single-expense-payment/", { method: "POST", body: JSON.stringify(data) })
}

export async function deleteExpensePayment(expense_payment_id: number): Promise<void> {
  await apiCall("/finance/delete-single-expense-payment/", {
    method: "POST",
    body: JSON.stringify({ expense_payment_id }),
  })
}

export async function getAllOrderPayments() {
  const res = await apiCall<unknown>("/finance/get-all-order-payments/")
  return asList(res, ["order_payments"])
}

export async function addOrderPayment(data: {
  customer_order_id: number
  amount: string
  payment_date?: string
}): Promise<void> {
  await apiCall("/finance/add-order-payment/", { method: "POST", body: JSON.stringify(data) })
}

export async function editOrderPayment(
  data: { order_payment_id: number } & Record<string, unknown>,
): Promise<void> {
  await apiCall("/finance/edit-single-order-payment/", { method: "POST", body: JSON.stringify(data) })
}

export async function deleteOrderPayment(order_payment_id: number): Promise<void> {
  await apiCall("/finance/delete-single-order-payment/", {
    method: "POST",
    body: JSON.stringify({ order_payment_id }),
  })
}

// Admin setup aliases (backward-compat with setup form naming)
export async function createAdminAccount(data: {
  admin_number?: string
  email_address?: string
  password?: string
  username?: string
}): Promise<void> {
  await apiCall("/staff-profile/create-admin-profile/", {
    method: "POST",
    body: JSON.stringify({ username: data.username || data.admin_number || data.email_address }),
  })
}

// Position edit (supports both param shapes used in codebase)
export async function editStaffPosition(
  data:
    | { position_id: number; position_title: string; position_description?: string }
    | { staff_position_id: number; staff_position_name: string },
): Promise<void> {
  const payload =
    "staff_position_id" in data
      ? {
          position_id: data.staff_position_id,
          position_title: data.staff_position_name,
          position_description: "",
        }
      : data
  await updateStaffPosition(payload as { position_id: number; position_title: string; position_description: string })
}
