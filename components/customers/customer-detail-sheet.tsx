"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Camera } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  addCustomerProfileImage,
  deleteCustomerProfile,
  deleteCustomerProfileImage,
  editCustomerProfile,
  getAllCustomerProfileImages,
  mediaUrl,
} from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { CustomerProfile, CustomerProfileImage } from "@/lib/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"

function CustomerDetailForm({
  customer,
  onClose,
  onChanged,
}: {
  customer: CustomerProfile
  onClose: () => void
  onChanged: () => void
}) {
  const { session } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [first, setFirst] = useState(customer.first_name ?? "")
  const [last, setLast] = useState(customer.last_name ?? "")
  const [phone, setPhone] = useState(customer.phone_number ?? "")
  const [email, setEmail] = useState(customer.email_address ?? "")
  const [images, setImages] = useState<CustomerProfileImage[]>([])
  const [imagesFailed, setImagesFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const applyImages = useCallback(
    (all: CustomerProfileImage[]) => {
      // TODO(backend): get-all-customer-profile-images is undocumented as to
      // whether it filters by customer; filter client-side defensively.
      setImages(all.filter((img) => img.customer_profile_id == null || img.customer_profile_id === customer.id))
    },
    [customer.id],
  )

  const loadImages = useCallback(async () => {
    if (!session) return
    try {
      applyImages(await getAllCustomerProfileImages())
      setImagesFailed(false)
    } catch {
      setImages([])
      setImagesFailed(true)
    }
  }, [session, applyImages])

  useEffect(() => {
    if (!session) return
    let cancelled = false
    getAllCustomerProfileImages()
      .then((all) => {
        if (cancelled) return
        applyImages(all)
        setImagesFailed(false)
      })
      .catch(() => {
        if (cancelled) return
        setImages([])
        setImagesFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [session, applyImages])

  async function save() {
    if (!session) return
    setSaving(true)
    try {
      await editCustomerProfile({
        customer_profile_id: customer.id,
        first_name: first.trim(),
        last_name: last.trim(),
        phone_number: phone.trim(),
        ...(email ? { email_address: email } : {}),
      })
      toast.success("Customer updated")
      onChanged()
    } catch (e) {
      notifyError(e, "Couldn't save the customer.")
    } finally {
      setSaving(false)
    }
  }

  async function onPickFile(file: File | undefined) {
    if (!session || !file) return
    setUploading(true)
    try {
      await addCustomerProfileImage(customer.id, file)
      await loadImages()
      toast.success("Photo added")
    } catch (e) {
      notifyError(e, "Couldn't upload the photo. Try a smaller JPG or PNG.")
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  async function removeImage(image_id: string) {
    if (!session) return
    setUploading(true)
    try {
      await deleteCustomerProfileImage(Number(image_id))
      await loadImages()
      toast.success("Photo removed")
    } catch (e) {
      notifyError(e, "Couldn't remove the photo.")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 p-4 pt-0">
      <div className="grid gap-4 sm:grid-cols-2">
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
      <Button onClick={save} disabled={saving || !first.trim() || !last.trim() || !phone.trim()}>
        {saving ? "Saving…" : "Save customer"}
      </Button>

      <hr className="border-border/70" />

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Photos</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onPickFile(e.target.files?.[0])}
          />
          <Button variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <Camera data-icon="inline-start" /> {uploading ? "Working…" : "Add photo"}
          </Button>
        </div>
        {imagesFailed && <p className="text-xs text-muted-foreground">Couldn&apos;t load photos.</p>}
        {!imagesFailed && images.length === 0 && (
          <p className="text-xs text-muted-foreground">No photos yet.</p>
        )}
        <div className="grid grid-cols-3 gap-2">
          {images.map((img) => (
            <div key={img.image_id} className="group relative aspect-square overflow-hidden rounded-lg border">
              {/* eslint-disable-next-line @next/next/no-img-element -- remote media URL from API */}
              <img src={mediaUrl(img.image_url)} alt="Customer" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(img.image_id)}
                disabled={uploading}
                className="absolute inset-0 hidden items-center justify-center bg-black/50 text-xs font-medium text-white group-hover:flex"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      <hr className="border-border/70" />
      <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
        Delete customer
      </Button>
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete customer?"
        description="This removes the customer profile. This action can't be undone."
        onConfirm={async () => {
          if (!session) return
          await deleteCustomerProfile(customer.id)
          toast.success("Customer deleted")
          onChanged()
          onClose()
        }}
      />
    </div>
  )
}

export function CustomerDetailSheet({
  customer,
  onClose,
  onChanged,
}: {
  customer: CustomerProfile | null
  onClose: () => void
  onChanged: () => void
}) {
  return (
    <Sheet open={!!customer} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>
            {[customer?.first_name, customer?.last_name].filter(Boolean).join(" ") ||
              displayText(customer?.phone_number, "Customer")}
          </SheetTitle>
          <SheetDescription>{displayText(customer?.phone_number, "No phone on file")}</SheetDescription>
        </SheetHeader>
        {customer && <CustomerDetailForm key={customer.id} customer={customer} onClose={onClose} onChanged={onChanged} />}
      </SheetContent>
    </Sheet>
  )
}
