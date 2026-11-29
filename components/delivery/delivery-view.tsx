"use client"

import { useCallback, useEffect, useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader, PageRoot } from "@/components/pages/shared/page-chrome"
import { getAllRiders, getAllSuppliers } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import type { Rider, Supplier } from "@/lib/types"
import { AddRiderDialog } from "./add-rider-dialog"
import { AddSupplierDialog } from "./add-supplier-dialog"
import { RidersTable } from "./riders-table"
import { SuppliersTable } from "./suppliers-table"

export function DeliveryView() {
  const { session } = useAuth()
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [riders, setRiders] = useState<Rider[]>([])

  const refreshSuppliers = useCallback(() => {
    if (!session) return
    getAllSuppliers()
      .then((data) => setSuppliers(data as Supplier[]))
      .catch(() => setSuppliers([]))
  }, [session])

  const refreshRiders = useCallback(() => {
    if (!session) return
    getAllRiders()
      .then((data) => setRiders(data as Rider[]))
      .catch(() => setRiders([]))
  }, [session])

  useEffect(() => {
    refreshSuppliers()
    refreshRiders()
  }, [refreshSuppliers, refreshRiders])

  return (
    <PageRoot>
      <PageHeader eyebrow="Delivery & logistics" title="Suppliers & riders">
        <AddSupplierDialog onCreated={refreshSuppliers} />
        <AddRiderDialog onCreated={refreshRiders} />
      </PageHeader>

      <Tabs defaultValue="suppliers">
        <TabsList>
          <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
          <TabsTrigger value="riders">Riders</TabsTrigger>
        </TabsList>
        <TabsContent value="suppliers" className="mt-4">
          <SuppliersTable suppliers={suppliers} onChanged={refreshSuppliers} />
        </TabsContent>
        <TabsContent value="riders" className="mt-4">
          <RidersTable riders={riders} onChanged={refreshRiders} />
        </TabsContent>
      </Tabs>
    </PageRoot>
  )
}
