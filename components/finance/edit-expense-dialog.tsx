"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { editExpense } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { notifyError } from "@/lib/notify"
import type { Expense } from "@/lib/types"

function EditExpenseForm({ expense, onClose, onSaved }: { expense: Expense; onClose: () => void; onSaved: () => void }) {
  const { session } = useAuth()
  const [name, setName] = useState(expense.expense_name ?? "")
  const [amount, setAmount] = useState(expense.amount != null ? String(expense.amount) : "")
  const [description, setDescription] = useState(expense.description ?? "")
  const [loading, setLoading] = useState(false)

  async function save() {
    if (!session) return
    setLoading(true)
    try {
      await editExpense({
        expense_id: expense.id,
        expense_name: name.trim(),
        amount,
        ...(description ? { description } : {}),
      })
      toast.success("Expense updated")
      onSaved()
      onClose()
    } catch (e) {
      notifyError(e, "Couldn't save the expense.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-4 py-4">
        <div className="flex flex-col gap-2">
          <Label>Expense name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Amount (KES)</Label>
          <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Description</Label>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={save} disabled={loading || !name.trim() || !amount}>{loading ? "Saving…" : "Save"}</Button>
      </DialogFooter>
    </>
  )
}

export function EditExpenseDialog({
  expense,
  onClose,
  onSaved,
}: {
  expense: Expense | null
  onClose: () => void
  onSaved: () => void
}) {
  return (
    <Dialog open={!!expense} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit expense</DialogTitle>
          <DialogDescription>Update this expense&apos;s details.</DialogDescription>
        </DialogHeader>
        {expense && <EditExpenseForm key={expense.id} expense={expense} onClose={onClose} onSaved={onSaved} />}
      </DialogContent>
    </Dialog>
  )
}
