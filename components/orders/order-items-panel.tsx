"use client"

import { useCallback, useEffect, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addCustomerOrderItem, deleteCustomerOrderItem, getAllCustomerOrderItems } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText, formatKes } from "@/lib/display"
import { notifyError } from "@/lib/notify"
import type { CustomerOrderItem, Product } from "@/lib/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"

export function OrderItemsPanel({ orderId, products }: { orderId: number; products: Product[] }) {
  const { session } = useAuth()
  const [items, setItems] = useState<CustomerOrderItem[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const [productId, setProductId] = useState("")
  const [quantity, setQuantity] = useState("")
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState<CustomerOrderItem | null>(null)

  const applyItems = useCallback(
    (all: CustomerOrderItem[]) => {
      setItems(all.filter((item) => item.customer_order_id === orderId))
    },
    [orderId],
  )

  const refresh = useCallback(async () => {
    if (!session) return
    try {
      applyItems((await getAllCustomerOrderItems()) as CustomerOrderItem[])
      setLoadFailed(false)
    } catch {
      setItems([])
      setLoadFailed(true)
    }
  }, [session, applyItems])

  useEffect(() => {
    if (!session) return
    let cancelled = false
    getAllCustomerOrderItems()
      .then((all) => {
        if (cancelled) return
        applyItems(all as CustomerOrderItem[])
        setLoadFailed(false)
      })
      .catch(() => {
        if (cancelled) return
        setItems([])
        setLoadFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [session, applyItems])

  function productName(id: number | null) {
    return displayText(products.find((p) => p.id === id)?.product_name)
  }

  async function handleAdd() {
    if (!session) return
    setLoading(true)
    try {
      await addCustomerOrderItem({
        customer_order_id: orderId,
        product_id: Number(productId),
        quantity,
      })
      toast.success("Item added")
      setOpen(false)
      setProductId("")
      setQuantity("")
      refresh()
    } catch (e) {
      notifyError(e, "Couldn't add the item. Check the fields and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">Order items</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant="outline" size="sm" />}>
            <Plus data-icon="inline-start" /> Add item
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add order item</DialogTitle>
              <DialogDescription>Add a product line to this order.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              <div className="flex flex-col gap-2">
                <Label>Product</Label>
                <Select value={productId} onValueChange={(v) => setProductId(v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {displayText(p.product_name)} · {formatKes(p.retail_price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label>Quantity</Label>
                <Input type="number" placeholder="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAdd} disabled={loading || !productId || !quantity}>
                {loading ? "Adding…" : "Add item"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loadFailed && <p className="text-xs text-muted-foreground">Couldn&apos;t load order items.</p>}
      {!loadFailed && items.length === 0 && (
        <p className="text-xs text-muted-foreground">No items on this order yet.</p>
      )}
      <div className="flex flex-col divide-y">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm">{productName(item.product_id)}</p>
              <p className="text-xs text-muted-foreground">Qty: {displayText(item.quantity)}</p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Delete item" onClick={() => setDeleting(item)}>
              <Trash2 className="size-4 text-muted-foreground" />
            </Button>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Remove item?"
        description="This removes the item from the order."
        onConfirm={async () => {
          if (!session || !deleting) return
          await deleteCustomerOrderItem(deleting.id)
          toast.success("Item removed")
          refresh()
        }}
      />
    </div>
  )
}
