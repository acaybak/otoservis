const API_BASE = import.meta.env.VITE_API_URL || 'https://otoservis-api-lsuv.onrender.com/api/v1';

// Müşteri portalı (randevu + araç geçmişi linkleri buradan üretilir)
export const PORTAL_URL = (import.meta.env.VITE_PORTAL_URL as string) || 'https://portal.otoservisapp.com';

// API soğuk başlatma önleyici: sunucu uykudaysa sayfa açılışında arka planda uyandırır.
// Kullanıcı formu doldururken API hazır hale gelir. Sessizce çalışır, hata fırlatmaz.
export function warmupApi() {
  fetch(`${API_BASE}/health`, { method: 'GET', cache: 'no-store' }).catch(() => {});
}

let accessToken: string | null = null;

export function setToken(token: string | null) {
  accessToken = token;
  if (token) localStorage.setItem('access_token', token);
  else localStorage.removeItem('access_token');
}

export function getToken() {
  if (accessToken) return accessToken;
  const stored = localStorage.getItem('access_token');
  if (stored) { accessToken = stored; return stored; }
  return null;
}

async function request<T>(method: string, path: string, body?: any, tenantId?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (tenantId) headers['x-tenant-id'] = tenantId;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Ağ/CORS erişim hatası: ham "Failed to fetch" yerine anlaşılır mesaj göster
    throw new Error('Sunucuya ulaşılamadı. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.');
  }

  if (!res.ok) {
    // API hata gövdesi: { success: false, error: { code, message } }
    const err = await res.json().catch(() => null) as any;
    const msg = err?.error?.message || err?.message || `Sunucu hatası (${res.status})`;
    throw new Error(msg);
  }

  return res.json();
}

export const api = {
  get: <T>(path: string, tenantId?: string) => request<T>('GET', path, undefined, tenantId),
  post: <T>(path: string, body?: any, tenantId?: string) => request<T>('POST', path, body, tenantId),
  patch: <T>(path: string, body?: any, tenantId?: string) => request<T>('PATCH', path, body, tenantId),
  put: <T>(path: string, body?: any, tenantId?: string) => request<T>('PUT', path, body, tenantId),
  delete: <T>(path: string, tenantId?: string) => request<T>('DELETE', path, undefined, tenantId),
};

// Auth
export const authApi = {
  register: (data: { tenantName: string; tenantSlug: string; adminEmail: string; adminPassword: string; adminFirstName: string; adminLastName: string; phone?: string; address?: string; city?: string }) =>
    api.post<any>('/tenants/setup', data),
  login: (data: { email: string; password: string }) =>
    api.post<any>('/auth/login', data),
  me: () => api.get<any>('/auth/me'),
};

// Tenants
export const tenantApi = {
  setup: (data: { name: string; slug: string; timezone?: string }) =>
    api.post<any>('/tenants/setup', data),
  getMe: () => api.get<any>('/tenants/me'),
  updateMe: (data: { name?: string; phone?: string; email?: string; address?: string; city?: string; website?: string }) =>
    api.patch<any>('/tenants/me', data),
};

// Customers
export const customerApi = {
  list: (tenantId: string, params?: string) =>
    api.get<any>(`/customers${params ? `?${params}` : ''}`, tenantId),
  get: (tenantId: string, id: string) =>
    api.get<any>(`/customers/${id}`, tenantId),
  create: (tenantId: string, data: any) =>
    api.post<any>('/customers', data, tenantId),
  update: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/customers/${id}`, data, tenantId),
  remove: (tenantId: string, id: string) =>
    api.delete<any>(`/customers/${id}`, tenantId),
};

// Vehicles
export const vehicleApi = {
  list: (tenantId: string, params?: string) =>
    api.get<any>(`/vehicles${params ? `?${params}` : ''}`, tenantId),
  get: (tenantId: string, id: string) =>
    api.get<any>(`/vehicles/${id}`, tenantId),
  create: (tenantId: string, data: any) =>
    api.post<any>('/vehicles', data, tenantId),
  update: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/vehicles/${id}`, data, tenantId),
  remove: (tenantId: string, id: string) =>
    api.delete<any>(`/vehicles/${id}`, tenantId),
};

// Service Orders
export const serviceOrderApi = {
  list: (tenantId: string, params?: string) =>
    api.get<any>(`/service-orders${params ? `?${params}` : ''}`, tenantId),
  get: (tenantId: string, id: string) =>
    api.get<any>(`/service-orders/${id}`, tenantId),
  create: (tenantId: string, data: any) =>
    api.post<any>('/service-orders', data, tenantId),
  update: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/service-orders/${id}`, data, tenantId),
  remove: (tenantId: string, id: string) =>
    api.delete<any>(`/service-orders/${id}`, tenantId),
};

// Accounting
export const accountingApi = {
  getDashboard: (tenantId: string) =>
    api.get<any>('/accounting/dashboard', tenantId),
  getCustomerAccounts: (tenantId: string) =>
    api.get<any>('/accounting/customer-accounts', tenantId),
  getPayments: (tenantId: string, params?: string) =>
    api.get<any>(`/accounting/payments${params ? `?${params}` : ''}`, tenantId),
  recordPayment: (tenantId: string, data: any) =>
    api.post<any>('/accounting/payments', data, tenantId),
  getInvoices: (tenantId: string, params?: string) =>
    api.get<any>(`/accounting/invoices${params ? `?${params}` : ''}`, tenantId),
  createInvoice: (tenantId: string, data: any) =>
    api.post<any>('/accounting/invoices', data, tenantId),
};

// Reporting
export const reportingApi = {
  getDashboard: (tenantId: string) =>
    api.get<any>('/reporting/dashboard', tenantId),
  getSales: (tenantId: string, params?: string) =>
    api.get<any>(`/reporting/sales${params ? `?${params}` : ''}`, tenantId),
  getInventory: (tenantId: string) =>
    api.get<any>('/reporting/inventory', tenantId),
  getAging: (tenantId: string) =>
    api.get<any>('/reporting/aging', tenantId),
};

// Settings
export const settingsApi = {
  get: (tenantId: string) => api.get<any>('/settings', tenantId),
  update: (tenantId: string, data: any) => api.put<any>('/settings', data, tenantId),
};

// Appointments
export const appointmentApi = {
  list: (tenantId: string, params?: string) =>
    api.get<any>(`/appointments${params ? `?${params}` : ''}`, tenantId),
  get: (tenantId: string, id: string) =>
    api.get<any>(`/appointments/${id}`, tenantId),
  create: (tenantId: string, data: any) =>
    api.post<any>('/appointments', data, tenantId),
  update: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/appointments/${id}`, data, tenantId),
  remove: (tenantId: string, id: string) =>
    api.delete<any>(`/appointments/${id}`, tenantId),
  changeStatus: (tenantId: string, id: string, data: { status: string; note?: string }) =>
    api.post<any>(`/appointments/${id}/status`, data, tenantId),
};

// Inventory / Products
export const inventoryApi = {
  listProducts: (tenantId: string, params?: string) =>
    api.get<any>(`/inventory/products${params ? `?${params}` : ''}`, tenantId),
  getProduct: (tenantId: string, id: string) =>
    api.get<any>(`/inventory/products/${id}`, tenantId),
  createProduct: (tenantId: string, data: any) =>
    api.post<any>('/inventory/products', data, tenantId),
  updateProduct: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/inventory/products/${id}`, data, tenantId),
  removeProduct: (tenantId: string, id: string) =>
    api.delete<any>(`/inventory/products/${id}`, tenantId),
  listSuppliers: (tenantId: string) =>
    api.get<any>('/inventory/suppliers', tenantId),
  createSupplier: (tenantId: string, data: any) =>
    api.post<any>('/inventory/suppliers', data, tenantId),
  updateSupplier: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/inventory/suppliers/${id}`, data, tenantId),
  removeSupplier: (tenantId: string, id: string) =>
    api.delete<any>(`/inventory/suppliers/${id}`, tenantId),
};

// Maintenance
export const maintenanceApi = {
  listRecords: (tenantId: string, params?: string) =>
    api.get<any>(`/maintenance-records${params ? `?${params}` : ''}`, tenantId),
  getRecord: (tenantId: string, id: string) =>
    api.get<any>(`/maintenance-records/${id}`, tenantId),
  createRecord: (tenantId: string, data: any) =>
    api.post<any>('/maintenance-records', data, tenantId),
  updateRecord: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/maintenance-records/${id}`, data, tenantId),
  removeRecord: (tenantId: string, id: string) =>
    api.delete<any>(`/maintenance-records/${id}`, tenantId),
  listTypes: (tenantId: string) =>
    api.get<any>('/maintenance-types', tenantId),
  createType: (tenantId: string, data: any) =>
    api.post<any>('/maintenance-types', data, tenantId),
  listSchedules: (tenantId: string, vehicleId?: string) =>
    api.get<any>(`/vehicle-maintenances${vehicleId ? `?vehicleId=${vehicleId}` : ''}`, tenantId),
  createSchedule: (tenantId: string, data: any) =>
    api.post<any>('/vehicle-maintenances', data, tenantId),
  updateSchedule: (tenantId: string, id: string, data: any) =>
    api.patch<any>(`/vehicle-maintenances/${id}`, data, tenantId),
};

// Service Order Parts & Labor
export const serviceOrderPartsApi = {
  addPart: (tenantId: string, orderId: string, data: any) =>
    api.post<any>(`/service-orders/${orderId}/parts`, data, tenantId),
  removePart: (tenantId: string, orderId: string, partId: string) =>
    api.delete<any>(`/service-orders/${orderId}/parts/${partId}`, tenantId),
  addLabor: (tenantId: string, orderId: string, data: any) =>
    api.post<any>(`/service-orders/${orderId}/labor`, data, tenantId),
  removeLabor: (tenantId: string, orderId: string, laborId: string) =>
    api.delete<any>(`/service-orders/${orderId}/labor/${laborId}`, tenantId),
  addNote: (tenantId: string, orderId: string, data: { text: string }) =>
    api.post<any>(`/service-orders/${orderId}/notes`, data, tenantId),
};

// Admin (Super Admin)
export const adminApi = {
  getStats: () => api.get<any>('/admin/stats'),
  getTenants: () => api.get<any>('/admin/tenants'),
  getTenantDetail: (id: string) => api.get<any>(`/admin/tenants/${id}`),
  updateTenantStatus: (id: string, status: string) => api.patch<any>(`/admin/tenants/${id}/status`, { status }),
  // Tenant data CRUD
  getTenantData: (tenantId: string, dataType: string) => api.get<any>(`/admin/tenants/${tenantId}/data/${dataType}`),
  updateTenantData: (tenantId: string, dataType: string, id: string, data: any) => api.patch<any>(`/admin/tenants/${tenantId}/data/${dataType}/${id}`, data),
  deleteTenantData: (tenantId: string, dataType: string, id: string) => api.delete<any>(`/admin/tenants/${tenantId}/data/${dataType}/${id}`),
  createTenantUser: (tenantId: string, data: { email: string; password: string; firstName: string; lastName: string }) => api.post<any>(`/admin/tenants/${tenantId}/users`, data),
  resetUserPassword: (userId: string, newPassword: string) => api.post<any>(`/admin/users/${userId}/reset-password`, { newPassword }),
};

// License
export const licenseApi = {
  // Public
  validate: (key: string) => api.post<any>('/licenses/validate', { key }),
  activate: (key: string, tenantId: string, machineId: string) => api.post<any>('/licenses/activate', { key, tenantId, machineId }),
  check: (tenantId: string) => api.post<any>('/licenses/check', { tenantId }),
  // Admin
  createKeys: (count: number, planType?: string, maxUsers?: number, duration?: number, note?: string) =>
    api.post<any>('/licenses/keys', { count, planType, maxUsers, duration, note }),
  listKeys: () => api.get<any>('/licenses/keys'),
  listLicenses: () => api.get<any>('/licenses'),
  updateStatus: (id: string, status: string) => api.patch<any>(`/licenses/${id}/status`, { status }),
  createForTenant: (tenantId: string, planType: string, maxUsers: number, duration: number) =>
    api.post<any>('/licenses/create-for-tenant', { tenantId, planType, maxUsers, duration }),
  extend: (id: string, additionalDays: number) =>
    api.patch<any>(`/licenses/${id}/extend`, { additionalDays }),
};

// Quotes
export const quoteApi = {
  list: (tenantId: string) => api.get<any>('/quotes', tenantId),
  create: (tenantId: string, data: any) => api.post<any>('/quotes', data, tenantId),
  update: (tenantId: string, id: string, data: any) => api.patch<any>(`/quotes/${id}`, data, tenantId),
  remove: (tenantId: string, id: string) => api.delete<any>(`/quotes/${id}`, tenantId),
  changeStatus: (tenantId: string, id: string, status: string) => api.patch<any>(`/quotes/${id}/status`, { status }, tenantId),
};

// Invoices
export const invoiceApi = {
  list: (tenantId: string) => api.get<any>('/accounting/invoices', tenantId),
  create: (tenantId: string, data: any) => api.post<any>('/accounting/invoices', data, tenantId),
  update: (tenantId: string, id: string, data: any) => api.patch<any>(`/accounting/invoices/${id}`, data, tenantId),
};

// SMS (Bakım hatırlatma — NetGSM)
export const smsApi = {
  getConfig: (tenantId: string) => api.get<any>('/sms/config', tenantId),
  saveConfig: (tenantId: string, data: { usercode?: string; password?: string; senderTitle?: string; template?: string }) =>
    api.put<any>('/sms/config', data, tenantId),
  maintenanceTypes: (tenantId: string) => api.get<any>('/sms/maintenance-types', tenantId),
  maintenanceDue: (tenantId: string, params?: { maintenanceTypeId?: string; scope?: 'overdue' | 'soon' | 'all' }) => {
    const qs = new URLSearchParams();
    if (params?.maintenanceTypeId) qs.set('maintenanceTypeId', params.maintenanceTypeId);
    if (params?.scope) qs.set('scope', params.scope);
    const s = qs.toString();
    return api.get<any>(`/sms/maintenance-due${s ? `?${s}` : ''}`, tenantId);
  },
  sendMaintenanceDue: (tenantId: string, items?: { vehicleId: string; maintenanceTypeId: string }[]) =>
    api.post<any>('/sms/maintenance-due/send', { items }, tenantId),
};
