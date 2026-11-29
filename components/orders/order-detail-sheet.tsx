"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { deleteCustomerOrder, editCustomerOrder } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText, formatDate } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { CustomerOrder, CustomerProfile, Product } from "@/lib/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { OrderItemsPanel } from "./order-items-panel"

function OrderDetailForm({
  order,
  customers,
  products,
  onClose,
  onChanged,
}: {
  order: CustomerOrder
  customers: CustomerProfile[]
  products: Product[]
  onClose: () => void
  onChanged: () => void
}) {
  const { session } = useAuth()
  const [customerId, setCustomerId] = useState(order.customer_profile_id != null ? String(order.customer_profile_id) : "")
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function save() {
    if (!session) return
    setSaving(true)
    try {
      await editCustomerOrder({ customer_order_id: order.id, customer_profile_id: Number(customerId) })
      toast.success("Order updated")
      onChanged()
    } catch (e) {
      notifyError(e, "Couldn't save the order.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-4 pt-0">
      <div className="flex flex-col gap-2">
        <Label>Customer</Label>
        <Select value={customerId || undefined} onValueChange={(v) => setCustomerId(v ?? "")}>
          <SelectTrigger>
            <SelectValue placeholder="Select a customer" />
          </SelectTrigger>
          <SelectContent>
            {customers.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {displayText([c.first_name, c.last_name].filter(Boolean).join(" ") || null, c.phone_number ?? "Customer")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button onClick={save} disabled={saving || !customerId}>
        {saving ? "Saving…" : "Save order"}
      </Button>

      <hr className="border-border/70" />
      <OrderItemsPanel orderId={order.id} products={products} />

      <hr className="border-border/70" />
      <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
        Delete order
      </Button>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete order?"
        description="This removes the order. This action can't be undone."
        onConfirm={async () => {
          if (!session) return
          await deleteCustomerOrder(order.id)
          toast.success("Order deleted")
          onChanged()
          onClose()
        }}
      />
    </div>
  )
}

export function OrderDetailSheet({
  order,
  customers,
  products,
  onClose,
  onChanged,
}: {
  order: CustomerOrder | null
  customers: CustomerProfile[]
  products: Product[]
  onClose: () => void
  onChanged: () => void
}) {
  const customer = customers.find((c) => c.id === order?.customer_profile_id)
  return (
    <Sheet open={!!order} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Order #{order?.id}</SheetTitle>
          <SheetDescription>
            {displayText([customer?.first_name, customer?.last_name].filter(Boolean).join(" ") || null, "Unknown customer")}
            {" · "}
            {formatDate(order?.created_at ?? order?.order_date)}
          </SheetDescription>
        </SheetHeader>
        {order && (
          <OrderDetailForm
            key={order.id}
            order={order}
            customers={customers}
            products={products}
            onClose={onClose}
            onChanged={onChanged}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
