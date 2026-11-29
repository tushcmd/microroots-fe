"use client"

import { useState } from "react"
import { Pencil, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { deleteRider } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { displayText } from "@/lib/display"
import type { Rider } from "@/lib/types"
import { ConfirmDialog } from "@/components/shared/confirm-dialog"
import { EditRiderDialog } from "./edit-rider-dialog"

export function RidersTable({ riders, onChanged }: { riders: Rider[]; onChanged: () => void }) {
  const { session } = useAuth()
  const [editing, setEditing] = useState<Rider | null>(null)
  const [deleting, setDeleting] = useState<Rider | null>(null)

  return (
    <Card className="overflow-hidden border-border/70 shadow-none">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Name</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Email</TableHead>
            <TableHead className="w-24">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {riders.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                No riders yet.
              </TableCell>
            </TableRow>
          )}
          {riders.map((rider) => (
            <TableRow key={rider.id}>
              <TableCell className="font-medium">
                {displayText([rider.first_name, rider.last_name].filter(Boolean).join(" ") || null)}
              </TableCell>
              <TableCell className="text-muted-foreground">{displayText(rider.phone_number)}</TableCell>
              <TableCell className="text-muted-foreground">{displayText(rider.email_address)}</TableCell>
              <TableCell>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => setEditing(rider)}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => setDeleting(rider)}>
                    <Trash2 />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <EditRiderDialog rider={editing} onClose={() => setEditing(null)} onSaved={onChanged} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete rider?"
        description={`This will remove ${displayText([deleting?.first_name, deleting?.last_name].filter(Boolean).join(" ") || null, "this rider")} from the list.`}
        onConfirm={async () => {
          if (!session || !deleting) return
          await deleteRider(deleting.id)
          toast.success("Rider deleted")
          onChanged()
        }}
      />
    </Card>
  )
}
