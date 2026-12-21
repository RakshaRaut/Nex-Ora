import { apiGet, apiPatch, employeeRequest } from './client';
import * as demo from './demoBackend';
import type { Announcement } from '../types';

export function fetchAnnouncements(): Promise<Announcement[]> {
  return employeeRequest(
    () => demo.getAnnouncements(),
    () => apiGet<Announcement[]>('/announcements'),
  );
}

export function markAnnouncementRead(id: string): Promise<Announcement> {
  return employeeRequest(
    () => demo.markAnnouncementRead(id),
    () => apiPatch<Announcement>(`/announcements/${id}/read`),
  );
}
