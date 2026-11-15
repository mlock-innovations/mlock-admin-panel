'use client';

import { useMemo, useState } from 'react';
import { FileText, Plus } from 'lucide-react';
import DataTable from '@/components/data-table/DataTable';
import TableCard from '@/components/data-table/TableCard';
import EmptyState from '@/components/shared/EmptyState';
import FilterChips from '@/components/shared/FilterChips';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTemplates } from '../hooks/useTemplates';
import {
  EMPTY_TEMPLATE_FORM,
  buildTemplateCategoryChips,
  duplicateFormValues,
  filterTemplatesByCategory,
  templateCountLabel,
  type TemplateCategoryFilter,
  type TemplateFormValues,
} from '../lib/template-display';
import type { NotificationTemplate } from '../types/template.types';
import { DeleteTemplateDialog } from './DeleteTemplateDialog';
import { TemplateFormSheet } from './TemplateFormSheet';
import { buildTemplateColumns } from './template-columns';
import { useCan } from '@/lib/use-can';

interface TemplatesPanelProps {
  onUse: (template: NotificationTemplate) => void;
}

interface FormState {
  initial: TemplateFormValues;
  subtitle?: string;
}

export function TemplatesPanel({ onUse }: TemplatesPanelProps) {
  const { templates, loading, error, deletingId, saveTemplate, removeTemplate, refresh } = useTemplates();
  const canChange = useCan('templates.change');
  const canBroadcast = useCan('broadcast.send');
  const [filter, setFilter] = useState<TemplateCategoryFilter>('all');
  const [formState, setFormState] = useState<FormState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<NotificationTemplate | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const chips = useMemo(() => buildTemplateCategoryChips(templates, filter), [templates, filter]);
  const visible = useMemo(() => filterTemplatesByCategory(templates, filter), [templates, filter]);

  const columns = useMemo(
    () =>
      buildTemplateColumns({
        onUse,
        canChange,
        canUse: canBroadcast,
        onDuplicate: (template) => {
          const initial = duplicateFormValues(template);
          if (initial === null) return;
          setFormState({ initial, subtitle: `Copied from \u201C${template.name}\u201D. Give it a unique name before saving.` });
        },
        onDelete: (template) => {
          setDeleteError('');
          setPendingDelete(template);
        },
        deletingId,
      }),
    [onUse, deletingId, canChange, canBroadcast],
  );

  const deleting = pendingDelete !== null && deletingId === pendingDelete.id;

  async function confirmDelete() {
    if (!canChange) return;
    if (pendingDelete === null) return;
    const result = await removeTemplate(pendingDelete.id);
    if (result.ok) setPendingDelete(null);
    else setDeleteError(result.message);
  }

  function openNew() {
    if (!canChange) return;
    setFormState({ initial: EMPTY_TEMPLATE_FORM });
  }

  return (
    <>
      <TableCard>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <FilterChips ariaLabel="Filter templates by category" options={chips} value={filter} onChange={setFilter} />
          <div className="flex items-center gap-3">
            {!loading && !error ? <span className="text-xs text-muted-foreground">{templateCountLabel(visible.length)}</span> : null}
            {canChange ? (
              <Button type="button" onClick={openNew}>
                <Plus aria-hidden="true" />
                New template
              </Button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((row) => (
              <Skeleton key={row} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <p role="alert" className="text-sm text-muted-foreground">
              {error}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Try again
            </Button>
          </div>
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center pb-12">
            <EmptyState
              icon={<FileText size={32} aria-hidden="true" />}
              title="No templates yet"
              description="Save a message you send often, then reuse it in a broadcast."
            />
            {canChange ? (
              <Button type="button" variant="outline" className="-mt-10" onClick={openNew}>
                <Plus aria-hidden="true" />
                Create your first template
              </Button>
            ) : null}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState title="No templates in this category" description="Choose another category, or create a new template." />
        ) : (
          <DataTable ariaLabel="Notification templates" columns={columns} rows={visible} rowKey={(template) => template.id} />
        )}
      </TableCard>

      {formState !== null ? (
        <TemplateFormSheet
          initial={formState.initial}
          subtitle={formState.subtitle}
          onSubmit={saveTemplate}
          onClose={() => setFormState(null)}
        />
      ) : null}

      <DeleteTemplateDialog
        template={pendingDelete}
        deleting={deleting}
        error={deleteError}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
