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
import { addExpensePayment, deleteExpensePayment, getAllExpensePayments } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText, formatDate, formatKes } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { Expense, ExpensePayment } from "@/lib/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EditExpensePaymentDialog } from "./edit-expense-payment-dialog"

export function ExpensePaymentsPanel({ expenses }: { expenses: Expense[] }) {
  const { session } = useAuth()
  const [payments, setPayments] = useState<ExpensePayment[]>([])
  const [open, setOpen] = useState(false)
  const [expenseId, setExpenseId] = useState("")
  const [amount, setAmount] = useState("")
  const [paymentDate, setPaymentDate] = useState("")
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<ExpensePayment | null>(null)
  const [deleting, setDeleting] = useState<ExpensePayment | null>(null)

  function refresh() {
    if (!session) return
    getAllExpensePayments()
      .then((data) => setPayments(data as ExpensePayment[]))
      .catch(() => setPayments([]))
  }

  useEffect(refresh, [session])

  function expenseName(id: number | null) {
    return displayText(expenses.find((e) => e.id === id)?.expense_name)
  }

  async function handleCreate() {
    if (!session) return
    setLoading(true)
    try {
      await addExpensePayment({
        expense_id: Number(expenseId),
        amount,
        ...(paymentDate ? { payment_date: paymentDate } : {}),
      })
      toast.success("Payment recorded")
      setOpen(false)
      setExpenseId("")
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
              <DialogTitle>Record expense payment</DialogTitle>
              <DialogDescription>Log a payment made against an expense.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              <div className="flex flex-col gap-2">
                <Label>Expense</Label>
                <Select value={expenseId} onValueChange={(v) => setExpenseId(v ?? "")}>
                  <SelectTrigger><SelectValue placeholder="Select expense" /></SelectTrigger>
                  <SelectContent>
                    {expenses.length === 0 && <SelectItem value="" disabled>No expenses yet</SelectItem>}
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
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={loading || !expenseId || !amount}>
                {loading ? "Recording…" : "Record payment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Expense</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Date</TableHead>
            <TableHead className="w-24">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                No expense payments yet.
              </TableCell>
            </TableRow>
          )}
          {payments.map((payment) => (
            <TableRow key={payment.id}>
              <TableCell className="font-medium">{expenseName(payment.expense_id)}</TableCell>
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

      <EditExpensePaymentDialog
        payment={editing}
        expenses={expenses}
        onClose={() => setEditing(null)}
        onSaved={refresh}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete payment?"
        description="This removes the expense payment record."
        onConfirm={async () => {
          if (!session || !deleting) return
          await deleteExpensePayment(deleting.id)
          toast.success("Payment deleted")
          refresh()
        }}
      />
    </Card>
  )
}
