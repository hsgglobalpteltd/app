const WORKER_URL = 'https://ib-v2.hsgglobalpteltd.workers.dev';

export interface AdminUser {
  name: string;
  email: string;
}

export interface OvertimeSessionData {
  clock_in: {
    timestamp: number;
    photo_url: string;
  };
  clock_out: {
    timestamp: number;
    photo_url: string | null;
    auto_closed?: boolean;
  } | null;
  total_minutes: number;
  auto_closed: boolean;
}

export interface OvertimeRecord {
  id: string;
  employee_id: string;
  work_mode: 'alone' | 'team';
  task_description: string;
  approved_by: string;
  status: 'active' | 'completed';
  session_data: OvertimeSessionData;
  created_at: number;
  updated_at: number;
}

export interface ActiveSessionResponse {
  success: boolean;
  active: OvertimeRecord | null;
  auto_closed_notice?: string;
  resolved_record?: OvertimeRecord;
  error?: string;
}

export async function fetchAdmins(): Promise<AdminUser[]> {
  try {
    const res = await fetch(`${WORKER_URL}/api/overtime/admins?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.admins || [];
  } catch (err) {
    console.error('Failed to fetch admins:', err);
    return [];
  }
}

export async function fetchActiveSession(employeeId: string): Promise<ActiveSessionResponse> {
  try {
    const res = await fetch(`${WORKER_URL}/api/overtime/active?employee_id=${encodeURIComponent(employeeId)}&t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err: any) {
    console.error('Failed to fetch active session:', err);
    return { success: false, active: null, error: err.message };
  }
}

export async function clockIn(payload: {
  employee_id: string;
  task_description: string;
  work_mode: 'alone' | 'team';
  approved_by: string;
  photo_base64: string;
}): Promise<{ success: boolean; record?: OvertimeRecord; error?: string }> {
  try {
    const res = await fetch(`${WORKER_URL}/api/overtime/clock-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to clock in' };
  }
}

export async function clockOut(payload: {
  id: string;
  photo_base64: string;
}): Promise<{ success: boolean; record?: OvertimeRecord; error?: string }> {
  try {
    const res = await fetch(`${WORKER_URL}/api/overtime/clock-out`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to clock out' };
  }
}

export async function fetchHistory(employeeId: string): Promise<OvertimeRecord[]> {
  try {
    const res = await fetch(`${WORKER_URL}/api/overtime/history?employee_id=${encodeURIComponent(employeeId)}&t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.history || [];
  } catch (err) {
    console.error('Failed to fetch overtime history:', err);
    return [];
  }
}
