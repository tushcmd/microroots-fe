"use client"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { displayText, formatDate } from "@/lib/display"
import type { CustomerOrder, CustomerProfile, Product } from "@/lib/types"
import { OrderDetailSheet } from "./order-detail-sheet"

export function OrdersTable({
  orders,
  customers,
  products,
  onChanged,
}: {
  orders: CustomerOrder[]
  customers: CustomerProfile[]
  products: Product[]
  onChanged: () => void
}) {
  const [selected, setSelected] = useState<CustomerOrder | null>(null)

  function customerName(id: number | null) {
    const c = customers.find((cust) => cust.id === id)
    return displayText([c?.first_name, c?.last_name].filter(Boolean).join(" ") || null)
  }

  return (
    <Card className="overflow-hidden border-border/70 shadow-none">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} className="py-10 text-center text-muted-foreground">
                No orders yet.
              </TableCell>
            </TableRow>
          )}
          {orders.map((order) => (
            <TableRow key={order.id} className="cursor-pointer" onClick={() => setSelected(order)}>
              <TableCell className="font-medium">#{order.id}</TableCell>
              <TableCell className="text-muted-foreground">{customerName(order.customer_profile_id)}</TableCell>
              <TableCell className="text-muted-foreground">{formatDate(order.created_at ?? order.order_date)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <OrderDetailSheet
        order={selected}
        customers={customers}
        products={products}
        onClose={() => setSelected(null)}
        onChanged={onChanged}
      />
    </Card>
  )
}
