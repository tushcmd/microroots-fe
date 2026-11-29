"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addCustomerOrder } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { CustomerProfile } from "@/lib/types"

export function AddOrderDialog({
  customers,
  onCreated,
}: {
  customers: CustomerProfile[]
  onCreated?: () => void
}) {
  const { session } = useAuth()
  const [open, setOpen] = useState(false)
  const [customerId, setCustomerId] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!session) return
    setLoading(true)
    try {
      await addCustomerOrder({ customer_profile_id: Number(customerId) })
      toast.success("Order created")
      setOpen(false)
      setCustomerId("")
      onCreated?.()
    } catch (e) {
      notifyError(e, "Couldn't create the order. Check the fields and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus data-icon="inline-start" /> Add order
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add order</DialogTitle>
          <DialogDescription>Create an order for a customer, then add items to it.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 py-4">
          <Label>Customer</Label>
          <Select value={customerId} onValueChange={(v) => setCustomerId(v ?? "")}>
            <SelectTrigger>
              <SelectValue placeholder="Select a customer" />
            </SelectTrigger>
            <SelectContent>
              {customers.length === 0 && (
                <SelectItem value="" disabled>
                  No customers yet
                </SelectItem>
              )}
              {customers.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {displayText([c.first_name, c.last_name].filter(Boolean).join(" ") || null, c.phone_number ?? "Customer")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={loading || !customerId}>
            {loading ? "Creating…" : "Create order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
