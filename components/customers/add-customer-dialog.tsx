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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { addCustomerProfile } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { notifyError } from "@/lib/notify"

export function AddCustomerDialog({ onCreated }: { onCreated?: () => void }) {
  const { session } = useAuth()
  const [open, setOpen] = useState(false)
  const [first, setFirst] = useState("")
  const [last, setLast] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!session) return
    setLoading(true)
    try {
      await addCustomerProfile({
        first_name: first,
        last_name: last,
        phone_number: phone,
        ...(email ? { email_address: email } : {}),
      })
      toast.success("Customer added")
      setOpen(false)
      setFirst("")
      setLast("")
      setPhone("")
      setEmail("")
      onCreated?.()
    } catch (e) {
      notifyError(e, "Couldn't add the customer. Check the fields and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus data-icon="inline-start" /> Add customer
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add customer</DialogTitle>
          <DialogDescription>Create a customer profile to link orders to.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label>First name</Label>
            <Input value={first} onChange={(e) => setFirst(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Last name</Label>
            <Input value={last} onChange={(e) => setLast(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Phone number</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Email address</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={loading || !first || !last || !phone}>
            {loading ? "Adding…" : "Add customer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
