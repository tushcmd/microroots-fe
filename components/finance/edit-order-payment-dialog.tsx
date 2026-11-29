"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { editOrderPayment } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { notifyError } from "@/lib/notify"
import type { CustomerOrder, OrderPayment } from "@/lib/types"

function EditOrderPaymentForm({
  payment,
  orders,
  onClose,
  onSaved,
}: {
  payment: OrderPayment
  orders: CustomerOrder[]
  onClose: () => void
  onSaved: () => void
}) {
  const { session } = useAuth()
  const [orderId, setOrderId] = useState(payment.customer_order_id != null ? String(payment.customer_order_id) : "")
  const [amount, setAmount] = useState(payment.amount != null ? String(payment.amount) : "")
  const [paymentDate, setPaymentDate] = useState(payment.payment_date ?? "")
  const [loading, setLoading] = useState(false)

  async function save() {
    if (!session) return
    setLoading(true)
    try {
      await editOrderPayment({
        order_payment_id: payment.id,
        customer_order_id: Number(orderId),
        amount,
        ...(paymentDate ? { payment_date: paymentDate } : {}),
      })
      toast.success("Payment updated")
      onSaved()
      onClose()
    } catch (e) {
      notifyError(e, "Couldn't save the payment.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-4 py-4">
        <div className="flex flex-col gap-2">
          <Label>Order</Label>
          <Select value={orderId || undefined} onValueChange={(v) => setOrderId(v ?? "")}>
            <SelectTrigger><SelectValue placeholder="Select order" /></SelectTrigger>
            <SelectContent>
              {orders.map((o) => (
                <SelectItem key={o.id} value={String(o.id)}>Order #{o.id}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label>Amount (KES)</Label>
          <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Payment date</Label>
          <Input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={save} disabled={loading || !orderId || !amount}>{loading ? "Saving…" : "Save"}</Button>
      </DialogFooter>
    </>
  )
}

export function EditOrderPaymentDialog({
  payment,
  orders,
  onClose,
  onSaved,
}: {
  payment: OrderPayment | null
  orders: CustomerOrder[]
  onClose: () => void
  onSaved: () => void
}) {
  return (
    <Dialog open={!!payment} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit order payment</DialogTitle>
          <DialogDescription>Update this payment&apos;s details.</DialogDescription>
        </DialogHeader>
        {payment && (
          <EditOrderPaymentForm key={payment.id} payment={payment} orders={orders} onClose={onClose} onSaved={onSaved} />
        )}
      </DialogContent>
    </Dialog>
  )
}
