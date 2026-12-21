import { apiGet, apiPatch, apiPost, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { EmployeeTask, TaskAttachment, TaskComment, TaskStatus } from '../types';

export function fetchMyTasks(): Promise<EmployeeTask[]> {
  return employeeRequest(
    () => demo.getMyTasks(),
    () => apiGet<EmployeeTask[]>('/tasks/assigned-to-me'),
  );
}

export function fetchTask(id: string): Promise<EmployeeTask> {
  return employeeRequest(
    () => demo.getTask(id),
    () => apiGet<EmployeeTask>(`/tasks/${id}`),
  );
}

export function updateTaskStatus(id: string, status: TaskStatus): Promise<EmployeeTask> {
  return employeeRequest(
    () => demo.updateTaskStatus(id, status),
    () => apiPatch<EmployeeTask>(`/tasks/${id}/status`, { status }),
  );
}

export function updateTaskProgress(id: string, progress: number): Promise<EmployeeTask> {
  return employeeRequest(
    () => demo.updateTaskProgress(id, progress),
    () => apiPatch<EmployeeTask>(`/tasks/${id}/progress`, { progress }),
  );
}

export function addTaskComment(id: string, message: string): Promise<TaskComment> {
  return employeeRequest(
    () => demo.addTaskComment(id, message),
    () => apiPost<TaskComment>(`/tasks/${id}/comments`, { message }),
  );
}

export function addTaskAttachment(id: string, name: string): Promise<TaskAttachment> {
  return employeeRequest(
    () => demo.addTaskAttachment(id, name),
    () => apiPost<TaskAttachment>(`/tasks/${id}/attachments`, { name }),
  );
}
