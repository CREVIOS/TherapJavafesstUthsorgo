"use client"

import { AdminLayout } from "@/components/layout/admin-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { useEffect, useMemo, useState } from "react"
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api"
import { Plus, Search, Pencil, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

type TestCategory = {
  id: string
  name: string
  testCode?: string | null
  sampleType?: string | null
  description?: string | null
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
}

export default function AdminTestCategoriesPage() {
  const [items, setItems] = useState<TestCategory[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TestCategory | null>(null)
  const { toast } = useToast()

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase()
    return items.filter(i => 
      i.name.toLowerCase().includes(q) ||
      (i.testCode || "").toLowerCase().includes(q) ||
      (i.sampleType || "").toLowerCase().includes(q)
    )
  }, [items, searchTerm])

  const load = async () => {
    try {
      const data = await apiGet<TestCategory[]>(`/admin/test-categories?limit=500`)
      setItems(data)
    } catch (e) {
      toast({ title: "Failed to load", description: "Could not fetch test categories", variant: "destructive" })
    }
  }

  useEffect(() => { load() }, [])

  const onSave = async (payload: Partial<TestCategory>) => {
    try {
      if (editing?.id) {
        const updated = await apiPatch<TestCategory, any>(`/admin/test-categories/${editing.id}`, {
          name: payload.name,
          testCode: payload.testCode,
          sampleType: payload.sampleType,
          description: payload.description,
          isActive: payload.isActive,
        })
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i))
        toast({ title: "Updated", description: `Category “${updated.name}” updated` })
      } else {
        const created = await apiPost<TestCategory, any>(`/admin/test-categories`, {
          name: payload.name,
          testCode: payload.testCode,
          sampleType: payload.sampleType,
          description: payload.description,
        })
        setItems(prev => [created, ...prev])
        toast({ title: "Created", description: `Category “${created.name}” created` })
      }
      setDialogOpen(false)
      setEditing(null)
    } catch (e: any) {
      toast({ title: "Save failed", description: String(e?.message || e), variant: "destructive" })
    }
  }

  const onDelete = async (id: string) => {
    try {
      await apiDelete(`/admin/test-categories/${id}`)
      setItems(prev => prev.filter(i => i.id !== id))
      toast({ title: "Deleted", description: "Category removed" })
    } catch (e: any) {
      toast({ title: "Delete failed", description: String(e?.message || e), variant: "destructive" })
    }
  }

  return (
    <AdminLayout title="Test Categories" description="Manage diagnostic test categories">
      <Card className="shadow-none border-slate-200">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            {/* <CardTitle>Test Categories</CardTitle>
            <CardDescription>Create, edit, and deactivate categories</CardDescription> */}
          </div>
          <Button onClick={() => { setEditing(null); setDialogOpen(true) }}>
            <Plus className="h-4 w-4 mr-2" /> New Category
          </Button>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-4 mb-4">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input placeholder="Search categories..." className="pl-10" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead className="hidden md:table-cell">Sample Type</TableHead>
                  <TableHead className="hidden lg:table-cell">Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.testCode || "—"}</TableCell>
                    <TableCell className="hidden md:table-cell">{item.sampleType || "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell max-w-[340px] truncate">{item.description || "—"}</TableCell>
                    <TableCell>
                      {item.isActive ? (
                        <Badge className="bg-emerald-100 text-emerald-700">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button variant="ghost" size="icon" onClick={() => { setEditing(item); setDialogOpen(true) }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => onDelete(item.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-10">No categories found</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing || undefined}
        onSave={onSave}
      />
    </AdminLayout>
  )
}

function CategoryDialog({ open, onOpenChange, initial, onSave }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  initial?: TestCategory
  onSave: (payload: Partial<TestCategory>) => Promise<void>
}) {
  const [name, setName] = useState(initial?.name || "")
  const [testCode, setTestCode] = useState(initial?.testCode || "")
  const [sampleType, setSampleType] = useState(initial?.sampleType || "")
  const [description, setDescription] = useState(initial?.description || "")
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(initial?.name || "")
    setTestCode(initial?.testCode || "")
    setSampleType(initial?.sampleType || "")
    setDescription(initial?.description || "")
    setIsActive(initial?.isActive ?? true)
  }, [initial])

  const submit = async () => {
    setSaving(true)
    try {
      await onSave({ name, testCode, sampleType, description, isActive })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Category" : "New Category"}</DialogTitle>
          <DialogDescription>Use clear, patient-friendly names.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-2">
          <div className="grid gap-1">
            <Label htmlFor="name">Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Complete Blood Count" />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="code">Test Code</Label>
            <Input id="code" value={testCode} onChange={(e) => setTestCode(e.target.value)} placeholder="e.g., CBC" />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="sample">Sample Type</Label>
            <Input id="sample" value={sampleType} onChange={(e) => setSampleType(e.target.value)} placeholder="e.g., Blood, Urine" />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="desc">Description</Label>
            <Input id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" />
          </div>
          <div className="flex items-center justify-between py-2">
            <Label htmlFor="active">Active</Label>
            <Switch id="active" checked={isActive} onCheckedChange={setIsActive} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={saving || !name.trim()}>{saving ? "Saving..." : (initial ? "Save Changes" : "Create")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


