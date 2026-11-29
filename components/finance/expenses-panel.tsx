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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { addExpense, deleteExpense, getAllExpenses } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText, formatKes } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { Expense } from "@/lib/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EditExpenseDialog } from "./edit-expense-dialog"

export function ExpensesPanel({ onChanged }: { onChanged?: () => void }) {
  const { session } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [amount, setAmount] = useState("")
  const [description, setDescription] = useState("")
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState<Expense | null>(null)
  const [deleting, setDeleting] = useState<Expense | null>(null)

  function refresh() {
    if (!session) return
    getAllExpenses()
      .then((data) => setExpenses(data as Expense[]))
      .catch(() => setExpenses([]))
  }

  useEffect(refresh, [session])

  async function handleCreate() {
    if (!session) return
    setLoading(true)
    try {
      await addExpense({ expense_name: name, amount, ...(description ? { description } : {}) })
      toast.success("Expense added")
      setOpen(false)
      setName("")
      setAmount("")
      setDescription("")
      refresh()
      onChanged?.()
    } catch (e) {
      notifyError(e, "Couldn't add the expense. Check the fields and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="overflow-hidden border-border/70 shadow-none">
      <div className="flex justify-end p-4 pb-0">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>
            <Plus data-icon="inline-start" /> Add expense
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add expense</DialogTitle>
              <DialogDescription>Record a farm expense.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              <div className="flex flex-col gap-2">
                <Label>Expense name</Label>
                <Input placeholder="e.g. Seed order" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Amount (KES)</Label>
                <Input type="number" placeholder="2500" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="flex flex-col gap-2">
                <Label>Description</Label>
                <Input placeholder="Optional notes" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={loading || !name || !amount}>
                {loading ? "Adding…" : "Add expense"}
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
            <TableHead>Description</TableHead>
            <TableHead className="w-24">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {expenses.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                No expenses yet.
              </TableCell>
            </TableRow>
          )}
          {expenses.map((expense) => (
            <TableRow key={expense.id}>
              <TableCell className="font-medium">{displayText(expense.expense_name)}</TableCell>
              <TableCell>{formatKes(expense.amount)}</TableCell>
              <TableCell className="text-muted-foreground">{displayText(expense.description)}</TableCell>
              <TableCell>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => setEditing(expense)}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => setDeleting(expense)}>
                    <Trash2 />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <EditExpenseDialog
        expense={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          refresh()
          onChanged?.()
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete expense?"
        description={`This will remove ${displayText(deleting?.expense_name, "this expense")}.`}
        onConfirm={async () => {
          if (!session || !deleting) return
          await deleteExpense(deleting.id)
          toast.success("Expense deleted")
          refresh()
          onChanged?.()
        }}
      />
    </Card>
  )
}
