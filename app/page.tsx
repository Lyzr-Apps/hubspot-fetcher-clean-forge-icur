'use client'

import { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { HiOutlineUserGroup, HiOutlineOfficeBuilding, HiOutlineCurrencyDollar, HiOutlineSearch, HiOutlineX, HiOutlineChevronRight, HiOutlineChevronDown, HiOutlineChevronUp, HiOutlineHome, HiOutlineRefresh, HiOutlineDatabase, HiOutlineExclamationCircle } from 'react-icons/hi'

const AGENT_ID = '6994bb64002a67197d38f190'

type ViewType = 'dashboard' | 'contacts' | 'companies' | 'deals'
type SortDirection = 'asc' | 'desc'

interface HubSpotRecord {
  id?: string
  name?: string
  email?: string
  phone?: string
  domain?: string
  industry?: string
  job_title?: string
  lifecycle_stage?: string
  deal_stage?: string
  amount?: string
  deal_type?: string
  close_date?: string
  company_name?: string
  num_employees?: string
  type?: string
  last_activity?: string
  properties?: Record<string, unknown>
}

const SAMPLE_CONTACTS: HubSpotRecord[] = [
  { id: '101', name: 'Eleanor Whitfield', email: 'eleanor@whitfield.co', phone: '+1 (555) 234-8901', job_title: 'VP of Marketing', lifecycle_stage: 'Customer', last_activity: '2026-02-15', company_name: 'Whitfield & Partners' },
  { id: '102', name: 'Marcus Chen', email: 'mchen@innovatech.io', phone: '+1 (555) 876-4321', job_title: 'CTO', lifecycle_stage: 'Opportunity', last_activity: '2026-02-14', company_name: 'InnovaTech Solutions' },
  { id: '103', name: 'Sophia Laurent', email: 'slaurent@designhaus.com', phone: '+1 (555) 567-2345', job_title: 'Creative Director', lifecycle_stage: 'Lead', last_activity: '2026-02-12', company_name: 'DesignHaus Studio' },
  { id: '104', name: 'James Harrington', email: 'jharrington@capitalgroup.net', phone: '+1 (555) 345-6789', job_title: 'Managing Director', lifecycle_stage: 'Customer', last_activity: '2026-02-10', company_name: 'Capital Growth Partners' },
  { id: '105', name: 'Aria Nakamura', email: 'aria@brightpath.org', phone: '+1 (555) 654-7890', job_title: 'Head of Operations', lifecycle_stage: 'Subscriber', last_activity: '2026-02-08', company_name: 'BrightPath Consulting' },
]

const SAMPLE_COMPANIES: HubSpotRecord[] = [
  { id: '201', name: 'Whitfield & Partners', domain: 'whitfield.co', industry: 'Professional Services', num_employees: '250', type: 'Partner' },
  { id: '202', name: 'InnovaTech Solutions', domain: 'innovatech.io', industry: 'Technology', num_employees: '1200', type: 'Customer' },
  { id: '203', name: 'DesignHaus Studio', domain: 'designhaus.com', industry: 'Creative & Design', num_employees: '45', type: 'Prospect' },
  { id: '204', name: 'Capital Growth Partners', domain: 'capitalgroup.net', industry: 'Finance', num_employees: '800', type: 'Customer' },
]

const SAMPLE_DEALS: HubSpotRecord[] = [
  { id: '301', name: 'Enterprise License Renewal', amount: '$125,000', deal_stage: 'Contract Sent', deal_type: 'Existing Business', close_date: '2026-03-15', company_name: 'Whitfield & Partners' },
  { id: '302', name: 'Platform Migration Package', amount: '$87,500', deal_stage: 'Proposal Made', deal_type: 'New Business', close_date: '2026-04-01', company_name: 'InnovaTech Solutions' },
  { id: '303', name: 'Brand Strategy Retainer', amount: '$42,000', deal_stage: 'Qualified to Buy', deal_type: 'New Business', close_date: '2026-03-28', company_name: 'DesignHaus Studio' },
  { id: '304', name: 'Annual Support Contract', amount: '$65,000', deal_stage: 'Closed Won', deal_type: 'Existing Business', close_date: '2026-02-01', company_name: 'Capital Growth Partners' },
  { id: '305', name: 'Data Analytics Suite', amount: '$210,000', deal_stage: 'Decision Maker Bought-In', deal_type: 'New Business', close_date: '2026-05-10', company_name: 'BrightPath Consulting' },
]

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getDealStageColor(stage: string): string {
  const s = (stage ?? '').toLowerCase()
  if (s.includes('closed won') || s.includes('won')) return 'bg-green-100 text-green-800 border-green-300'
  if (s.includes('closed lost') || s.includes('lost')) return 'bg-red-100 text-red-800 border-red-300'
  if (s.includes('contract') || s.includes('negotiation')) return 'bg-blue-100 text-blue-800 border-blue-300'
  if (s.includes('proposal') || s.includes('presentation')) return 'bg-purple-100 text-purple-800 border-purple-300'
  if (s.includes('qualified') || s.includes('decision')) return 'bg-amber-100 text-amber-800 border-amber-300'
  if (s.includes('appointment') || s.includes('scheduled')) return 'bg-cyan-100 text-cyan-800 border-cyan-300'
  return 'bg-secondary text-secondary-foreground border-border'
}

function getLifecycleColor(stage: string): string {
  const s = (stage ?? '').toLowerCase()
  if (s.includes('customer')) return 'bg-green-100 text-green-800 border-green-300'
  if (s.includes('opportunity')) return 'bg-blue-100 text-blue-800 border-blue-300'
  if (s.includes('lead')) return 'bg-amber-100 text-amber-800 border-amber-300'
  if (s.includes('subscriber')) return 'bg-purple-100 text-purple-800 border-purple-300'
  if (s.includes('evangelist')) return 'bg-pink-100 text-pink-800 border-pink-300'
  return 'bg-secondary text-secondary-foreground border-border'
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  )
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <HiOutlineDatabase className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="font-serif text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-md leading-relaxed">{description}</p>
    </div>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
        <HiOutlineExclamationCircle className="h-8 w-8 text-destructive" />
      </div>
      <h3 className="font-serif text-lg font-semibold text-foreground mb-2">Something went wrong</h3>
      <p className="text-sm text-muted-foreground max-w-md leading-relaxed mb-4">{message}</p>
      <Button onClick={onRetry} variant="outline" className="gap-2">
        <HiOutlineRefresh className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  )
}

export default function Page() {
  const [activeView, setActiveView] = useState<ViewType>('dashboard')
  const [records, setRecords] = useState<HubSpotRecord[]>([])
  const [dataType, setDataType] = useState<string>('mixed')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedRecord, setSelectedRecord] = useState<HubSpotRecord | null>(null)
  const [sortColumn, setSortColumn] = useState<string>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [summary, setSummary] = useState<string>('')
  const [queryInput, setQueryInput] = useState('')
  const [totalCount, setTotalCount] = useState<number>(0)
  const [sampleData, setSampleData] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showActivityPanel, setShowActivityPanel] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const queryInputRef = useRef<HTMLInputElement>(null)

  const agentActivity = useLyzrAgentEvents(sessionId)

  const callAgent = useCallback(async (message: string) => {
    setLoading(true)
    setError(null)
    setActiveAgentId(AGENT_ID)
    agentActivity.setProcessing(true)

    try {
      const result = await callAIAgent(message, AGENT_ID)

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result.success) {
        let parsed = result?.response?.result

        if (typeof parsed === 'string') {
          parsed = parseLLMJson(parsed)
        }

        const agentDataType = parsed?.data_type ?? 'mixed'
        const agentRecords = Array.isArray(parsed?.records) ? parsed.records : []
        const agentTotalCount = parsed?.total_count ?? agentRecords.length
        const agentSummary = parsed?.summary ?? ''

        setDataType(agentDataType)
        setRecords(agentRecords)
        setTotalCount(agentTotalCount)
        setSummary(agentSummary)
        setError(null)
      } else {
        setError(result?.error ?? result?.response?.message ?? 'Failed to fetch data from HubSpot. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
      agentActivity.setProcessing(false)
    }
  }, [agentActivity])

  const handleQuerySubmit = useCallback(() => {
    const q = queryInput.trim()
    if (!q) return
    callAgent(q)
  }, [queryInput, callAgent])

  const handleQuickAction = useCallback((type: 'contacts' | 'companies' | 'deals') => {
    const messages: Record<string, string> = {
      contacts: 'Fetch all my HubSpot contacts with their details',
      companies: 'Show me all companies in my HubSpot CRM',
      deals: 'List all deals in my HubSpot pipeline',
    }
    setActiveView(type)
    callAgent(messages[type])
  }, [callAgent])

  const handleSort = useCallback((column: string) => {
    setSortDirection((prev) => sortColumn === column ? (prev === 'asc' ? 'desc' : 'asc') : 'asc')
    setSortColumn(column)
  }, [sortColumn])

  const displayRecords = useMemo(() => {
    if (sampleData && records.length === 0) {
      if (activeView === 'contacts') return SAMPLE_CONTACTS
      if (activeView === 'companies') return SAMPLE_COMPANIES
      if (activeView === 'deals') return SAMPLE_DEALS
      return [...SAMPLE_CONTACTS, ...SAMPLE_COMPANIES.slice(0, 2), ...SAMPLE_DEALS.slice(0, 2)]
    }
    return records
  }, [sampleData, records, activeView])

  const filteredRecords = useMemo(() => {
    let filtered = displayRecords
    const q = searchQuery.toLowerCase().trim()

    if (q) {
      filtered = filtered.filter((r) => {
        const searchable = [
          r.name, r.email, r.phone, r.domain, r.industry,
          r.job_title, r.company_name, r.deal_stage, r.type,
          r.lifecycle_stage, r.deal_type,
        ].filter(Boolean).join(' ').toLowerCase()
        return searchable.includes(q)
      })
    }

    if (activeView === 'contacts' && dataType === 'mixed') {
      filtered = filtered.filter((r) => r.email || r.job_title || r.lifecycle_stage)
    } else if (activeView === 'companies' && dataType === 'mixed') {
      filtered = filtered.filter((r) => r.domain || r.industry || r.num_employees)
    } else if (activeView === 'deals' && dataType === 'mixed') {
      filtered = filtered.filter((r) => r.deal_stage || r.amount || r.deal_type)
    }

    return filtered
  }, [displayRecords, searchQuery, activeView, dataType])

  const sortedRecords = useMemo(() => {
    const sorted = [...filteredRecords]
    sorted.sort((a, b) => {
      const aVal = ((a as Record<string, unknown>)[sortColumn] as string) ?? ''
      const bVal = ((b as Record<string, unknown>)[sortColumn] as string) ?? ''
      const comparison = aVal.toString().localeCompare(bVal.toString(), undefined, { numeric: true })
      return sortDirection === 'asc' ? comparison : -comparison
    })
    return sorted
  }, [filteredRecords, sortColumn, sortDirection])

  const pageSize = 10
  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize))
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return sortedRecords.slice(start, start + pageSize)
  }, [sortedRecords, currentPage])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, activeView, records])

  const navItems: { key: ViewType; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <HiOutlineHome className="h-5 w-5" /> },
    { key: 'contacts', label: 'Contacts', icon: <HiOutlineUserGroup className="h-5 w-5" /> },
    { key: 'companies', label: 'Companies', icon: <HiOutlineOfficeBuilding className="h-5 w-5" /> },
    { key: 'deals', label: 'Deals', icon: <HiOutlineCurrencyDollar className="h-5 w-5" /> },
  ]

  function SortableHeader({ column, label }: { column: string; label: string }) {
    const isActive = sortColumn === column
    return (
      <TableHead className="cursor-pointer select-none hover:bg-muted/50 transition-colors" onClick={() => handleSort(column)}>
        <div className="flex items-center gap-1.5 font-sans text-xs font-medium tracking-wide uppercase text-muted-foreground">
          {label}
          {isActive && (
            sortDirection === 'asc'
              ? <HiOutlineChevronUp className="h-3 w-3" />
              : <HiOutlineChevronDown className="h-3 w-3" />
          )}
        </div>
      </TableHead>
    )
  }

  function ContactsTable() {
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-border/50">
            <SortableHeader column="name" label="Name" />
            <SortableHeader column="email" label="Email" />
            <SortableHeader column="phone" label="Phone" />
            <SortableHeader column="job_title" label="Job Title" />
            <SortableHeader column="lifecycle_stage" label="Stage" />
            <SortableHeader column="last_activity" label="Last Activity" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedRecords.map((record, idx) => (
            <TableRow key={record.id ?? idx} className="cursor-pointer hover:bg-muted/40 transition-colors border-border/30" onClick={() => setSelectedRecord(record)}>
              <TableCell className="font-medium text-sm">{record.name ?? '-'}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.email ?? '-'}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.phone ?? '-'}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.job_title ?? '-'}</TableCell>
              <TableCell>
                {record.lifecycle_stage ? (
                  <Badge variant="outline" className={getLifecycleColor(record.lifecycle_stage)}>{record.lifecycle_stage}</Badge>
                ) : <span className="text-sm text-muted-foreground">-</span>}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.last_activity ?? '-'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  function CompaniesTable() {
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-border/50">
            <SortableHeader column="name" label="Company Name" />
            <SortableHeader column="domain" label="Domain" />
            <SortableHeader column="industry" label="Industry" />
            <SortableHeader column="num_employees" label="Employees" />
            <SortableHeader column="type" label="Type" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedRecords.map((record, idx) => (
            <TableRow key={record.id ?? idx} className="cursor-pointer hover:bg-muted/40 transition-colors border-border/30" onClick={() => setSelectedRecord(record)}>
              <TableCell className="font-medium text-sm">{record.name ?? record.company_name ?? '-'}</TableCell>
              <TableCell className="text-sm">
                {record.domain ? (
                  <a href={`https://${record.domain}`} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:text-primary/80" onClick={(e) => e.stopPropagation()}>{record.domain}</a>
                ) : <span className="text-muted-foreground">-</span>}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.industry ?? '-'}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.num_employees ?? '-'}</TableCell>
              <TableCell>
                {record.type ? <Badge variant="outline">{record.type}</Badge> : <span className="text-sm text-muted-foreground">-</span>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  function DealsTable() {
    return (
      <Table>
        <TableHeader>
          <TableRow className="border-border/50">
            <SortableHeader column="name" label="Deal Name" />
            <SortableHeader column="amount" label="Amount" />
            <SortableHeader column="deal_stage" label="Stage" />
            <SortableHeader column="deal_type" label="Type" />
            <SortableHeader column="close_date" label="Close Date" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedRecords.map((record, idx) => (
            <TableRow key={record.id ?? idx} className="cursor-pointer hover:bg-muted/40 transition-colors border-border/30" onClick={() => setSelectedRecord(record)}>
              <TableCell className="font-medium text-sm">{record.name ?? '-'}</TableCell>
              <TableCell className="text-sm font-medium">{record.amount ?? '-'}</TableCell>
              <TableCell>
                {record.deal_stage ? (
                  <Badge variant="outline" className={getDealStageColor(record.deal_stage)}>{record.deal_stage}</Badge>
                ) : <span className="text-sm text-muted-foreground">-</span>}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.deal_type ?? '-'}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{record.close_date ?? '-'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  function DataTable() {
    if (activeView === 'contacts' || dataType === 'contacts') return <ContactsTable />
    if (activeView === 'companies' || dataType === 'companies') return <CompaniesTable />
    if (activeView === 'deals' || dataType === 'deals') return <DealsTable />
    return <ContactsTable />
  }

  function PaginationControls() {
    if (totalPages <= 1) return null
    return (
      <div className="flex items-center justify-between px-4 py-3 border-t border-border/30">
        <span className="text-xs text-muted-foreground font-sans">
          Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, sortedRecords.length)} of {sortedRecords.length} records
        </span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)} className="text-xs h-8 px-3">
            Previous
          </Button>
          <span className="text-xs text-muted-foreground font-sans">Page {currentPage} of {totalPages}</span>
          <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)} className="text-xs h-8 px-3">
            Next
          </Button>
        </div>
      </div>
    )
  }

  const recordEntries = selectedRecord
    ? Object.entries(selectedRecord).filter(([key, val]) => key !== 'properties' && val !== undefined && val !== null && val !== '')
    : []
  const propEntries = selectedRecord?.properties && typeof selectedRecord.properties === 'object'
    ? Object.entries(selectedRecord.properties).filter(([, val]) => val !== undefined && val !== null && val !== '')
    : []

  const currentViewLabel = activeView === 'dashboard' ? 'Dashboard' : activeView === 'contacts' ? 'Contacts' : activeView === 'companies' ? 'Companies' : 'Deals'

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? 'w-16' : 'w-56'} flex-shrink-0 bg-card border-r border-border/40 flex flex-col transition-all duration-300`}>
        <div className="p-4 border-b border-border/30">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <HiOutlineDatabase className="h-5 w-5 text-primary-foreground" />
            </div>
            {!sidebarCollapsed && (
              <div>
                <h1 className="font-serif text-base font-semibold text-foreground leading-tight tracking-wide">HubSpot</h1>
                <p className="text-[11px] text-muted-foreground font-sans">Data Explorer</p>
              </div>
            )}
          </div>
        </div>

        {!sidebarCollapsed && (
          <div className="px-4 py-2 border-b border-border/20">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span className="text-[11px] text-muted-foreground font-sans">Connected</span>
            </div>
          </div>
        )}

        <nav className="flex-1 p-2 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => { setActiveView(item.key); setSearchQuery('') }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-sans font-medium transition-all duration-200 ${activeView === item.key ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-muted/60'}`}
            >
              {item.icon}
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t border-border/30 space-y-3">
          {!sidebarCollapsed && (
            <button
              onClick={() => setShowActivityPanel(!showActivityPanel)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-sans text-muted-foreground hover:bg-muted/60 transition-colors"
            >
              <div className={`h-2 w-2 rounded-full ${agentActivity.isConnected ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
              Agent Activity
            </button>
          )}
          {!sidebarCollapsed && (
            <div className="px-3 py-2 rounded-lg bg-muted/40">
              <div className="flex items-center gap-2 mb-1">
                <div className={`h-1.5 w-1.5 rounded-full ${activeAgentId ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
                <span className="text-[10px] font-sans font-medium text-foreground">HubSpot Data Agent</span>
              </div>
              <p className="text-[10px] text-muted-foreground font-sans leading-relaxed">CRM data retrieval and analysis</p>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex items-center justify-between px-6 py-3 border-b border-border/30 bg-card/60 backdrop-blur-sm flex-shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="p-1.5 rounded-md hover:bg-muted/50 transition-colors text-muted-foreground">
              <HiOutlineChevronRight className={`h-4 w-4 transition-transform duration-200 ${sidebarCollapsed ? '' : 'rotate-180'}`} />
            </button>
            <h2 className="font-serif text-lg font-semibold text-foreground">{currentViewLabel}</h2>
            {sortedRecords.length > 0 && (
              <Badge variant="secondary" className="text-xs font-sans">{sortedRecords.length} records</Badge>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} />
              <Label htmlFor="sample-toggle" className="text-xs font-sans text-muted-foreground cursor-pointer">Sample Data</Label>
            </div>
          </div>
        </header>

        <ScrollArea className="flex-1">
          <div className="p-6 space-y-6">
            {/* Query Bar */}
            <Card className="border-border/40 shadow-sm bg-card">
              <CardContent className="p-4">
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      ref={queryInputRef}
                      placeholder="Ask about your HubSpot data..."
                      value={queryInput}
                      onChange={(e) => setQueryInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleQuerySubmit() }}
                      className="pl-10 font-sans text-sm bg-background border-border/50 focus:border-primary"
                    />
                  </div>
                  <Button onClick={handleQuerySubmit} disabled={loading || !queryInput.trim()} className="px-6 font-sans text-sm font-medium">
                    {loading ? (
                      <HiOutlineRefresh className="h-4 w-4 animate-spin" />
                    ) : 'Ask'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Dashboard Quick Actions */}
            {activeView === 'dashboard' && !loading && records.length === 0 && !sampleData && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-border/40 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer group bg-card" onClick={() => handleQuickAction('contacts')}>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                        <HiOutlineUserGroup className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-serif text-sm font-semibold text-foreground">Fetch Contacts</h3>
                        <p className="text-xs text-muted-foreground font-sans mt-0.5">View all CRM contacts</p>
                      </div>
                      <HiOutlineChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/40 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer group bg-card" onClick={() => handleQuickAction('companies')}>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                        <HiOutlineOfficeBuilding className="h-6 w-6 text-accent" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-serif text-sm font-semibold text-foreground">View Companies</h3>
                        <p className="text-xs text-muted-foreground font-sans mt-0.5">Browse company records</p>
                      </div>
                      <HiOutlineChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-accent transition-colors" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-border/40 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer group bg-card" onClick={() => handleQuickAction('deals')}>
                  <CardContent className="p-5">
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-xl bg-green-500/10 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                        <HiOutlineCurrencyDollar className="h-6 w-6 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-serif text-sm font-semibold text-foreground">Browse Deals</h3>
                        <p className="text-xs text-muted-foreground font-sans mt-0.5">Pipeline and deal stages</p>
                      </div>
                      <HiOutlineChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-green-600 transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Summary */}
            {summary && !loading && (
              <Card className="border-border/40 shadow-sm bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="font-serif text-sm font-semibold text-foreground">Summary</CardTitle>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="text-sm text-muted-foreground font-sans leading-relaxed">
                    {renderMarkdown(summary)}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Filter Bar for non-dashboard views */}
            {activeView !== 'dashboard' && (sortedRecords.length > 0 || sampleData) && (
              <div className="relative max-w-md">
                <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={`Search ${activeView}...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 font-sans text-sm bg-card border-border/50"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <HiOutlineX className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

            {/* Loading State */}
            {loading && (
              <Card className="border-border/40 shadow-sm bg-card">
                <CardContent className="p-0">
                  <LoadingSkeleton />
                </CardContent>
              </Card>
            )}

            {/* Error State */}
            {error && !loading && (
              <ErrorState message={error} onRetry={() => { if (queryInput.trim()) handleQuerySubmit(); else callAgent('Show me a summary of my HubSpot data') }} />
            )}

            {/* Data Table */}
            {!loading && !error && sortedRecords.length > 0 && (
              <Card className="border-border/40 shadow-sm bg-card overflow-hidden">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <DataTable />
                  </div>
                  <PaginationControls />
                </CardContent>
              </Card>
            )}

            {/* Empty State for specific views */}
            {!loading && !error && sortedRecords.length === 0 && activeView !== 'dashboard' && !sampleData && (
              <EmptyState
                title={`No ${activeView} found`}
                description={`Use the query bar above to fetch ${activeView} from your CRM. Try asking "Show all ${activeView}" to get started.`}
              />
            )}

            {/* Dashboard welcome */}
            {activeView === 'dashboard' && !loading && !error && records.length === 0 && !sampleData && (
              <div className="text-center pt-4">
                <p className="text-sm text-muted-foreground font-sans leading-relaxed max-w-lg mx-auto">
                  Use the query bar to ask questions about your HubSpot CRM data, or click one of the quick actions above to get started. You can also toggle Sample Data to preview the interface.
                </p>
              </div>
            )}

            {/* Total count indicator */}
            {!loading && !error && totalCount > 0 && records.length > 0 && (
              <div className="text-center">
                <p className="text-xs text-muted-foreground font-sans">
                  Total records in HubSpot: {totalCount}
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Agent Activity Panel */}
      {showActivityPanel && (
        <aside className="w-80 flex-shrink-0 border-l border-border/40 bg-card overflow-hidden">
          <div className="flex items-center justify-between p-3 border-b border-border/30">
            <span className="text-xs font-sans font-medium text-foreground">Agent Activity</span>
            <button onClick={() => setShowActivityPanel(false)} className="p-1 rounded hover:bg-muted/50 transition-colors">
              <HiOutlineX className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
          <div className="h-[calc(100vh-49px)]">
            <AgentActivityPanel
              isConnected={agentActivity.isConnected}
              events={agentActivity.events}
              thinkingEvents={agentActivity.thinkingEvents}
              lastThinkingMessage={agentActivity.lastThinkingMessage}
              activeAgentId={agentActivity.activeAgentId}
              activeAgentName={agentActivity.activeAgentName}
              isProcessing={agentActivity.isProcessing}
            />
          </div>
        </aside>
      )}

      {/* Record Detail Drawer */}
      <Sheet open={!!selectedRecord} onOpenChange={(open) => { if (!open) setSelectedRecord(null) }}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto bg-background">
          <SheetHeader className="pb-4">
            <SheetTitle className="font-serif text-xl">{selectedRecord?.name ?? 'Record Details'}</SheetTitle>
            <SheetDescription className="font-sans text-sm">
              {selectedRecord?.email ?? selectedRecord?.domain ?? selectedRecord?.deal_stage ?? 'View all properties for this record'}
            </SheetDescription>
          </SheetHeader>
          <Separator className="mb-4" />
          <div className="space-y-6">
            <div>
              <h4 className="font-serif text-sm font-semibold mb-3 text-foreground uppercase tracking-wider">Core Properties</h4>
              <div className="space-y-3">
                {recordEntries.map(([key, val]) => (
                  <div key={key} className="flex justify-between items-start gap-4 py-2 border-b border-border/20">
                    <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide whitespace-nowrap">{key.replace(/_/g, ' ')}</span>
                    <span className="text-sm text-foreground text-right break-words max-w-[60%]">{String(val)}</span>
                  </div>
                ))}
              </div>
            </div>
            {propEntries.length > 0 && (
              <div>
                <h4 className="font-serif text-sm font-semibold mb-3 text-foreground uppercase tracking-wider">Additional Properties</h4>
                <div className="space-y-3">
                  {propEntries.map(([key, val]) => (
                    <div key={key} className="flex justify-between items-start gap-4 py-2 border-b border-border/20">
                      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide whitespace-nowrap">{key.replace(/_/g, ' ')}</span>
                      <span className="text-sm text-foreground text-right break-words max-w-[60%]">{typeof val === 'object' ? JSON.stringify(val) : String(val)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
