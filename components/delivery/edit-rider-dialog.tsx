"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { editRider } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { notifyError } from "@/lib/notify"
import type { Rider } from "@/lib/types"

function EditRiderForm({ rider, onClose, onSaved }: { rider: Rider; onClose: () => void; onSaved: () => void }) {
  const { session } = useAuth()
  const [first, setFirst] = useState(rider.first_name ?? "")
  const [last, setLast] = useState(rider.last_name ?? "")
  const [phone, setPhone] = useState(rider.phone_number ?? "")
  const [email, setEmail] = useState(rider.email_address ?? "")
  const [loading, setLoading] = useState(false)

  async function save() {
    if (!session) return
    setLoading(true)
    try {
      await editRider({
        rider_id: rider.id,
        first_name: first.trim(),
        last_name: last.trim(),
        ...(phone ? { phone_number: phone } : {}),
        ...(email ? { email_address: email } : {}),
      })
      toast.success("Rider updated")
      onSaved()
      onClose()
    } catch (e) {
      notifyError(e, "Couldn't save the rider.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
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
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save} disabled={loading || !first || !last}>
          {loading ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </>
  )
}

export function EditRiderDialog({
  rider,
  onClose,
  onSaved,
}: {
  rider: Rider | null
  onClose: () => void
  onSaved: () => void
}) {
  return (
    <Dialog open={!!rider} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit rider</DialogTitle>
          <DialogDescription>Update this rider&apos;s details.</DialogDescription>
        </DialogHeader>
        {rider && <EditRiderForm key={rider.id} rider={rider} onClose={onClose} onSaved={onSaved} />}
      </DialogContent>
    </Dialog>
  )
}
