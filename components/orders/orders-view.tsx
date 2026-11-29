"use client"

import { useCallback, useEffect, useState } from "react"
import { PageHeader, PageRoot } from "@/components/pages/shared/page-chrome"
import { getAllCustomerOrders, getAllCustomerProfiles, getAllProducts } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import type { CustomerOrder, CustomerProfile, Product } from "@/lib/types"
import { AddOrderDialog } from "./add-order-dialog"
import { OrdersTable } from "./orders-table"

export function OrdersView() {
  const { session } = useAuth()
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [customers, setCustomers] = useState<CustomerProfile[]>([])
  const [products, setProducts] = useState<Product[]>([])

  const refreshOrders = useCallback(() => {
    if (!session) return
    getAllCustomerOrders()
      .then((data) => setOrders(data as CustomerOrder[]))
      .catch(() => setOrders([]))
  }, [session])

  useEffect(() => {
    if (!session) return
    refreshOrders()
    getAllCustomerProfiles()
      .then((data) => setCustomers(data as CustomerProfile[]))
      .catch(() => setCustomers([]))
    getAllProducts()
      .then((data) => setProducts(data as Product[]))
      .catch(() => setProducts([]))
  }, [session, refreshOrders])

  return (
    <PageRoot>
      <PageHeader eyebrow="Customer orders" title="Orders">
        <AddOrderDialog customers={customers} onCreated={refreshOrders} />
      </PageHeader>

      <OrdersTable orders={orders} customers={customers} products={products} onChanged={refreshOrders} />
    </PageRoot>
  )
}
