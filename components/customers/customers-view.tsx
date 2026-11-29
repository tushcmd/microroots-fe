"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { PageHeader, PageRoot } from "@/components/pages/shared/page-chrome"
import { getAllCustomerProfiles } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import type { CustomerProfile } from "@/lib/types"
import { AddCustomerDialog } from "./add-customer-dialog"
import { CustomersTable } from "./customers-table"

export function CustomersView() {
  const { session } = useAuth()
  const [customers, setCustomers] = useState<CustomerProfile[]>([])
  const [query, setQuery] = useState("")

  const refresh = useCallback(() => {
    if (!session) return
    getAllCustomerProfiles()
      .then((data) => setCustomers(data as CustomerProfile[]))
      .catch(() => setCustomers([]))
  }, [session])

  useEffect(() => {
    refresh()
  }, [refresh])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter((c) => {
      const name = `${c.first_name ?? ""} ${c.last_name ?? ""}`.toLowerCase()
      return (
        name.includes(q) ||
        (c.phone_number ?? "").toLowerCase().includes(q) ||
        (c.email_address ?? "").toLowerCase().includes(q)
      )
    })
  }, [customers, query])

  return (
    <PageRoot>
      <PageHeader eyebrow="Customer profiles" title="Customers">
        <AddCustomerDialog onCreated={refresh} />
      </PageHeader>

      <div className="relative sm:max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, phone or email…"
          aria-label="Search customers"
          className="pl-8"
        />
      </div>

      <CustomersTable customers={filtered} onChanged={refresh} />
    </PageRoot>
  )
}
