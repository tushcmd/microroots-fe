"use client"

import { useCallback, useEffect, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader, PageRoot } from "@/components/pages/shared/page-chrome"
import { getAllCustomerOrders, getAllExpenses } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import type { CustomerOrder, Expense } from "@/lib/types"
import { ExpensePaymentsPanel } from "./expense-payments-panel"
import { ExpensesPanel } from "./expenses-panel"
import { OrderPaymentsPanel } from "./order-payments-panel"

export function FinanceView() {
  const { session } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [orders, setOrders] = useState<CustomerOrder[]>([])

  const refreshExpenses = useCallback(() => {
    if (!session) return
    getAllExpenses()
      .then((data) => setExpenses(data as Expense[]))
      .catch(() => setExpenses([]))
  }, [session])

  useEffect(() => {
    if (!session) return
    refreshExpenses()
    getAllCustomerOrders()
      .then((data) => setOrders(data as CustomerOrder[]))
      .catch(() => setOrders([]))
  }, [session, refreshExpenses])

  return (
    <PageRoot>
      <PageHeader eyebrow="Finance" title="Expenses & payments" />

      <Tabs defaultValue="expenses">
        <TabsList>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="expense-payments">Expense payments</TabsTrigger>
          <TabsTrigger value="order-payments">Order payments</TabsTrigger>
        </TabsList>
        <TabsContent value="expenses" className="mt-4">
          <ExpensesPanel onChanged={refreshExpenses} />
        </TabsContent>
        <TabsContent value="expense-payments" className="mt-4">
          <ExpensePaymentsPanel expenses={expenses} />
        </TabsContent>
        <TabsContent value="order-payments" className="mt-4">
          <OrderPaymentsPanel orders={orders} />
        </TabsContent>
      </Tabs>
    </PageRoot>
  )
}
