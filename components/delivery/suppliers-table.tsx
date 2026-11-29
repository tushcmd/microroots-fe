"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { displayText } from "@/lib/display"
import type { Supplier } from "@/lib/types"
import { SupplierDetailSheet } from "./supplier-detail-sheet"

export function SuppliersTable({
  suppliers,
  onChanged,
}: {
  suppliers: Supplier[]
  onChanged: () => void
}) {
  const [selected, setSelected] = useState<Supplier | null>(null)

  return (
    <Card className="overflow-hidden border-border/70 shadow-none">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Supplier</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Email</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {suppliers.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                No suppliers yet.
              </TableCell>
            </TableRow>
          )}
          {suppliers.map((supplier) => (
            <TableRow key={supplier.id} className="cursor-pointer" onClick={() => setSelected(supplier)}>
              <TableCell className="font-medium">{displayText(supplier.supplier_name)}</TableCell>
              <TableCell className="text-muted-foreground">{displayText(supplier.phone_number)}</TableCell>
              <TableCell className="text-muted-foreground">{displayText(supplier.email_address)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <SupplierDetailSheet supplier={selected} onClose={() => setSelected(null)} onChanged={onChanged} />
    </Card>
  )
}
