"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { displayText } from "@/lib/display"
import type { CustomerProfile } from "@/lib/types"
import { CustomerDetailSheet } from "./customer-detail-sheet"

export function CustomersTable({
  customers,
  onChanged,
}: {
  customers: CustomerProfile[]
  onChanged: () => void
}) {
  const [selected, setSelected] = useState<CustomerProfile | null>(null)

  return (
    <Card className="overflow-hidden border-border/70 shadow-none">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Name</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Email</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                No customers found.
              </TableCell>
            </TableRow>
          )}
          {customers.map((customer) => (
            <TableRow key={customer.id} className="cursor-pointer" onClick={() => setSelected(customer)}>
              <TableCell className="font-medium">
                {displayText([customer.first_name, customer.last_name].filter(Boolean).join(" ") || null)}
              </TableCell>
              <TableCell className="text-muted-foreground">{displayText(customer.phone_number)}</TableCell>
              <TableCell className="text-muted-foreground">{displayText(customer.email_address)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <CustomerDetailSheet customer={selected} onClose={() => setSelected(null)} onChanged={onChanged} />
    </Card>
  )
}
