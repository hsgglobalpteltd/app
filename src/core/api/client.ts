import type { Employee } from '../types/auth';

export const WORKER_URL = 'https://dash.hsgglobalpteltd.workers.dev';

export async function fetchEmployees(): Promise<Employee[]> {
  try {
    const res = await fetch(`${WORKER_URL}/api/app-auth/employees?t=${Date.now()}`);
    if (!res.ok) {
      throw new Error(`Failed to fetch employees: HTTP ${res.status}`);
    }
    const data = await res.json();
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  } catch (err) {
    console.warn("Could not fetch centralized employees:", err);
    return [];
  }
}
