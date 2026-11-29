"use client"

import { useEffect, useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { addOrderPayment, deleteOrderPayment, getAllOrderPayments } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { formatDate, formatKes } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { CustomerOrder, OrderPayment } from "@/lib/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EditOrderPaymentDialog } from "./edit-order-payment-dialog"

export function OrderPaymentsPanel({ orders }: { orders: CustomerOrder[] }) {
  const { session } = useAuth()
  const [payments, setPayments] = useState<OrderPayment[]>([])
  const [open, setOpen] = useState(false)
  const [orderId, setOrderId] = useState("")
  const [amount, setAmount] = useState("")
  const [paymentDate, setPaymentDate] = useState("")
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<OrderPayment | null>(null)
  const [deleting, setDeleting] = useState<OrderPayment | null>(null)

  function refresh() {
    if (!session) return
    getAllOrderPayments()
      .then((data) => setPayments(data as OrderPayment[]))
      .catch(() => setPayments([]))
  }

  useEffect(refresh, [session])

  async function handleCreate() {
    if (!session) return
    setLoading(true)
    try {
      await addOrderPayment({
        customer_order_id: Number(orderId),
        amount,
        ...(paymentDate ? { payment_date: paymentDate } : {}),
      })
      toast.success("Payment recorded")
      setOpen(false)
      setOrderId("")
      setAmount("")
      setPaymentDate("")
      refresh()
    } catch (e) {
      notifyError(e, "Couldn't record the payment. Check the fields and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="overflow-hidden border-border/70 shadow-none">
      <div className="flex justify-end p-4 pb-0">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus data-icon="inline-start" /> Record payment
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record order payment</DialogTitle>
              <DialogDescription>Log a payment made against a customer order.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              <div className="flex flex-col gap-2">
                <Label>Order</Label>
                <Select value={orderId} onValueChange={(v) => setOrderId(v ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select order" /></SelectTrigger>
                  <SelectContent>
                    {orders.length === 0 && <SelectItem value="" disabled>No orders yet</SelectItem>}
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
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={loading || !orderId || !amount}>
                {loading ? "Recording…" : "Record payment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Order</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="w-24">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                No order payments yet.
              </TableCell>
            </TableRow>
          )}
          {payments.map((payment) => (
            <TableRow key={payment.id}>
              <TableCell className="font-medium">
                {payment.customer_order_id != null ? `#${payment.customer_order_id}` : "—"}
              </TableCell>
              <TableCell>{formatKes(payment.amount)}</TableCell>
              <TableCell className="text-muted-foreground">{formatDate(payment.payment_date)}</TableCell>
              <TableCell>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => setEditing(payment)}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => setDeleting(payment)}>
                    <Trash2 />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <EditOrderPaymentDialog
        payment={editing}
        orders={orders}
        onClose={() => setEditing(null)}
        onSaved={refresh}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete payment?"
        description="This removes the order payment record."
        onConfirm={async () => {
          if (!session || !deleting) return
          await deleteOrderPayment(deleting.id)
          toast.success("Payment deleted")
          refresh()
        }}
      />
    </Card>
  )
}
