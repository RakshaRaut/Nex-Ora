import { useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, CheckCircle2, ClipboardList, MessageSquare, Paperclip, Send, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Button, Drawer, EmptyState, Field, Input, Progress, SearchInput, Select, Textarea } from '@/components/ui/primitives';
import { InfoRow, StatTile, ViewTabs } from '@/components/ui/table';
import {
  useAddTaskAttachment,
  useAddTaskComment,
  useTasks,
  useUpdateTaskProgress,
  useUpdateTaskStatus,
} from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { PageSkeleton, QueryError, TaskPriorityBadge, TaskStatusBadge } from '../components/shared';
import { formatDateShort, formatDayMonth, todayISO } from '../lib/dates';
import type { EmployeeTask, TaskPriority, TaskStatus } from '../types';

const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Under Review', 'Completed'];

const PRIORITY_ORDER: Record<TaskPriority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

export function EmployeeTasksPage() {
  const tasks = useTasks();
  const updateStatus = useUpdateTaskStatus();
  const updateProgress = useUpdateTaskProgress();
  const addComment = useAddTaskComment();
  const addAttachment = useAddTaskAttachment();

  const [statusTab, setStatusTab] = useState<TaskStatus | 'All'>('All');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [progressValue, setProgressValue] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  const allTasks = tasks.data ?? [];
  const selected = useMemo(() => allTasks.find((task) => task.id === selectedId) ?? null, [allTasks, selectedId]);

  const openTask = (task: EmployeeTask) => {
    setSelectedId(task.id);
    setProgressValue(task.progress);
    setCommentText('');
    setAttachmentName('');
  };

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return allTasks
      .filter((task) => (statusTab === 'All' ? true : task.status === statusTab))
      .filter((task) => (term ? `${task.id} ${task.title} ${task.description} ${task.assignedBy}`.toLowerCase().includes(term) : true))
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.dueDate.localeCompare(b.dueDate));
  }, [allTasks, statusTab, query]);

  if (tasks.isLoading) return <PageSkeleton cards={4} />;
  if (tasks.isError || !tasks.data) {
    return <QueryError message={employeeErrorMessage(tasks.error)} onRetry={() => void tasks.refetch()} />;
  }

  const today = todayISO();
  const openTasks = allTasks.filter((task) => task.status !== 'Completed');
  const overdue = openTasks.filter((task) => task.dueDate < today).length;
  const dueSoon = openTasks.filter((task) => task.dueDate >= today && task.dueDate <= today).length;

  const changeStatus = (task: EmployeeTask, status: TaskStatus) => {
    updateStatus.mutate(
      { id: task.id, status },
      {
        onSuccess: (updated) => {
          setProgressValue(updated.progress);
          toast.success('Task status updated', { description: `${task.id} is now ${updated.status}.` });
        },
        onError: (error) => toast.error('Could not update status', { description: employeeErrorMessage(error) }),
      },
    );
  };

  const saveProgress = (task: EmployeeTask) => {
    updateProgress.mutate(
      { id: task.id, progress: progressValue },
      {
        onSuccess: (updated) => {
          setProgressValue(updated.progress);
          toast.success('Progress saved', { description: `${task.id} is ${updated.progress}% complete.` });
        },
        onError: (error) => toast.error('Could not save progress', { description: employeeErrorMessage(error) }),
      },
    );
  };

  const submitComment = (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    if (!commentText.trim()) {
      toast.error('Write a comment before you send it.');
      return;
    }
    addComment.mutate(
      { id: selected.id, message: commentText.trim() },
      {
        onSuccess: () => {
          toast.success('Comment added', { description: `Posted on ${selected.id}.` });
          setCommentText('');
        },
        onError: (error) => toast.error('Could not add comment', { description: employeeErrorMessage(error) }),
      },
    );
  };

  const submitAttachment = (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    if (!attachmentName.trim()) {
      toast.error('Choose a file to attach.');
      return;
    }
    addAttachment.mutate(
      { id: selected.id, name: attachmentName.trim() },
      {
        onSuccess: () => {
          toast.success('Attachment added', { description: attachmentName.trim() });
          setAttachmentName('');
        },
        onError: (error) => toast.error('Could not attach file', { description: employeeErrorMessage(error) }),
      },
    );
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Assigned work
          </>
        }
        title="My Tasks"
        description="Everything assigned to you, with progress, due dates, comments and files."
      />

      <section className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile
          label="Open tasks"
          value={openTasks.length}
          hint={`${allTasks.length - openTasks.length} completed`}
          icon={<ClipboardList className="h-4 w-4" aria-hidden="true" />}
          tone="accent"
        />
        <StatTile
          label="Overdue"
          value={overdue}
          hint="Past the due date"
          icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
          tone={overdue > 0 ? 'danger' : 'success'}
        />
        <StatTile
          label="Due today"
          value={dueSoon}
          hint="Needs attention today"
          icon={<CalendarClock className="h-4 w-4" aria-hidden="true" />}
          tone="warning"
        />
        <StatTile
          label="In review"
          value={allTasks.filter((task) => task.status === 'Under Review').length}
          hint="Waiting for feedback"
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          tone="info"
        />
      </section>

      <ViewTabs
        options={[
          { value: 'All', label: 'All tasks', count: allTasks.length },
          ...TASK_STATUSES.map((status) => ({
            value: status,
            label: status,
            count: allTasks.filter((task) => task.status === status).length,
          })),
        ]}
        value={statusTab}
        onChange={setStatusTab}
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by title, ID or assigner…"
          aria-label="Search tasks"
          className="w-full sm:w-80"
        />
        <span className="font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
          {visible.length} task(s) shown
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="surface-card">
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />}
            title={query.trim() ? 'No tasks match your search' : 'Nothing here right now'}
            description={
              query.trim()
                ? 'Try a shorter search term or choose another status tab.'
                : 'Tasks assigned to you will appear here.'
            }
          />
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {visible.map((task) => {
            const isOverdue = task.dueDate < today && task.status !== 'Completed';
            return (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => openTask(task)}
                  className="surface-card w-full p-5 text-left transition-all hover:-translate-y-0.5 hover:border-line-strong"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold leading-snug text-ink">{task.title}</p>
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
                        {task.id} · assigned by {task.assignedBy}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <TaskPriorityBadge priority={task.priority} />
                      <TaskStatusBadge status={task.status} />
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{task.description}</p>
                  <div className="mt-3">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted">
                      <span>Progress</span>
                      <span className="num font-medium text-ink-2">{task.progress}%</span>
                    </div>
                    <Progress
                      value={task.progress}
                      tone={task.status === 'Completed' ? 'success' : task.progress >= 80 ? 'accent' : 'warning'}
                      label={`${task.title} progress`}
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px]">
                    <span className={cn('font-medium', isOverdue ? 'text-danger' : 'text-muted')}>
                      Due {formatDayMonth(task.dueDate)}
                      {isOverdue ? ' · overdue' : ''}
                    </span>
                    <span className="inline-flex items-center gap-1 text-muted">
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> {task.comments.length}
                    </span>
                    <span className="inline-flex items-center gap-1 text-muted">
                      <Paperclip className="h-3.5 w-3.5" aria-hidden="true" /> {task.attachments.length}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <Drawer
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        eyebrow={selected?.id}
        title={selected?.title ?? 'Task details'}
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <TaskStatusBadge status={selected.status} />
              <TaskPriorityBadge priority={selected.priority} />
              {selected.dueDate < today && selected.status !== 'Completed' ? (
                <span className="text-[11.5px] font-medium text-danger">Overdue</span>
              ) : null}
            </div>

            <p className="text-[13px] leading-relaxed text-ink-2">{selected.description}</p>

            <dl>
              <InfoRow label="Assigned by">
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5 text-muted" aria-hidden="true" /> {selected.assignedBy}
                </span>
              </InfoRow>
              <InfoRow label="Created">{formatDateShort(selected.createdDate)}</InfoRow>
              <InfoRow label="Due date">
                <span className={selected.dueDate < today && selected.status !== 'Completed' ? 'text-danger' : undefined}>
                  {formatDateShort(selected.dueDate)}
                </span>
              </InfoRow>
            </dl>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status" htmlFor="task-status">
                <Select
                  id="task-status"
                  value={selected.status}
                  disabled={updateStatus.isPending}
                  onChange={(event) => changeStatus(selected, event.target.value as TaskStatus)}
                >
                  {TASK_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={`Progress: ${progressValue}%`} htmlFor="task-progress">
                <div className="flex h-10 items-center gap-3">
                  <input
                    id="task-progress"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={progressValue}
                    onChange={(event) => setProgressValue(Number(event.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={updateProgress.isPending}
                    disabled={progressValue === selected.progress}
                    onClick={() => saveProgress(selected)}
                  >
                    Save
                  </Button>
                </div>
              </Field>
            </div>

            <div>
              <p className="eyebrow mb-2">Attachments</p>
              {selected.attachments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-3.5 py-3 text-[12px] text-muted">
                  No files attached yet.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {selected.attachments.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-[12.5px]"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2">
                        <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                        <span className="truncate text-ink-2">{file.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-faint">{file.size}</span>
                    </li>
                  ))}
                </ul>
              )}
              <form onSubmit={submitAttachment} className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                <Input
                  value={attachmentName}
                  onChange={(event) => setAttachmentName(event.target.value)}
                  placeholder="File name, for example notes.pdf"
                  aria-label="Attachment file name"
                  className="flex-1"
                />
                <Button type="submit" variant="secondary" loading={addAttachment.isPending}>
                  <Paperclip className="h-4 w-4" aria-hidden="true" /> Attach
                </Button>
              </form>
            </div>

            <div>
              <p className="eyebrow mb-2">Comments ({selected.comments.length})</p>
              {selected.comments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-3.5 py-3 text-[12px] text-muted">
                  No comments yet. Start the discussion below.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {selected.comments.map((comment) => (
                    <li key={comment.id} className="rounded-xl border border-line bg-surface-2/60 px-3.5 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="text-[12.5px] font-medium text-ink">{comment.author}</p>
                        <span className="font-mono text-[10px] text-faint">{formatDateShort(comment.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{comment.message}</p>
                    </li>
                  ))}
                </ul>
              )}
              <form onSubmit={submitComment} className="mt-3 space-y-2">
                <Textarea
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder="Write a comment…"
                  aria-label="New comment"
                  rows={2}
                  className="min-h-16"
                />
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" size="sm" loading={addComment.isPending}>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" /> Send comment
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
