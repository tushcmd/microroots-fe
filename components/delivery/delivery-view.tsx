"use client"

import { useCallback, useEffect, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader, PageRoot } from "@/components/pages/shared/page-chrome"
import { getAllSuppliers } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import type { Supplier } from "@/lib/types"
import { AddSupplierDialog } from "./add-supplier-dialog"
import { SuppliersTable } from "./suppliers-table"

export function DeliveryView() {
  const { session } = useAuth()
  const [suppliers, setSuppliers] = useState<Supplier[]>([])

  const refreshSuppliers = useCallback(() => {
    if (!session) return
    getAllSuppliers()
      .then((data) => setSuppliers(data as Supplier[]))
      .catch(() => setSuppliers([]))
  }, [session])

  useEffect(() => {
    refreshSuppliers()
  }, [refreshSuppliers])

  return (
    <PageRoot>
      <PageHeader eyebrow="Delivery & logistics" title="Suppliers & riders">
        <AddSupplierDialog onCreated={refreshSuppliers} />
      </PageHeader>

      <Tabs defaultValue="suppliers">
        <TabsList>
          <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
        </TabsList>
        <TabsContent value="suppliers" className="mt-4">
          <SuppliersTable suppliers={suppliers} onChanged={refreshSuppliers} />
        </TabsContent>
      </Tabs>
    </PageRoot>
  )
}
