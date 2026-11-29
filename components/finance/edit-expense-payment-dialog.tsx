"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { editExpensePayment } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { Expense, ExpensePayment } from "@/lib/types"

function EditExpensePaymentForm({
  payment,
  expenses,
  onClose,
  onSaved,
}: {
  payment: ExpensePayment
  expenses: Expense[]
  onClose: () => void
  onSaved: () => void
}) {
  const { session } = useAuth()
  const [expenseId, setExpenseId] = useState(payment.expense_id != null ? String(payment.expense_id) : "")
  const [amount, setAmount] = useState(payment.amount != null ? String(payment.amount) : "")
  const [paymentDate, setPaymentDate] = useState(payment.payment_date ?? "")
  const [loading, setLoading] = useState(false)

  async function save() {
    if (!session) return
    setLoading(true)
    try {
      await editExpensePayment({
        expense_payment_id: payment.id,
        expense_id: Number(expenseId),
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
          <Label>Expense</Label>
          <Select value={expenseId || undefined} onValueChange={(v) => setExpenseId(v ?? "")}>
            <SelectTrigger><SelectValue placeholder="Select expense" /></SelectTrigger>
            <SelectContent>
              {expenses.map((e) => (
                <SelectItem key={e.id} value={String(e.id)}>{displayText(e.expense_name)}</SelectItem>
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
        <Button onClick={save} disabled={loading || !expenseId || !amount}>{loading ? "Saving…" : "Save"}</Button>
      </DialogFooter>
    </>
  )
}

export function EditExpensePaymentDialog({
  payment,
  expenses,
  onClose,
  onSaved,
}: {
  payment: ExpensePayment | null
  expenses: Expense[]
  onClose: () => void
  onSaved: () => void
}) {
  return (
    <Dialog open={!!payment} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit expense payment</DialogTitle>
          <DialogDescription>Update this payment&apos;s details.</DialogDescription>
        </DialogHeader>
        {payment && (
          <EditExpensePaymentForm key={payment.id} payment={payment} expenses={expenses} onClose={onClose} onSaved={onSaved} />
        )}
      </DialogContent>
    </Dialog>
  )
}
