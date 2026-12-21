import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  ShieldAlert,
  Trash2,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common';
import { Button, Field, Input, Modal, Select } from '@/components/ui/primitives';
import { DataTable, StatTile, type Column } from '@/components/ui/table';
import { useDeleteDocument, useDocuments, useUploadDocument } from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { DEFAULT_EMPLOYEE_PERMISSIONS } from '../permissions';
import { ConfirmDialog, DocumentStatusBadge, PageSkeleton, QueryError } from '../components/shared';
import { formatDateShort } from '../lib/dates';
import type { DocumentCategory, DocumentUploadInput, EmployeeDocument } from '../types';

const CATEGORIES: DocumentCategory[] = [
  'Employment Documents',
  'Identification Documents',
  'Contracts',
  'Certificates',
  'Educational Documents',
  'Training Certificates',
  'Payslips',
  'Other Documents',
];

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function EmployeeDocumentsPage() {
  const documents = useDocuments();
  const upload = useUploadDocument();
  const remove = useDeleteDocument();
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;

  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | 'All'>('All');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('Other Documents');
  const [uploadExpiry, setUploadExpiry] = useState('');
  const [uploadSize, setUploadSize] = useState<string | undefined>(undefined);
  const [uploadMime, setUploadMime] = useState<string | undefined>(undefined);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<EmployeeDocument | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    const all = documents.data ?? [];
    return categoryFilter === 'All' ? all : all.filter((doc) => doc.category === categoryFilter);
  }, [documents.data, categoryFilter]);

  if (documents.isLoading) return <PageSkeleton cards={4} />;
  if (documents.isError || !documents.data) {
    return <QueryError message={employeeErrorMessage(documents.error)} onRetry={() => void documents.refetch()} />;
  }

  const all = documents.data;
  const verified = all.filter((doc) => doc.status === 'Verified').length;
  const pending = all.filter((doc) => doc.status === 'Pending Review').length;
  const expired = all.filter((doc) => doc.status === 'Expired').length;

  const openUpload = () => {
    if (!permissions.uploadDocuments) {
      toast.error('Document upload is not available for your account.');
      return;
    }
    setUploadName('');
    setUploadCategory('Other Documents');
    setUploadExpiry('');
    setUploadSize(undefined);
    setUploadMime(undefined);
    setErrors({});
    if (fileInputRef.current) fileInputRef.current.value = '';
    setUploadOpen(true);
  };

  const closeUpload = () => {
    if (upload.isPending) return;
    setUploadOpen(false);
  };

  const onPickFile = (file: File | null) => {
    if (!file) return;
    setUploadName(file.name);
    setUploadSize(formatSize(file.size));
    setUploadMime(file.type || 'application/octet-stream');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!uploadName.trim()) next.name = 'Choose a file to upload.';
    if (uploadExpiry) {
      const today = new Date().toISOString().slice(0, 10);
      if (uploadExpiry < today) next.expiryDate = 'The expiry date cannot be in the past.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const input: DocumentUploadInput = {
      name: uploadName.trim(),
      category: uploadCategory,
      size: uploadSize,
      mimeType: uploadMime,
      expiryDate: uploadExpiry || null,
    };
    upload.mutate(input, {
      onSuccess: (doc) => {
        toast.success('Document uploaded', { description: `${doc.name} is pending HR review.` });
        setUploadOpen(false);
      },
      onError: (error) => toast.error('Could not upload document', { description: employeeErrorMessage(error) }),
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    remove.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success('Document deleted', { description: deleteTarget.name });
        setDeleteTarget(null);
      },
      onError: (error) => toast.error('Could not delete document', { description: employeeErrorMessage(error) }),
    });
  };

  const columns: Column<EmployeeDocument>[] = [
    {
      key: 'name',
      header: 'Document',
      sortValue: (row) => row.name,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-2 ring-1 ring-line">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-ink">{row.name}</p>
            <p className="mt-0.5 font-mono text-[10px] text-faint">
              {row.size} · uploaded by {row.uploadedBy === 'hr' ? 'HR' : 'you'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortValue: (row) => row.category,
      render: (row) => <span className="text-ink-2">{row.category}</span>,
    },
    {
      key: 'uploadedAt',
      header: 'Uploaded',
      sortValue: (row) => row.uploadedAt,
      render: (row) => formatDateShort(row.uploadedAt),
    },
    {
      key: 'expiryDate',
      header: 'Expires',
      sortValue: (row) => row.expiryDate ?? '',
      render: (row) => (row.expiryDate ? formatDateShort(row.expiryDate) : '—'),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (row) => row.status,
      render: (row) => <DocumentStatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) =>
        row.canDelete && permissions.deleteDocuments ? (
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Delete ${row.name}`}
            onClick={(event) => {
              event.stopPropagation();
              setDeleteTarget(row);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete
          </Button>
        ) : (
          <span className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-faint">HR managed</span>
        ),
    },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Records
          </>
        }
        title="My Documents"
        description="Your employment records, certificates and identity documents. HR-managed files are read-only."
        actions={
          permissions.uploadDocuments ? (
            <Button variant="primary" onClick={openUpload}>
              <Upload className="h-4 w-4" aria-hidden="true" /> Upload document
            </Button>
          ) : null
        }
      />

      <section className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Total documents"
          value={all.length}
          hint="On file"
          icon={<FileText className="h-4 w-4" aria-hidden="true" />}
          tone="accent"
        />
        <StatTile
          label="Verified"
          value={verified}
          hint="Checked by HR"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="success"
        />
        <StatTile
          label="Pending review"
          value={pending}
          hint="Waiting for HR"
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
        <StatTile
          label="Expired"
          value={expired}
          hint="Needs an update"
          icon={<TriangleAlert className="h-4 w-4" aria-hidden="true" />}
          tone={expired > 0 ? 'danger' : 'neutral'}
        />
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Document library</p>
            <h2 className="mt-1 text-[16px] font-semibold tracking-[-0.02em] text-ink">Files and certificates</h2>
          </div>
        </div>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchKeys={(row) => `${row.name} ${row.category} ${row.status}`}
          placeholder="Search by name, category or status…"
          pageSize={8}
          initialSort={{ key: 'uploadedAt', direction: 'desc' }}
          emptyTitle="No documents in this category"
          emptyDescription="Choose another category or upload a new document."
          toolbar={
            <Select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as DocumentCategory | 'All')}
              aria-label="Filter by category"
              className="w-56"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          }
        />
      </section>

      {!permissions.uploadDocuments ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[12px] text-muted">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          Document uploads are turned off for your account. Contact HR if you need to add a file.
        </p>
      ) : null}

      <Modal
        open={uploadOpen}
        onClose={closeUpload}
        title="Upload document"
        description="New uploads go to HR for review before they are verified."
        footer={
          <>
            <Button variant="secondary" onClick={closeUpload} disabled={upload.isPending}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="employee-document-form" loading={upload.isPending}>
              Upload
            </Button>
          </>
        }
      >
        <form id="employee-document-form" onSubmit={submit} className="space-y-4" noValidate>
          <Field label="File" htmlFor="doc-file" required error={errors.name} hint="PDF, image or document up to 10 MB.">
            <input
              ref={fileInputRef}
              id="doc-file"
              type="file"
              onChange={(event) => onPickFile(event.target.files?.[0] ?? null)}
              className="block w-full cursor-pointer rounded-xl border border-dashed border-line bg-surface-2/60 px-3.5 py-3 text-[12.5px] text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-white"
            />
          </Field>
          <Field label="Document name" htmlFor="doc-name" hint="This name is filled from the file. You can edit it.">
            <Input
              id="doc-name"
              value={uploadName}
              onChange={(event) => setUploadName(event.target.value)}
              placeholder="certificate.pdf"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="doc-category" required>
              <Select
                id="doc-category"
                value={uploadCategory}
                onChange={(event) => setUploadCategory(event.target.value as DocumentCategory)}
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Expiry date" htmlFor="doc-expiry" error={errors.expiryDate} hint="Optional, for documents that expire.">
              <Input
                id="doc-expiry"
                type="date"
                value={uploadExpiry}
                onChange={(event) => setUploadExpiry(event.target.value)}
              />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete document"
        description={
          deleteTarget
            ? `Delete “${deleteTarget.name}”? You can upload it again later, but HR will need to review it again.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Keep document"
        danger
        loading={remove.isPending}
        onConfirm={confirmDelete}
        onClose={() => {
          if (!remove.isPending) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
