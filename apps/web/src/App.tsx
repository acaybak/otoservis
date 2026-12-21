import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, useSearchParams, useParams } from 'react-router-dom';
import { authApi, setToken, getToken, customerApi, vehicleApi, serviceOrderApi, accountingApi, reportingApi, adminApi, licenseApi, tenantApi, PORTAL_URL, warmupApi, appointmentApi, inventoryApi, maintenanceApi, serviceOrderPartsApi, quoteApi, invoiceApi, smsApi } from './services/api';

// Yönetim paneli (Lisans Yönetimi dahil) yalnızca bu e-postalara açıktır.
// Sunucu tarafındaki ADMIN_EMAILS listesiyle (render.yaml) aynı tutulmalıdır.
const ADMIN_EMAILS = ['acaybak@gmail.com', 'test2@otoservis.com'];

// ============ TOAST NOTIFICATION ============
interface Toast { id: number; message: string; type: 'success' | 'error' | 'info' }
const ToastContext = createContext<{ addToast: (msg: string, type: 'success' | 'error' | 'info') => void }>({ addToast: () => {} });
function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);
  const colors = { success: { bg: '#f0fdf4', border: '#86efac', text: '#166534' }, error: { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b' }, info: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af' } };
  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 'calc(100vw - 40px)' }}>
        {toasts.map(t => {
          const c = colors[t.type];
          return <div key={t.id} style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text, padding: '14px 20px', borderRadius: 10, fontSize: 14, fontWeight: 600, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', animation: 'slideIn 0.3s ease', maxWidth: 'calc(100vw - 40px)' }}>{t.type === 'success' ? '✓ ' : t.type === 'error' ? '✕ ' : 'ℹ '}{t.message}</div>;
        })}
      </div>
    </ToastContext.Provider>
  );
}
function useToast() { return useContext(ToastContext); }

// ============ RESPONSIVE (MOBILE) ============
function useIsMobile(breakpoint = 900) {
  const [isMobile, setIsMobile] = useState<boolean>(() => window.innerWidth < breakpoint);
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, [breakpoint]);
  return isMobile;
}

// ============ STYLES ============
const S = {
  page: { minHeight: '100vh', background: '#f1f5f9' } as React.CSSProperties,
  loginWrap: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'linear-gradient(165deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)' } as React.CSSProperties,
  loginCard: { background: 'white', borderRadius: 16, padding: 'clamp(24px, 6vw, 40px)', width: '100%', maxWidth: 420, boxShadow: '0 24px 64px rgba(0,0,0,0.35)' } as React.CSSProperties,
  loginTitle: { fontSize: 26, fontWeight: 800, color: '#0f172a', marginBottom: 6, textAlign: 'center' as const } as React.CSSProperties,
  loginSub: { color: '#64748b', textAlign: 'center' as const, marginBottom: 28, fontSize: 14 } as React.CSSProperties,
  input: { width: '100%', padding: '12px 16px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 15, marginBottom: 16, outline: 'none' } as React.CSSProperties,
  btnPrimary: { width: '100%', padding: '14px 24px', background: '#2563eb', color: 'white', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: 'pointer' } as React.CSSProperties,
  btnSecondary: { padding: '8px 16px', background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as React.CSSProperties,
  btnDanger: { padding: '8px 16px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as React.CSSProperties,
  btnSuccess: { padding: '8px 16px', background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as React.CSSProperties,
  error: { background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 14 } as React.CSSProperties,
  link: { color: '#2563eb', cursor: 'pointer', fontSize: 14 } as React.CSSProperties,
  layout: { display: 'flex', minHeight: '100vh' } as React.CSSProperties,
  sidebar: { width: 240, background: '#0f172a', color: 'white', padding: '20px 0', position: 'fixed' as const, top: 0, bottom: 0, overflowY: 'auto' as const } as React.CSSProperties,
  sidebarLogo: { padding: '0 20px 20px', fontSize: 20, fontWeight: 800, borderBottom: '1px solid #1e293b', marginBottom: 16 } as React.CSSProperties,
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', color: '#94a3b8', textDecoration: 'none', fontSize: 14, fontWeight: 500, transition: 'all 0.2s', borderLeft: '3px solid transparent' } as React.CSSProperties,
  navItemActive: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', color: 'white', textDecoration: 'none', fontSize: 14, fontWeight: 600, background: '#1e293b', borderLeft: '3px solid #2563eb' } as React.CSSProperties,
  main: { flex: 1, marginLeft: 240, padding: 32 } as React.CSSProperties,
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32, gap: 12, flexWrap: 'wrap' as const } as React.CSSProperties,
  pageTitle: { fontSize: 24, fontWeight: 700, color: '#0f172a' } as React.CSSProperties,
  card: { background: 'white', borderRadius: 12, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 20 } as React.CSSProperties,
  statGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16, marginBottom: 24 } as React.CSSProperties,
  statCard: { background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' } as React.CSSProperties,
  statLabel: { fontSize: 13, color: '#64748b', marginBottom: 4 } as React.CSSProperties,
  statValue: { fontSize: 'clamp(20px, 5vw, 28px)', fontWeight: 700, color: '#0f172a' } as React.CSSProperties,
  table: { width: '100%', borderCollapse: 'collapse' as const, fontSize: 14 } as React.CSSProperties,
  th: { textAlign: 'left' as const, padding: '12px 16px', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' as const } as React.CSSProperties,
  td: { padding: '12px 16px', borderBottom: '1px solid #f1f5f9' } as React.CSSProperties,
  badge: (color: string) => ({ display: 'inline-block', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: color === 'green' ? '#f0fdf4' : color === 'red' ? '#fef2f2' : color === 'yellow' ? '#fefce8' : '#f0f9ff', color: color === 'green' ? '#16a34a' : color === 'red' ? '#dc2626' : color === 'yellow' ? '#ca8a04' : '#2563eb' }) as React.CSSProperties,
  modal: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 1000 } as React.CSSProperties,
  modalContent: { background: 'white', borderRadius: 16, padding: 32, width: 500, maxWidth: '94vw', maxHeight: '80vh', overflowY: 'auto' as const } as React.CSSProperties,
  modalTitle: { fontSize: 20, fontWeight: 700, marginBottom: 20 } as React.CSSProperties,
  formGroup: { marginBottom: 16 } as React.CSSProperties,
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 } as React.CSSProperties,
  select: { width: '100%', padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none' } as React.CSSProperties,
  toolbar: { display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' as const } as React.CSSProperties,
  searchInput: { padding: '10px 16px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, width: 280, maxWidth: '100%', outline: 'none' } as React.CSSProperties,
  empty: { textAlign: 'center' as const, padding: 40, color: '#94a3b8' } as React.CSSProperties,
};

// ============ AUTH CONTEXT ============
interface User { id: string; email: string; firstName: string; lastName: string; tenantId: string; roles: any[]; status: string; }

function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (token) {
      const timeout = setTimeout(() => { setToken(null); setLoading(false); }, 15000); // 15s timeout
      authApi.me().then((res: any) => {
        clearTimeout(timeout);
        setUser({ id: res.id, email: res.email, firstName: res.firstName, lastName: res.lastName, tenantId: res.tenantId, roles: res.roles || [], status: res.status });
        setLoading(false);
      }).catch(() => { clearTimeout(timeout); setToken(null); setLoading(false); });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authApi.login({ email, password });
    setToken(res.accessToken);
    const u = res.user;
    setUser({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, tenantId: u.tenantId, roles: u.roles || [], status: u.status });
    return res;
  };

  const register = async (data: { tenantName: string; tenantSlug: string; adminEmail: string; adminPassword: string; adminFirstName: string; adminLastName: string; phone?: string; address?: string; city?: string }) => {
    await authApi.register(data);
    const loginRes = await authApi.login({ email: data.adminEmail, password: data.adminPassword });
    setToken(loginRes.accessToken);
    const u = loginRes.user;
    setUser({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, tenantId: u.tenantId, roles: u.roles || [], status: u.status });
    return loginRes;
  };

  const logout = () => { setToken(null); setUser(null); };

  return { user, loading, login, register, logout };
}

// ============ LOGIN PAGE ============
function LoginPage({ onLogin, onSwitch }: { onLogin: (email: string, password: string) => Promise<void>; onSwitch: () => void; isRegister?: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const { addToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const slowTimer = window.setTimeout(() => setSlow(true), 6000);
    try {
      await onLogin(email, password);
      addToast('Giriş başarılı!', 'success');
    } catch (err: any) {
      const msg = err?.response?.data?.error?.message || err.message || 'Giriş başarısız';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      window.clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  };

  return (
    <div style={S.loginWrap}>
      <div style={S.loginCard}>
        <div style={{ textAlign: 'center' as const, marginBottom: 24 }}>
          <img src="/logo.png" alt="OtoServis" style={{ height: 44, marginBottom: 12 }} />
          <div style={S.loginTitle}>OtoServis</div>
          <div style={S.loginSub}>Servis Yönetim Sistemi</div>
        </div>
        {error && <div style={S.error}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <input style={S.input} placeholder="E-posta" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input style={S.input} placeholder="Şifre" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          <button type="submit" style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }} disabled={loading}>
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
          {slow && <div style={{ marginTop: 10, fontSize: 12, color: '#f59e0b', textAlign: 'center' }}>Sunucu uyanıyor, bu işlem 1 dakikayı bulabilir...</div>}
        </form>
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <span style={{ color: '#64748b', fontSize: 14 }}>Hesabınız yok mu? </span>
          <span style={S.link} onClick={onSwitch}>Kayıt Ol</span>
        </div>
      </div>
    </div>
  );
}

// ============ ŞİFRE KURALLARI ============
// Şifre kurallarını canlı gösteren kontrol listesi (kayıt + yeni kullanıcı formları)
const getPasswordChecks = (p: string) => [
  { ok: p.length >= 8, label: 'En az 8 karakter' },
  { ok: /[A-Z]/.test(p), label: 'Bir büyük harf' },
  { ok: /[a-z]/.test(p), label: 'Bir küçük harf' },
  { ok: /[0-9]/.test(p), label: 'Bir rakam' },
];
const isPasswordValid = (p: string) => getPasswordChecks(p).every((c) => c.ok);

function PasswordChecklist({ password, compact }: { password: string; compact?: boolean }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: compact ? '2px 10px' : '4px 14px', marginTop: 6, fontSize: compact ? 11.5 : 12.5, lineHeight: 1.7 }}>
      {getPasswordChecks(password).map((c) => (
        <span key={c.label} style={{ color: c.ok ? '#16a34a' : '#94a3b8', fontWeight: c.ok ? 600 : 400 }}>
          {c.ok ? '✓' : '○'} {c.label}
        </span>
      ))}
    </div>
  );
}

// ============ REGISTER PAGE ============
function RegisterPage({ onRegister, onSwitch }: { onRegister: (data: any) => Promise<void>; onSwitch: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('');
  const { addToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    // API'ye gitmeden anlık şifre kontrolü (Türkçe uyarı)
    if (!isPasswordValid(password)) {
      const msg = 'Şifre en az 8 karakter olmalı ve büyük harf, küçük harf ile rakam içermelidir.';
      setError(msg);
      addToast(msg, 'error');
      setLoading(false);
      return;
    }
    const slowTimer = window.setTimeout(() => {
      setStep('Sunucu uyanıyor, bu işlem 1 dakika sürebilir...');
    }, 6000);
    try {
      // Türkçe karakterleri Türkçe olmayan eşdeğerlerine çevir (ı→i, ş→s ...)
      const slug = tenantName
        .toLowerCase()
        .replace(/\u0307/g, '')
        .replace(/[çğıöşü]/g, (ch) => ({ 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' } as Record<string, string>)[ch] ?? ch)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      setStep('Hesap oluşturuluyor...');
      await onRegister({ tenantName, tenantSlug: slug, adminEmail: email, adminPassword: password, adminFirstName: firstName, adminLastName: lastName, phone, address, city });
      setStep('Giriş yapılıyor...');
      addToast('Kayıt başarılı! Hoş geldiniz.', 'success');
    } catch (err: any) {
      setStep('');
      const msg = err?.response?.data?.error?.message || err.message || 'Kayıt başarısız';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      window.clearTimeout(slowTimer);
      setLoading(false);
    }
  };

  return (
    <div style={S.loginWrap}>
      <div style={{ ...S.loginCard, maxWidth: 500 }}>
        <div style={{ textAlign: 'center' as const, marginBottom: 24 }}>
          <img src="/logo.png" alt="OtoServis" style={{ height: 44, marginBottom: 12 }} />
          <div style={S.loginTitle}>Hesap Oluştur</div>
          <div style={S.loginSub}>Servisinizi buluta taşıyın</div>
        </div>
        {error && <div style={S.error}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 8, marginTop: 4 }}>Firma Bilgileri</div>
          <input style={S.input} placeholder="Firma Adı *" value={tenantName} onChange={e => setTenantName(e.target.value)} required />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            <input style={S.input} placeholder="Telefon" value={phone} onChange={e => setPhone(e.target.value)} />
            <input style={S.input} placeholder="Şehir" value={city} onChange={e => setCity(e.target.value)} />
          </div>
          <input style={S.input} placeholder="Adres" value={address} onChange={e => setAddress(e.target.value)} />
          <div style={{ fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 8, marginTop: 12 }}>Hesap Bilgileri</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
            <input style={S.input} placeholder="Ad *" value={firstName} onChange={e => setFirstName(e.target.value)} required />
            <input style={S.input} placeholder="Soyad *" value={lastName} onChange={e => setLastName(e.target.value)} required />
          </div>
          <input style={S.input} placeholder="E-posta *" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input style={S.input} placeholder="Şifre *" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} />
          <PasswordChecklist password={password} />
          <button type="submit" style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1, marginTop: 8 }} disabled={loading}>
            {loading ? (step || 'Oluşturuluyor...') : 'Kayıt Ol'}
          </button>
        </form>
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <span style={{ color: '#64748b', fontSize: 14 }}>Zaten hesabınız var mı? </span>
          <span style={S.link} onClick={onSwitch}>Giriş Yap</span>
        </div>
      </div>
    </div>
  );
}

// ============ LAYOUT ============
function Layout({ user, onLogout, onAdmin, children }: { user: User; onLogout: () => void; onAdmin?: () => void; children: React.ReactNode }) {
  const location = useLocation();
  const isMobile = useIsMobile();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  const navSections = [
    { title: 'Ana Sayfa', items: [
      { path: '/', icon: '📊', label: 'Gösterge Paneli' },
    ]},
    { title: 'Servis', items: [
      { path: '/service-orders', icon: '🔧', label: 'Servis Kayıtları' },
      { path: '/appointments', icon: '📅', label: 'Randevular' },
    ]},
    { title: 'Müşteriler & Araçlar', items: [
      { path: '/customers', icon: '👥', label: 'Müşteriler' },
      { path: '/vehicles', icon: '🚘', label: 'Araçlar' },
      { path: '/maintenance-sms', icon: '📲', label: 'Bakım SMS' },
    ]},
    { title: 'Finans', items: [
      { path: '/estimates', icon: '📝', label: 'Teklifler' },
      { path: '/invoices', icon: '🧾', label: 'Faturalar' },
      { path: '/receivables', icon: '💳', label: 'Cari Hesaplar' },
      { path: '/financial', icon: '💰', label: 'Ön Muhasebe' },
    ]},
    { title: 'Depo & Stok', items: [
      { path: '/inventory', icon: '📦', label: 'Stok Yönetimi' },
      { path: '/suppliers', icon: '🏭', label: 'Tedarikçiler' },
      { path: '/maintenance', icon: '🛠️', label: 'Bakım Kayıtları' },
    ]},
    { title: 'Sistem', items: [
      { path: '/settings', icon: '⚙️', label: 'Ayarlar' },
    ]},
  ];

  return (
    <div style={S.layout}>
      {isMobile && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 60, background: 'white', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', zIndex: 130 }}>
          <button onClick={() => setMenuOpen(true)} style={{ border: 'none', background: '#f1f5f9', borderRadius: 10, width: 42, height: 42, fontSize: 20, cursor: 'pointer' }}>☰</button>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>OtoServis</div>
          <div style={{ width: 42 }} />
        </div>
      )}
      {(!isMobile || menuOpen) && (
        <>
          {isMobile && <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 125 }} />}
          <aside style={{ ...S.sidebar, left: 0, zIndex: 130, boxShadow: isMobile ? '0 0 40px rgba(0,0,0,0.35)' : 'none', display: 'flex', flexDirection: 'column', overflowY: 'hidden' }}>
            <div style={S.sidebarLogo}>OtoServis</div>
            <nav style={{ flex: 1, overflowY: 'auto' }}>
              {navSections.map(section => (
                <div key={section.title} style={{ marginBottom: 8 }}>
                  <div style={{ padding: '8px 20px 4px', fontSize: 10, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{section.title}</div>
                  {section.items.map(item => (
                    <Link key={item.path} to={item.path} style={location.pathname === item.path ? S.navItemActive : S.navItem} onClick={() => setMenuOpen(false)}>
                      <span>{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
            <div style={{ padding: '20px', borderTop: '1px solid #1e293b', flexShrink: 0 }}>
              <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 4 }}>{user.firstName} {user.lastName}</div>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{user.email}</div>
              {onAdmin && (
                <button onClick={onAdmin} style={{ ...S.btnSecondary, width: '100%', fontSize: 13, marginBottom: 8 }}>🛠 Yönetim Paneli</button>
              )}
              <button onClick={onLogout} style={{ ...S.btnDanger, width: '100%', fontSize: 13 }}>Çıkış Yap</button>
            </div>
          </aside>
        </>
      )}
      <main style={isMobile ? { ...S.main, marginLeft: 0, padding: '80px 16px 32px' } : S.main}>{children}</main>
    </div>
  );
}

// ============ DASHBOARD ============
function DashboardPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [plateSearch, setPlateSearch] = useState('');
  const [appointments, setAppointments] = useState<any[]>([]);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [report, cust, veh, ord, appts] = await Promise.all([
        reportingApi.getDashboard(tenantId).catch(() => null),
        customerApi.list(tenantId, 'limit=1000').catch(() => ({ data: [] })),
        vehicleApi.list(tenantId, 'limit=1000').catch(() => ({ data: [] })),
        serviceOrderApi.list(tenantId, 'limit=1000').catch(() => ({ data: [] })),
        appointmentApi.list(tenantId).catch(() => ({ data: [] })),
      ]);
      const customersArr = cust?.data || cust || [];
      const vehiclesArr = veh?.data || veh || [];
      const ordersArr = ord?.data || ord || [];
      const apptsArr = appts?.data || appts || [];
      const completedOrders = ordersArr.filter((o: any) => o.status === 'COMPLETED' || o.status === 'DELIVERED');
      const activeOrdersArr = ordersArr.filter((o: any) => !['COMPLETED', 'DELIVERED', 'CANCELLED'].includes(o.status));
      const totalRevenue = completedOrders.reduce((sum: number, o: any) => sum + Number(o.totalAmount || 0), 0);
      const totalPaid = completedOrders.reduce((sum: number, o: any) => sum + Number(o.paidAmount || 0), 0);

      const today = new Date().toISOString().split('T')[0];
      const todayAppts = apptsArr.filter((a: any) => a.date && a.date.startsWith(today));
      const now = new Date();
      const weekEnd = new Date(now.getTime() + 7 * 86400000);
      const monthEnd = new Date(now.getTime() + 30 * 86400000);
      const weekRevenue = completedOrders.filter((o: any) => { const d = new Date(o.createdAt); return d >= now && d <= weekEnd; }).reduce((s: number, o: any) => s + Number(o.totalAmount || 0), 0);
      const monthRevenue = completedOrders.filter((o: any) => { const d = new Date(o.createdAt); return d >= now && d <= monthEnd; }).reduce((s: number, o: any) => s + Number(o.totalAmount || 0), 0);

      setStats({
        customerCount: Array.isArray(customersArr) ? customersArr.length : 0,
        vehicleCount: Array.isArray(vehiclesArr) ? vehiclesArr.length : 0,
        activeOrderCount: activeOrdersArr.length,
        completedOrderCount: completedOrders.length,
        totalRevenue, totalPaid,
        receivables: totalRevenue - totalPaid,
        todayRevenue: 0, weekRevenue, monthRevenue,
        appointmentCount: apptsArr.length,
      });
      setAppointments(todayAppts);
      setActiveOrders(activeOrdersArr.slice(0, 5));
      setCustomers(customersArr);
      setVehicles(vehiclesArr);
      setLoading(false);
    } catch { setLoading(false); }
  }, [tenantId]);

  useEffect(() => { loadData(); }, [loadData]);

  // Refresh on window focus
  useEffect(() => {
    const handleFocus = () => loadData();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadData]);

  const handlePlateSearch = () => {
    if (!plateSearch.trim()) return;
    navigate(`/service-orders/new?plate=${encodeURIComponent(plateSearch.trim())}`);
  };

  const getCustomerName = (id: string) => customers.find((c: any) => c.id === id)?.fullName || '-';
  const getVehiclePlate = (id: string) => vehicles.find((v: any) => v.id === id)?.plate || '-';

  if (loading) return <div style={S.empty}>Yükleniyor...</div>;

  const statusColors: Record<string, string> = { PENDING: '#92400e', IN_PROGRESS: '#1e40af', WAITING_PARTS: '#92400e', READY: '#166534' };
  const statusTexts: Record<string, string> = { PENDING: 'Bekliyor', IN_PROGRESS: 'Devam Ediyor', WAITING_PARTS: 'Parça Bekliyor', READY: 'Hazır' };

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Dashboard</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={loadData} style={{ ...S.btnSecondary, width: 'auto', padding: '8px 16px', fontSize: 13 }} title="Yenile">🔄 Yenile</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'white', borderRadius: 10, padding: '8px 16px', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <span style={{ fontSize: 12, color: '#16a34a', fontWeight: 600 }}>● Çevrimiçi</span>
          </div>
        </div>
      </div>

      {/* Quick Plate Search */}
      <div style={{ ...S.card, background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color: 'white', marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 600, opacity: 0.8 }}>Hızlı Araç Sorgulama</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <input style={{ ...S.input, marginBottom: 0, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', flex: 1, textTransform: 'uppercase', fontWeight: 700, letterSpacing: '1px' }} placeholder="PLAKA YAZIN (örn: 34 ABC 123)" value={plateSearch} onChange={e => setPlateSearch(e.target.value.toUpperCase())} onKeyDown={e => e.key === 'Enter' && handlePlateSearch()} />
          <button style={{ ...S.btnPrimary, width: 'auto', padding: '12px 24px' }} onClick={handlePlateSearch}>🔍 Sorgula</button>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={S.statGrid}>
        <div style={S.statCard}><div style={S.statLabel}>👥 Müşteriler</div><div style={S.statValue}>{stats?.customerCount || 0}</div></div>
        <div style={S.statCard}><div style={S.statLabel}>🚗 Araçlar</div><div style={S.statValue}>{stats?.vehicleCount || 0}</div></div>
        <div style={S.statCard}><div style={S.statLabel}>🔧 Aktif İşler</div><div style={{ ...S.statValue, color: '#2563eb' }}>{stats?.activeOrderCount || 0}</div></div>
        <div style={S.statCard}><div style={S.statLabel}>✅ Teslim</div><div style={{ ...S.statValue, color: '#16a34a' }}>{stats?.completedOrderCount || 0}</div></div>
        <div style={S.statCard}><div style={S.statLabel}>📅 Randevular</div><div style={{ ...S.statValue, color: '#7c3aed' }}>{stats?.appointmentCount || 0}</div></div>
      </div>

      {/* Revenue Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ ...S.card, background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)', marginBottom: 0 }}><div style={{ fontSize: 12, color: '#166534', fontWeight: 600, marginBottom: 4 }}>Bugün Gelir</div><div style={{ fontSize: 22, fontWeight: 700, color: '#166534' }}>₺0</div></div>
        <div style={{ ...S.card, background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', marginBottom: 0 }}><div style={{ fontSize: 12, color: '#1e40af', fontWeight: 600, marginBottom: 4 }}>Bu Hafta Gelir</div><div style={{ fontSize: 22, fontWeight: 700, color: '#1e40af' }}>₺{(stats?.weekRevenue || 0).toLocaleString('tr-TR')}</div></div>
        <div style={{ ...S.card, background: 'linear-gradient(135deg, #faf5ff, #f3e8ff)', marginBottom: 0 }}><div style={{ fontSize: 12, color: '#7c3aed', fontWeight: 600, marginBottom: 4 }}>Bu Ay Gelir</div><div style={{ fontSize: 22, fontWeight: 700, color: '#7c3aed' }}>₺{(stats?.monthRevenue || 0).toLocaleString('tr-TR')}</div></div>
      </div>

      {/* Two Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 20 }}>
        {/* Today's Appointments */}
        <div style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>📅 Bugünün Randevuları</h3>
            <span style={{ fontSize: 12, color: '#64748b' }}>{new Date().toLocaleDateString('tr-TR')}</span>
          </div>
          {appointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8' }}>📅 Bugün randevu yok</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {appointments.slice(0, 5).map((a: any) => (
                <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{a.time || '-'}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{a.customerName || a.phone || '-'}</div>
                  </div>
                  <span style={{ padding: '4px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600, background: '#dbeafe', color: '#1e40af' }}>{a.status || 'PENDING'}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Work Orders */}
        <div style={S.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>🔧 Aktif İş Emirleri</h3>
            <button style={{ ...S.btnSecondary, padding: '4px 12px', fontSize: 12 }} onClick={() => navigate('/service-orders')}>Tümü →</button>
          </div>
          {activeOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8' }}>🔧 Aktif iş emri yok</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activeOrders.map((o: any) => (
                <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>#{o.orderNumber || o.id.slice(0, 6)}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{getVehiclePlate(o.vehicleId)} • {getCustomerName(o.customerId)}</div>
                  </div>
                  <span style={{ padding: '4px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600, background: statusColors[o.status] ? `${statusColors[o.status]}20` : '#f1f5f9', color: statusColors[o.status] || '#64748b' }}>{statusTexts[o.status] || o.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============ CUSTOMERS PAGE ============
function CustomersPage({ tenantId }: { tenantId: string }) {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', address: '', notes: '' });

  const load = useCallback(async () => {
    try {
      const res = await customerApi.list(tenantId, 'limit=1000');
      setCustomers(res?.data || res || []);
    } catch { setCustomers([]); }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    await customerApi.create(tenantId, form);
    setShowForm(false);
    setForm({ fullName: '', phone: '', email: '', address: '', notes: '' });
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Silmek istediğinize emin misiniz?')) return;
    await customerApi.remove(tenantId, id);
    load();
  };

  const filtered = customers.filter(c =>
    (c.fullName || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search)
  );

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Müşteriler</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Müşteri</button>
      </div>
      <div style={S.card}>
        <div style={S.toolbar}>
          <input style={S.searchInput} placeholder="Müşteri ara..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : filtered.length === 0 ? <div style={S.empty}>Müşteri bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Ad Soyad</th><th style={S.th}>Telefon</th><th style={S.th}>E-posta</th><th style={S.th}>İşlem</th></tr></thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id}>
                  <td style={S.td}><strong>{c.fullName}</strong></td>
                  <td style={S.td}>{c.phone || '-'}</td>
                  <td style={S.td}>{c.email || '-'}</td>
                  <td style={S.td}><button style={S.btnDanger} onClick={() => handleDelete(c.id)}>Sil</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Müşteri</div>
            <div style={S.formGroup}><label style={S.label}>Ad Soyad</label><input style={S.input} value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} /></div>
            <div style={S.formGroup}><label style={S.label}>Telefon</label><input style={S.input} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
            <div style={S.formGroup}><label style={S.label}>E-posta</label><input style={S.input} type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div style={S.formGroup}><label style={S.label}>Adres</label><input style={S.input} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button>
              <button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ VEHICLES PAGE ============
function VehiclesPage({ tenantId }: { tenantId: string }) {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ plate: '', brand: '', model: '', year: '', color: '', customerId: '' });

  const load = useCallback(async () => {
    try {
      const [vRes, cRes] = await Promise.all([
        vehicleApi.list(tenantId, 'limit=1000'),
        customerApi.list(tenantId, 'limit=1000'),
      ]);
      setVehicles(vRes?.data || vRes || []);
      setCustomers(cRes?.data || cRes || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!form.plate.trim()) {
      addToast('Plaka zorunludur', 'error');
      return;
    }
    // Boş alanlar gönderilmez: API şeması optional alanlarda '' ve null değerini reddediyor
    const payload: Record<string, unknown> = { plate: form.plate.replace(/\s+/g, '').toUpperCase() };
    if (form.brand) payload.brand = form.brand;
    if (form.model) payload.model = form.model;
    if (form.year) payload.year = Number(form.year);
    if (form.color) payload.color = form.color;
    if (form.customerId) payload.customerId = form.customerId;
    try {
      await vehicleApi.create(tenantId, payload);
      setShowForm(false);
      setForm({ plate: '', brand: '', model: '', year: '', color: '', customerId: '' });
      addToast('Araç kaydedildi', 'success');
      load();
    } catch (e: any) {
      addToast(e.message || 'Araç kaydedilemedi', 'error');
    }
  };

  const filtered = vehicles.filter(v =>
    (v.plate || '').toLowerCase().includes(search.toLowerCase()) ||
    (v.brand || '').toLowerCase().includes(search.toLowerCase())
  );

  const getCustomerName = (id: string) => customers.find(c => c.id === id)?.fullName || '-';
  // API araç listesinde sahip `vehicleOwners` altında döner; düz `customerId` alanı yok
  const getVehicleCustomerId = (v: any) => v.vehicleOwners?.[0]?.customerId || v.customerId || '';

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Araçlar</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Araç</button>
      </div>
      <div style={S.card}>
        <div style={S.toolbar}>
          <input style={S.searchInput} placeholder="Plaka veya marka ara..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : filtered.length === 0 ? <div style={S.empty}>Araç bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Plaka</th><th style={S.th}>Marka/Model</th><th style={S.th}>Yıl</th><th style={S.th}>Renk</th><th style={S.th}>Müşteri</th><th style={S.th}>İşlem</th></tr></thead>
            <tbody>
              {filtered.map(v => (
                <tr key={v.id}>
                  <td style={S.td}><strong>{v.plate}</strong></td>
                  <td style={S.td}>{v.brand} {v.model}</td>
                  <td style={S.td}>{v.year || '-'}</td>
                  <td style={S.td}>{v.color || '-'}</td>
                  <td style={S.td}>{getCustomerName(getVehicleCustomerId(v))}</td>
                  <td style={S.td}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button 
                        onClick={() => navigate(`/vehicles/${v.id}`)}
                        style={{ padding: '6px 12px', fontSize: 13, background: '#3b82f6', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}
                      >
                        📋 Geçmiş
                      </button>
                      <button style={S.btnDanger} onClick={() => { vehicleApi.remove(tenantId, v.id); load(); }}>Sil</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Araç</div>
            <div style={S.formGroup}><label style={S.label}>Plaka</label><input style={{ ...S.input, textTransform: 'uppercase', fontWeight: 700, letterSpacing: '1px' }} value={form.plate} onChange={e => setForm({ ...form, plate: e.target.value.toUpperCase() })} placeholder="34 ABC 123" /></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Marka</label><input style={S.input} value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>Model</label><input style={S.input} value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Yıl</label><input style={S.input} type="number" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>Renk</label><input style={S.input} value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} /></div>
            </div>
            <div style={S.formGroup}>
              <label style={S.label}>Müşteri</label>
              <select style={S.select} value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}>
                <option value="">Seçiniz...</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button>
              <button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ VEHICLE DETAIL PAGE ============
function VehicleDetailPage({ tenantId }: { tenantId: string }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState<any>(null);
  const [serviceOrders, setServiceOrders] = useState<any[]>([]);
  const [maintenanceRecords, setMaintenanceRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'maintenance' | 'payments'>('overview');

  useEffect(() => {
    if (!id) return;
    console.log('[VehicleDetail] Loading vehicle:', id, 'tenant:', tenantId);
    
    // Load vehicle and service orders (required)
    Promise.all([
      vehicleApi.get(tenantId, id),
      serviceOrderApi.list(tenantId, `vehicleId=${id}&limit=1000`),
    ]).then(([vRes, oRes]) => {
      console.log('[VehicleDetail] Vehicle response:', vRes);
      setVehicle(vRes);
      setServiceOrders(oRes?.data || oRes || []);
      setLoading(false);
    }).catch((err) => {
      console.error('[VehicleDetail] Error loading vehicle:', err);
      setLoading(false);
    });
    
    // Load maintenance records (optional - may not exist yet)
    maintenanceApi.listRecords(tenantId, `vehicleId=${id}&limit=1000`)
      .then((mRes) => {
        setMaintenanceRecords(mRes?.data || mRes || []);
      })
      .catch((err) => {
        console.warn('[VehicleDetail] Maintenance records not available:', err.message);
        setMaintenanceRecords([]);
      });
  }, [id, tenantId]);

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Yükleniyor...</div>;
  if (!vehicle) return <div style={{ padding: 40, textAlign: 'center' }}>Araç bulunamadı</div>;

  const totalSpent = serviceOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0) + 
                    maintenanceRecords.reduce((sum, r) => sum + Number(r.totalAmount || 0), 0);
  const totalPaid = serviceOrders.reduce((sum, o) => sum + Number(o.paidAmount || 0), 0);
  const remainingBalance = totalSpent - totalPaid;

  const statusColors: Record<string, string> = {
    APPOINTMENT: '#3b82f6', VEHICLE_ARRIVED: '#8b5cf6', INSPECTION: '#f59e0b',
    PREPARING_QUOTE: '#f59e0b', AWAITING_APPROVAL: '#f59e0b', APPROVED: '#10b981',
    IN_PROGRESS: '#3b82f6', AWAITING_INSPECTION: '#f59e0b', READY: '#10b981',
    DELIVERED: '#6b7280', CANCELLED: '#ef4444',
  };
  const statusLabels: Record<string, string> = {
    APPOINTMENT: 'Randevu', VEHICLE_ARRIVED: 'Araç Geldi', INSPECTION: 'Muayene',
    PREPARING_QUOTE: 'Teklif Hazırlanıyor', AWAITING_APPROVAL: 'Onay Bekliyor', APPROVED: 'Onaylandı',
    IN_PROGRESS: 'İşlemde', AWAITING_INSPECTION: 'Muayene Bekliyor', READY: 'Hazır',
    DELIVERED: 'Teslim Edildi', CANCELLED: 'İptal',
  };

  return (
    <div>
      {/* Header */}
      <div style={{ ...S.header, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={() => navigate('/vehicles')} style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer' }}>←</button>
          <div>
            <h1 style={{ ...S.pageTitle, margin: 0 }}>{vehicle.plate}</h1>
            <div style={{ color: '#64748b', fontSize: 14, marginTop: 4 }}>
              {vehicle.brand} {vehicle.model} {vehicle.year && `• ${vehicle.year}`}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, padding: '0 24px 24px' }}>
        <div style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)', borderRadius: 12, padding: 20, color: 'white' }}>
          <div style={{ fontSize: 14, opacity: 0.9 }}>Toplam Harcama</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>₺{totalSpent.toLocaleString('tr-TR')}</div>
        </div>
        <div style={{ background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: 12, padding: 20, color: 'white' }}>
          <div style={{ fontSize: 14, opacity: 0.9 }}>Ödenen</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>₺{totalPaid.toLocaleString('tr-TR')}</div>
        </div>
        <div style={{ background: remainingBalance > 0 ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #6b7280, #4b5563)', borderRadius: 12, padding: 20, color: 'white' }}>
          <div style={{ fontSize: 14, opacity: 0.9 }}>Kalan Borç</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>₺{remainingBalance.toLocaleString('tr-TR')}</div>
        </div>
        <div style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', borderRadius: 12, padding: 20, color: 'white' }}>
          <div style={{ fontSize: 14, opacity: 0.9 }}>Servis Sayısı</div>
          <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>{serviceOrders.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ padding: '0 24px' }}>
        <div style={{ display: 'flex', gap: 8, borderBottom: '2px solid #e2e8f0', marginBottom: 24 }}>
          {[
            { key: 'overview', label: '📋 Genel Bakış' },
            { key: 'orders', label: `🔧 Servis Kayıtları (${serviceOrders.length})` },
            { key: 'maintenance', label: `🛠️ Bakım Kayıtları (${maintenanceRecords.length})` },
            { key: 'payments', label: '💰 Ödemeler' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              style={{
                padding: '12px 20px',
                background: activeTab === tab.key ? '#3b82f6' : 'transparent',
                color: activeTab === tab.key ? 'white' : '#64748b',
                border: 'none',
                borderBottom: activeTab === tab.key ? '3px solid #3b82f6' : '3px solid transparent',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: 14,
                marginBottom: -2,
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div style={S.card}>
              <h3 style={{ marginBottom: 16, color: '#1e293b' }}>Araç Bilgileri</h3>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Plaka</span>
                  <strong>{vehicle.plate}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Marka</span>
                  <strong>{vehicle.brand || '-'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Model</span>
                  <strong>{vehicle.model || '-'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Yıl</span>
                  <strong>{vehicle.year || '-'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>Renk</span>
                  <strong>{vehicle.color || '-'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                  <span style={{ color: '#64748b' }}>VIN</span>
                  <strong>{vehicle.vin || '-'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                  <span style={{ color: '#64748b' }}>Müşteri</span>
                  <strong>{vehicle.vehicleOwners?.[0]?.customer?.fullName || '-'}</strong>
                </div>
              </div>
            </div>
            <div style={S.card}>
              <h3 style={{ marginBottom: 16, color: '#1e293b' }}>Son Aktivite</h3>
              {serviceOrders.length === 0 ? (
                <div style={{ color: '#94a3b8', textAlign: 'center', padding: 20 }}>Henüz servis kaydı yok</div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {serviceOrders.slice(0, 5).map(order => (
                    <div key={order.id} style={{ padding: 12, background: '#f8fafc', borderRadius: 8, borderLeft: `4px solid ${statusColors[order.status] || '#64748b'}` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong style={{ fontSize: 14 }}>{new Date(order.createdAt).toLocaleDateString('tr-TR')}</strong>
                        <span style={{ fontSize: 12, padding: '2px 8px', background: statusColors[order.status], color: 'white', borderRadius: 4 }}>
                          {statusLabels[order.status] || order.status}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, color: '#64748b' }}>
                        {order.customerComplaint || order.diagnosis || 'İş emri'}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4, color: '#1e293b' }}>
                        ₺{Number(order.totalAmount || 0).toLocaleString('tr-TR')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div style={S.card}>
            {serviceOrders.length === 0 ? (
              <div style={S.empty}>Servis kaydı bulunamadı</div>
            ) : (
              <table style={S.table}>
                <thead>
                  <tr>
                    <th style={S.th}>Tarih</th>
                    <th style={S.th}>Durum</th>
                    <th style={S.th}>Şikayet</th>
                    <th style={S.th}>Teşhis</th>
                    <th style={{ ...S.th, textAlign: 'right' }}>Tutar</th>
                    <th style={{ ...S.th, textAlign: 'right' }}>Ödenen</th>
                  </tr>
                </thead>
                <tbody>
                  {serviceOrders.map(order => (
                    <tr key={order.id}>
                      <td style={S.td}><strong>{new Date(order.createdAt).toLocaleDateString('tr-TR')}</strong></td>
                      <td style={S.td}>
                        <span style={{ fontSize: 12, padding: '4px 10px', background: statusColors[order.status], color: 'white', borderRadius: 6, fontWeight: 600 }}>
                          {statusLabels[order.status] || order.status}
                        </span>
                      </td>
                      <td style={S.td}>{order.customerComplaint || '-'}</td>
                      <td style={S.td}>{order.diagnosis || '-'}</td>
                      <td style={{ ...S.td, textAlign: 'right' }}><strong>₺{Number(order.totalAmount || 0).toLocaleString('tr-TR')}</strong></td>
                      <td style={{ ...S.td, textAlign: 'right' }}>₺{Number(order.paidAmount || 0).toLocaleString('tr-TR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'maintenance' && (
          <div style={S.card}>
            {maintenanceRecords.length === 0 ? (
              <div style={S.empty}>Bakım kaydı bulunamadı</div>
            ) : (
              <table style={S.table}>
                <thead>
                  <tr>
                    <th style={S.th}>Tarih</th>
                    <th style={S.th}>Bakım Tipi</th>
                    <th style={{ ...S.th, textAlign: 'right' }}>KM</th>
                    <th style={{ ...S.th, textAlign: 'right' }}>Tutar</th>
                    <th style={S.th}>Not</th>
                  </tr>
                </thead>
                <tbody>
                  {maintenanceRecords.map(record => (
                    <tr key={record.id}>
                      <td style={S.td}><strong>{record.performedAt ? new Date(record.performedAt).toLocaleDateString('tr-TR') : '-'}</strong></td>
                      <td style={S.td}>{record.maintenanceType?.name || 'Genel Bakım'}</td>
                      <td style={{ ...S.td, textAlign: 'right' }}>{record.km ? `${Number(record.km).toLocaleString('tr-TR')} km` : '-'}</td>
                      <td style={{ ...S.td, textAlign: 'right' }}><strong>₺{Number(record.totalAmount || 0).toLocaleString('tr-TR')}</strong></td>
                      <td style={S.td}>{record.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'payments' && (
          <div style={S.card}>
            <div style={{ padding: 20 }}>
              <div style={{ display: 'grid', gap: 16 }}>
                <div style={{ padding: 16, background: '#f0fdf4', borderRadius: 8, borderLeft: '4px solid #10b981' }}>
                  <div style={{ color: '#64748b', fontSize: 14 }}>Toplam Ödenen</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#10b981', marginTop: 4 }}>₺{totalPaid.toLocaleString('tr-TR')}</div>
                </div>
                {remainingBalance > 0 && (
                  <div style={{ padding: 16, background: '#fef2f2', borderRadius: 8, borderLeft: '4px solid #ef4444' }}>
                    <div style={{ color: '#64748b', fontSize: 14 }}>Kalan Borç</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#ef4444', marginTop: 4 }}>₺{remainingBalance.toLocaleString('tr-TR')}</div>
                  </div>
                )}
                <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}>
                  <div style={{ color: '#64748b', fontSize: 14, marginBottom: 12 }}>Ödeme Geçmişi</div>
                  {serviceOrders.filter(o => Number(o.paidAmount || 0) > 0).map(order => (
                    <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e2e8f0' }}>
                      <span>{new Date(order.createdAt).toLocaleDateString('tr-TR')} - Servis #{order.id.slice(0, 8)}</span>
                      <strong style={{ color: '#10b981' }}>₺{Number(order.paidAmount || 0).toLocaleString('tr-TR')}</strong>
                    </div>
                  ))}
                  {serviceOrders.filter(o => Number(o.paidAmount || 0) > 0).length === 0 && (
                    <div style={{ color: '#94a3b8', textAlign: 'center', padding: 20 }}>Henüz ödeme yapılmadı</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============ NEW SERVICE ORDER PAGE (Plate Search Workflow) ============
function NewServiceOrderPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const plateFromUrl = searchParams.get('plate') || '';

  const [plateInput, setPlateInput] = useState(plateFromUrl);
  const [searching, setSearching] = useState(false);
  const [foundVehicle, setFoundVehicle] = useState<any>(null);
  const [foundCustomer, setFoundCustomer] = useState<any>(null);
  const [isNewCustomer, setIsNewCustomer] = useState(!plateFromUrl);
  const [isNewVehicle, setIsNewVehicle] = useState(!plateFromUrl);

  // Customer form
  const [customerForm, setCustomerForm] = useState({ firstName: '', lastName: '', phone: '', email: '', address: '', notes: '' });
  // Vehicle form
  const [vehicleForm, setVehicleForm] = useState({ plate: plateFromUrl, brand: '', model: '', year: '', km: '', color: '', vin: '', fuelType: '', transmission: '' });
  // Order form
  const [orderForm, setOrderForm] = useState({ customerComplaint: '', diagnosis: '', plannedWork: '', km: '', status: 'APPOINTMENT' });
  const [saving, setSaving] = useState(false);

  const handlePlateSearch = async () => {
    const cleanPlate = plateInput.replace(/\s+/g, '').toUpperCase();
    if (!cleanPlate) return;
    setSearching(true);
    try {
      const res = await vehicleApi.list(tenantId, `limit=1&q=${encodeURIComponent(cleanPlate)}`);
      const vehicles = res?.data || res || [];
      if (vehicles.length > 0) {
        const v = vehicles[0];
        setFoundVehicle(v);
        setIsNewVehicle(false);
        setVehicleForm({ plate: v.plate || '', brand: v.brand || '', model: v.model || '', year: v.year || '', km: v.km || '', color: v.color || '', vin: v.vin || '', fuelType: v.fuelType || '', transmission: v.transmission || '' });
        // Load customer
        // Araç listesinden düz `customerId` dönmez; sahip `vehicleOwners` altında gelir
        const ownerId = v.vehicleOwners?.[0]?.customerId || v.customerId;
        if (ownerId) {
          const custRes = await customerApi.get(tenantId, ownerId);
          setFoundCustomer(custRes);
          setIsNewCustomer(false);
          setCustomerForm({ firstName: custRes.firstName || '', lastName: custRes.lastName || '', phone: custRes.phone || '', email: custRes.email || '', address: custRes.address || '', notes: custRes.notes || '' });
        }
      } else {
        setVehicleForm({ ...vehicleForm, plate: cleanPlate });
        setIsNewVehicle(true);
        setIsNewCustomer(true);
      }
    } catch {
      addToast('Araç aranırken hata oluştu', 'error');
    }
    setSearching(false);
  };

  // Auto-search on page load if plate is in URL
  useEffect(() => {
    if (plateFromUrl) {
      setTimeout(() => handlePlateSearch(), 100);
    }
  }, [plateFromUrl]);

  const handleSubmit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      let customer = foundCustomer;
      let vehicle = foundVehicle;

      // Create customer if new
      if (isNewCustomer && !customer) {
        if (!customerForm.firstName || !customerForm.phone) {
          addToast('Ad ve telefon zorunludur', 'error');
          setSaving(false);
          return;
        }
        customer = await customerApi.create(tenantId, {
          firstName: customerForm.firstName,
          lastName: customerForm.lastName,
          phone: customerForm.phone,
          email: customerForm.email,
        });
        addToast('Müşteri oluşturuldu', 'success');
      }

      // Create vehicle if new
      if (isNewVehicle && !vehicle) {
        if (!vehicleForm.plate) {
          addToast('Plaka zorunludur', 'error');
          setSaving(false);
          return;
        }
        vehicle = await vehicleApi.create(tenantId, {
          customerId: customer.id,
          plate: vehicleForm.plate.replace(/\s+/g, '').toUpperCase(),
          brand: vehicleForm.brand || null,
          model: vehicleForm.model || null,
          year: vehicleForm.year ? Number(vehicleForm.year) : null,
          km: vehicleForm.km ? Number(vehicleForm.km) : null,
          color: vehicleForm.color || null,
          vin: vehicleForm.vin || null,
        });
        addToast('Araç oluşturuldu', 'success');
      }

      if (!customer || !vehicle) {
        addToast('Müşteri ve araç seçilmelidir', 'error');
        setSaving(false);
        return;
      }

      // Create service order
      const orderRes = await serviceOrderApi.create(tenantId, {
        customerId: customer.id,
        vehicleId: vehicle.id,
        km: vehicleForm.km ? Number(vehicleForm.km) : (vehicle.km || null),
        customerComplaint: orderForm.customerComplaint || null,
        diagnosis: orderForm.diagnosis || null,
        status: 'RECEIVED',
      });
      addToast('Servis kaydı oluşturuldu', 'success');
      // Navigate to service orders page with the new order ID to open detail
      navigate(`/service-orders?open=${orderRes.id}`);
    } catch (e: any) { addToast(e.message || 'Hata oluştu', 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Yeni Servis Kaydı</h1>
        <button style={S.btnSecondary} onClick={() => navigate('/service-orders')}>← Geri</button>
      </div>

      {/* Plate Search */}
      {plateFromUrl && (
        <div style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 8, padding: '12px 16px', marginBottom: 20 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#92400e' }}>🆕 Yeni Kayıt: <strong style={{ letterSpacing: '1px' }}>{plateFromUrl}</strong></div>
          <div style={{ fontSize: 13, color: '#78350f' }}>Bu plaka kayıtlı değil. Müşteri ve araç bilgilerini giriniz.</div>
        </div>
      )}

      {/* Customer Info */}
      <div style={S.card}>
        <h3 style={{ marginBottom: 16, color: '#1e40af' }}>👤 Müşteri Bilgileri</h3>
        {foundCustomer && !isNewCustomer ? (
          <div style={{ background: '#f0fdf4', padding: 16, borderRadius: 8, border: '1px solid #bbf7d0' }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{foundCustomer.firstName} {foundCustomer.lastName}</div>
            <div style={{ fontSize: 13, color: '#64748b' }}>{foundCustomer.phone}</div>
            {foundCustomer.email && <div style={{ fontSize: 12, color: '#94a3b8' }}>{foundCustomer.email}</div>}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={S.formGroup}><label style={S.label}>Ad *</label><input style={S.input} value={customerForm.firstName} onChange={e => setCustomerForm({ ...customerForm, firstName: e.target.value })} placeholder="Ahmet" required /></div>
            <div style={S.formGroup}><label style={S.label}>Soyad</label><input style={S.input} value={customerForm.lastName} onChange={e => setCustomerForm({ ...customerForm, lastName: e.target.value })} placeholder="Yılmaz" /></div>
            <div style={S.formGroup}><label style={S.label}>Telefon *</label><input style={S.input} value={customerForm.phone} onChange={e => setCustomerForm({ ...customerForm, phone: e.target.value })} placeholder="5551234567" required /></div>
            <div style={S.formGroup}><label style={S.label}>E-posta</label><input style={S.input} type="email" value={customerForm.email} onChange={e => setCustomerForm({ ...customerForm, email: e.target.value })} placeholder="ahmet@email.com" /></div>
          </div>
        )}
      </div>

      {/* Vehicle Info */}
      <div style={S.card}>
        <h3 style={{ marginBottom: 16, color: '#7c3aed' }}>🚗 Araç Bilgileri</h3>
        {foundVehicle && !isNewVehicle ? (
          <div style={{ background: '#faf5ff', padding: 16, borderRadius: 8, border: '1px solid #e9d5ff' }}>
            <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '1px' }}>{foundVehicle.plate}</div>
            <div style={{ fontSize: 13, color: '#64748b' }}>{foundVehicle.brand} {foundVehicle.model}</div>
            {foundVehicle.year && <div style={{ fontSize: 12, color: '#94a3b8' }}>{foundVehicle.year} · {foundVehicle.color || '-'}</div>}
          </div>
        ) : (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12, marginBottom: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Plaka *</label><input style={{ ...S.input, fontSize: '1.1rem', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }} value={vehicleForm.plate} onChange={e => setVehicleForm({ ...vehicleForm, plate: e.target.value.toUpperCase() })} placeholder="34 ABC 123" required /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Marka</label><input style={S.input} value={vehicleForm.brand} onChange={e => setVehicleForm({ ...vehicleForm, brand: e.target.value })} placeholder="Toyota" /></div>
              <div style={S.formGroup}><label style={S.label}>Model</label><input style={S.input} value={vehicleForm.model} onChange={e => setVehicleForm({ ...vehicleForm, model: e.target.value })} placeholder="Corolla" /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Yıl</label><input style={S.input} type="number" value={vehicleForm.year} onChange={e => setVehicleForm({ ...vehicleForm, year: e.target.value })} placeholder="2020" /></div>
              <div style={S.formGroup}><label style={S.label}>KM</label><input style={S.input} type="number" value={vehicleForm.km} onChange={e => setVehicleForm({ ...vehicleForm, km: e.target.value })} placeholder="85000" /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Renk</label><input style={S.input} value={vehicleForm.color} onChange={e => setVehicleForm({ ...vehicleForm, color: e.target.value })} placeholder="Beyaz" /></div>
              <div style={S.formGroup}><label style={S.label}>Şasi No (VIN)</label><input style={{ ...S.input, textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }} value={vehicleForm.vin} onChange={e => setVehicleForm({ ...vehicleForm, vin: e.target.value.toUpperCase() })} placeholder="WVWZZZ3CZWE123456" maxLength={17} /></div>
            </div>
          </div>
        )}
      </div>

      {/* Complaint & Diagnosis */}
      <div style={S.card}>
        <h3 style={{ marginBottom: 16 }}>🔧 Şikayet & Tanı</h3>
        <div style={S.formGroup}><label style={S.label}>Müşteri Şikayeti</label><textarea style={{ ...S.input, minHeight: 80 }} value={orderForm.customerComplaint} onChange={e => setOrderForm({ ...orderForm, customerComplaint: e.target.value })} placeholder="Müşterinin şikayeti..." /></div>
        <div style={S.formGroup}><label style={S.label}>Ön Tanı / Not</label><textarea style={{ ...S.input, minHeight: 60 }} value={orderForm.diagnosis} onChange={e => setOrderForm({ ...orderForm, diagnosis: e.target.value })} placeholder="Yapılan ön kontrol..." /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          <button style={S.btnSecondary} onClick={() => navigate('/service-orders')}>← Farklı Plaka</button>
          <button style={{ ...S.btnPrimary as any, flex: 1, marginLeft: 8 }} disabled={saving} onClick={handleSubmit}>{saving ? 'Oluşturuluyor...' : '✓ Servis Kaydı Oluştur'}</button>
        </div>
      </div>
    </div>
  );
}

// ============ SERVICE ORDERS PAGE (Kanban + List + Detail) ============
function ServiceOrdersPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ customerId: '', vehicleId: '', customerComplaint: '', diagnosis: '', plannedWork: '', km: '' });
  const [newPart, setNewPart] = useState({ name: '', quantity: '1', unitPrice: '' });
  const [newLabor, setNewLabor] = useState({ description: '', hours: '1', hourlyRate: '' });
  const [newNote, setNewNote] = useState('');

  const load = useCallback(async () => {
    try {
      const [oRes, cRes, vRes] = await Promise.all([
        serviceOrderApi.list(tenantId, 'limit=1000'),
        customerApi.list(tenantId, 'limit=1000'),
        vehicleApi.list(tenantId, 'limit=1000'),
      ]);
      setOrders(oRes?.data || oRes || []);
      setCustomers(cRes?.data || cRes || []);
      setVehicles(vRes?.data || vRes || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  // Auto-open order detail if ?open=ID is in URL
  useEffect(() => {
    const openId = searchParams.get('open');
    if (openId && orders.length > 0 && !selectedOrder) {
      const order = orders.find(o => o.id === openId);
      if (order) {
        loadOrderDetail(openId);
        // Clear the URL parameter
        setSearchParams({});
      }
    }
  }, [searchParams, orders, selectedOrder]);

  const loadOrderDetail = async (id: string) => {
    try {
      const detail = await serviceOrderApi.get(tenantId, id);
      setSelectedOrder(detail);
    } catch { addToast('Sipariş detayı yüklenemedi', 'error'); }
  };

  const handleCreate = async () => {
    try {
      await serviceOrderApi.create(tenantId, {
        ...form, km: form.km ? Number(form.km) : undefined,
      });
      setShowForm(false);
      setForm({ customerId: '', vehicleId: '', customerComplaint: '', diagnosis: '', plannedWork: '', km: '' });
      addToast('Servis siparişi oluşturuldu', 'success');
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await serviceOrderApi.update(tenantId, id, { status });
      addToast('Durum güncellendi', 'success');
      load();
      if (selectedOrder?.id === id) loadOrderDetail(id);
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const handleAddPart = async () => {
    if (!newPart.name || !selectedOrder) return;
    try {
      await serviceOrderPartsApi.addPart(tenantId, selectedOrder.id, {
        name: newPart.name, quantity: Number(newPart.quantity) || 1, unitPrice: Number(newPart.unitPrice) || 0,
      });
      setNewPart({ name: '', quantity: '1', unitPrice: '' });
      addToast('Parça eklendi', 'success');
      loadOrderDetail(selectedOrder.id);
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const handleAddLabor = async () => {
    if (!newLabor.description || !selectedOrder) return;
    try {
      await serviceOrderPartsApi.addLabor(tenantId, selectedOrder.id, {
        description: newLabor.description, hours: Number(newLabor.hours) || 1, hourlyRate: Number(newLabor.hourlyRate) || 0,
      });
      setNewLabor({ description: '', hours: '1', hourlyRate: '' });
      addToast('İşçilik eklendi', 'success');
      loadOrderDetail(selectedOrder.id);
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const handleAddNote = async () => {
    if (!newNote || !selectedOrder) return;
    try {
      await serviceOrderPartsApi.addNote(tenantId, selectedOrder.id, { text: newNote });
      setNewNote('');
      addToast('Not eklendi', 'success');
      loadOrderDetail(selectedOrder.id);
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const getCustomerName = (id: string) => customers.find(c => c.id === id)?.fullName || '-';
  const getVehiclePlate = (id: string) => vehicles.find(v => v.id === id)?.plate || '-';

  const statusConfig: Record<string, { text: string; color: string; bg: string }> = {
    PENDING: { text: 'Bekliyor', color: '#92400e', bg: '#fef3c7' },
    IN_PROGRESS: { text: 'Devam Ediyor', color: '#1e40af', bg: '#dbeafe' },
    WAITING_PARTS: { text: 'Parça Bekliyor', color: '#92400e', bg: '#fef3c7' },
    READY: { text: 'Hazır', color: '#166534', bg: '#dcfce7' },
    DELIVERED: { text: 'Teslim Edildi', color: '#166534', bg: '#dcfce7' },
    CANCELLED: { text: 'İptal', color: '#991b1b', bg: '#fef2f2' },
  };

  const kanbanColumns = ['PENDING', 'IN_PROGRESS', 'WAITING_PARTS', 'READY', 'DELIVERED'];

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Servis Siparişleri</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={() => setView('kanban')} style={{ ...S.btnSecondary, background: view === 'kanban' ? '#2563eb' : undefined, color: view === 'kanban' ? 'white' : undefined }}>📋 Kanban</button>
          <button onClick={() => setView('list')} style={{ ...S.btnSecondary, background: view === 'list' ? '#2563eb' : undefined, color: view === 'list' ? 'white' : undefined }}>📄 Liste</button>
          <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Sipariş</button>
        </div>
      </div>

      {loading ? <div style={S.card}><div style={S.empty}>Yükleniyor...</div></div> : view === 'kanban' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12, alignItems: 'start' }}>
          {kanbanColumns.map(col => {
            const cfg = statusConfig[col];
            const colOrders = orders.filter(o => o.status === col);
            return (
              <div key={col} style={{ background: '#f8fafc', borderRadius: 10, padding: 10, minHeight: 200 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, padding: '4px 8px' }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: cfg.color }}>{cfg.text}</span>
                  <span style={{ background: cfg.bg, color: cfg.color, padding: '2px 8px', borderRadius: 10, fontSize: 12, fontWeight: 700 }}>{colOrders.length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {colOrders.map(o => (
                    <div key={o.id} onClick={() => { setSelectedOrder(o); loadOrderDetail(o.id); }} style={{ background: 'white', borderRadius: 8, padding: 12, cursor: 'pointer', boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #e2e8f0', transition: 'box-shadow 0.2s' }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: '#1e293b', marginBottom: 4 }}>{getVehiclePlate(o.vehicleId)}</div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{getCustomerName(o.customerId)}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.customerComplaint || o.diagnosis || '-'}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12 }}>
                        <span style={{ color: '#64748b' }}>#{o.orderNumber}</span>
                        <span style={{ fontWeight: 700, color: '#1e293b' }}>₺{Number(o.totalAmount || 0).toLocaleString('tr-TR')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={S.card}>
          {orders.length === 0 ? <div style={S.empty}>Sipariş bulunamadı</div> : (
            <table style={S.table}>
              <thead><tr><th style={S.th}>#</th><th style={S.th}>Müşteri</th><th style={S.th}>Araç</th><th style={S.th}>Şikayet</th><th style={S.th}>Tutar</th><th style={S.th}>Durum</th><th style={S.th}>Tarih</th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} style={{ cursor: 'pointer' }} onClick={() => { setSelectedOrder(o); loadOrderDetail(o.id); }}>
                    <td style={S.td}><strong>#{o.orderNumber}</strong></td>
                    <td style={S.td}>{getCustomerName(o.customerId)}</td>
                    <td style={S.td}>{getVehiclePlate(o.vehicleId)}</td>
                    <td style={S.td}>{o.customerComplaint || '-'}</td>
                    <td style={S.td}><strong>₺{Number(o.totalAmount || 0).toLocaleString('tr-TR')}</strong></td>
                    <td style={S.td}><span style={{ ...S.badge(statusConfig[o.status]?.color === '#166534' ? 'green' : statusConfig[o.status]?.color === '#991b1b' ? 'red' : statusConfig[o.status]?.color === '#1e40af' ? 'blue' : 'yellow'), background: statusConfig[o.status]?.bg }}>{statusConfig[o.status]?.text || o.status}</span></td>
                    <td style={S.td}>{new Date(o.createdAt).toLocaleDateString('tr-TR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div style={S.modal} onClick={() => setSelectedOrder(null)}>
          <div style={{ ...S.modalContent, width: 700, maxHeight: '90vh' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <div style={S.modalTitle}>Sipariş #{selectedOrder.orderNumber}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>{getCustomerName(selectedOrder.customerId)} • {getVehiclePlate(selectedOrder.vehicleId)} {selectedOrder.km ? `• ${Number(selectedOrder.km).toLocaleString('tr-TR')} km` : ''}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {kanbanColumns.map(col => (
                  <button key={col} onClick={() => handleStatusChange(selectedOrder.id, col)} style={{ padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600, border: selectedOrder.status === col ? `2px solid ${statusConfig[col].color}` : '1px solid #e2e8f0', background: selectedOrder.status === col ? statusConfig[col].bg : 'white', color: statusConfig[col].color, cursor: 'pointer' }}>{statusConfig[col].text}</button>
                ))}
              </div>
            </div>

            {/* Info Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 16 }}>
              {selectedOrder.customerComplaint && <div style={{ background: '#fef3c7', borderRadius: 8, padding: 10 }}><div style={{ fontSize: 11, fontWeight: 700, color: '#92400e', marginBottom: 4 }}>MÜŞTERİ ŞİKAYETİ</div><div style={{ fontSize: 13, color: '#1e293b' }}>{selectedOrder.customerComplaint}</div></div>}
              {selectedOrder.diagnosis && <div style={{ background: '#f0f9ff', borderRadius: 8, padding: 10 }}><div style={{ fontSize: 11, fontWeight: 700, color: '#1e40af', marginBottom: 4 }}>TEŞHİS</div><div style={{ fontSize: 13, color: '#1e293b' }}>{selectedOrder.diagnosis}</div></div>}
              {selectedOrder.performedWork && <div style={{ background: '#dcfce7', borderRadius: 8, padding: 10 }}><div style={{ fontSize: 11, fontWeight: 700, color: '#166534', marginBottom: 4 }}>YAPILAN İŞLEM</div><div style={{ fontSize: 13, color: '#1e293b' }}>{selectedOrder.performedWork}</div></div>}
            </div>

            {/* Parts Section */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>🔩 Parçalar</div>
              {(selectedOrder.parts || []).length > 0 ? (
                <table style={{ ...S.table, fontSize: 13 }}>
                  <thead><tr><th style={{ ...S.th, padding: '6px 10px' }}>Parça</th><th style={{ ...S.th, padding: '6px 10px', textAlign: 'right' }}>Adet</th><th style={{ ...S.th, padding: '6px 10px', textAlign: 'right' }}>Birim</th><th style={{ ...S.th, padding: '6px 10px', textAlign: 'right' }}>Toplam</th></tr></thead>
                  <tbody>{(selectedOrder.parts || []).map((p: any, i: number) => (
                    <tr key={i}><td style={{ ...S.td, padding: '6px 10px' }}>{p.name}</td><td style={{ ...S.td, padding: '6px 10px', textAlign: 'right' }}>{Number(p.quantity).toLocaleString('tr-TR')}</td><td style={{ ...S.td, padding: '6px 10px', textAlign: 'right' }}>₺{Number(p.unitPrice || 0).toLocaleString('tr-TR')}</td><td style={{ ...S.td, padding: '6px 10px', textAlign: 'right', fontWeight: 600 }}>₺{Number(p.total || 0).toLocaleString('tr-TR')}</td></tr>
                  ))}</tbody>
                </table>
              ) : <div style={{ fontSize: 13, color: '#94a3b8', padding: 8 }}>Parça eklenmemiş</div>}
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <input placeholder="Parça adı" value={newPart.name} onChange={e => setNewPart({ ...newPart, name: e.target.value })} style={{ ...S.input, marginBottom: 0, flex: 2, minWidth: 120 }} />
                <input placeholder="Adet" type="number" value={newPart.quantity} onChange={e => setNewPart({ ...newPart, quantity: e.target.value })} style={{ ...S.input, marginBottom: 0, flex: 1, minWidth: 60 }} />
                <input placeholder="Birim ₺" type="number" value={newPart.unitPrice} onChange={e => setNewPart({ ...newPart, unitPrice: e.target.value })} style={{ ...S.input, marginBottom: 0, flex: 1, minWidth: 80 }} />
                <button onClick={handleAddPart} style={{ ...S.btnSuccess, whiteSpace: 'nowrap' }}>+ Ekle</button>
              </div>
            </div>

            {/* Labor Section */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>🔧 İşçilik</div>
              {(selectedOrder.labor || []).length > 0 ? (
                <table style={{ ...S.table, fontSize: 13 }}>
                  <thead><tr><th style={{ ...S.th, padding: '6px 10px' }}>Açıklama</th><th style={{ ...S.th, padding: '6px 10px', textAlign: 'right' }}>Saat</th><th style={{ ...S.th, padding: '6px 10px', textAlign: 'right' }}>Saat Başı</th><th style={{ ...S.th, padding: '6px 10px', textAlign: 'right' }}>Toplam</th></tr></thead>
                  <tbody>{(selectedOrder.labor || []).map((l: any, i: number) => (
                    <tr key={i}><td style={{ ...S.td, padding: '6px 10px' }}>{l.description}</td><td style={{ ...S.td, padding: '6px 10px', textAlign: 'right' }}>{l.hours}</td><td style={{ ...S.td, padding: '6px 10px', textAlign: 'right' }}>₺{Number(l.hourlyRate || 0).toLocaleString('tr-TR')}</td><td style={{ ...S.td, padding: '6px 10px', textAlign: 'right', fontWeight: 600 }}>₺{Number(l.total || 0).toLocaleString('tr-TR')}</td></tr>
                  ))}</tbody>
                </table>
              ) : <div style={{ fontSize: 13, color: '#94a3b8', padding: 8 }}>İşçilik eklenmemiş</div>}
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                <input placeholder="Açıklama" value={newLabor.description} onChange={e => setNewLabor({ ...newLabor, description: e.target.value })} style={{ ...S.input, marginBottom: 0, flex: 2, minWidth: 120 }} />
                <input placeholder="Saat" type="number" value={newLabor.hours} onChange={e => setNewLabor({ ...newLabor, hours: e.target.value })} style={{ ...S.input, marginBottom: 0, flex: 1, minWidth: 60 }} />
                <input placeholder="₺/Saat" type="number" value={newLabor.hourlyRate} onChange={e => setNewLabor({ ...newLabor, hourlyRate: e.target.value })} style={{ ...S.input, marginBottom: 0, flex: 1, minWidth: 80 }} />
                <button onClick={handleAddLabor} style={{ ...S.btnSuccess, whiteSpace: 'nowrap' }}>+ Ekle</button>
              </div>
            </div>

            {/* Notes */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#1e293b', marginBottom: 8 }}>📝 Notlar</div>
              {(selectedOrder.notes_ || []).length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
                  {(selectedOrder.notes_ || []).map((n: any, i: number) => (
                    <div key={i} style={{ background: '#f8fafc', borderRadius: 6, padding: 8, fontSize: 13, color: '#1e293b', borderLeft: '3px solid #2563eb' }}>{n.text}</div>
                  ))}
                </div>
              ) : null}
              <div style={{ display: 'flex', gap: 6 }}>
                <input placeholder="Not ekle..." value={newNote} onChange={e => setNewNote(e.target.value)} style={{ ...S.input, marginBottom: 0, flex: 1 }} onKeyDown={e => e.key === 'Enter' && handleAddNote()} />
                <button onClick={handleAddNote} style={S.btnSuccess}>Ekle</button>
              </div>
            </div>

            {/* Total */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderTop: '2px solid #e2e8f0' }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: '#1e293b' }}>Toplam: ₺{Number(selectedOrder.totalAmount || 0).toLocaleString('tr-TR')}</span>
              <button style={S.btnSecondary} onClick={() => setSelectedOrder(null)}>Kapat</button>
            </div>
          </div>
        </div>
      )}

      {/* New Order Modal */}
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Servis Siparişi</div>
            <div style={S.formGroup}><label style={S.label}>Müşteri</label><select style={S.select} value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}><option value="">Seçiniz...</option>{customers.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}</select></div>
            <div style={S.formGroup}><label style={S.label}>Araç</label><select style={S.select} value={form.vehicleId} onChange={e => setForm({ ...form, vehicleId: e.target.value })}><option value="">Seçiniz...</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate} - {v.brand} {v.model}</option>)}</select></div>
            <div style={S.formGroup}><label style={S.label}>KM</label><input style={S.input} type="number" value={form.km} onChange={e => setForm({ ...form, km: e.target.value })} placeholder="Araç kilometre" /></div>
            <div style={S.formGroup}><label style={S.label}>Müşteri Şikayeti</label><textarea style={{ ...S.input, minHeight: 60, resize: 'vertical' }} value={form.customerComplaint} onChange={e => setForm({ ...form, customerComplaint: e.target.value })} placeholder="Müşterinin şikayeti..." /></div>
            <div style={S.formGroup}><label style={S.label}>Teşhis</label><textarea style={{ ...S.input, minHeight: 60, resize: 'vertical' }} value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} placeholder="Yapılan teşhis..." /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button>
              <button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ APPOINTMENTS PAGE ============
function AppointmentsPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ customerId: '', vehicleId: '', date: '', time: '', service: '', phone: '', notes: '', status: 'PENDING' });

  const load = useCallback(async () => {
    try {
      const [aRes, cRes, vRes] = await Promise.all([
        appointmentApi.list(tenantId, 'limit=1000'),
        customerApi.list(tenantId, 'limit=1000'),
        vehicleApi.list(tenantId, 'limit=1000'),
      ]);
      setAppointments(aRes?.data || aRes || []);
      setCustomers(cRes?.data || cRes || []);
      setVehicles(vRes?.data || vRes || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    try {
      await appointmentApi.create(tenantId, form);
      setShowForm(false);
      setForm({ customerId: '', vehicleId: '', date: '', time: '', service: '', phone: '', notes: '', status: 'PENDING' });
      addToast('Randevu oluşturuldu', 'success');
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await appointmentApi.changeStatus(tenantId, id, { status });
      addToast('Durum güncellendi', 'success');
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const statusConfig: Record<string, { text: string; color: string; bg: string }> = {
    PENDING: { text: 'Bekliyor', color: '#92400e', bg: '#fef3c7' },
    CONFIRMED: { text: 'Onaylandı', color: '#1e40af', bg: '#dbeafe' },
    IN_PROGRESS: { text: 'Devam Ediyor', color: '#4338ca', bg: '#e0e7ff' },
    COMPLETED: { text: 'Tamamlandı', color: '#166534', bg: '#dcfce7' },
    CANCELLED: { text: 'İptal', color: '#991b1b', bg: '#fef2f2' },
    NO_SHOW: { text: 'Gelmedi', color: '#7c2d12', bg: '#fef2f2' },
  };

  const getCustomerName = (id: string) => customers.find(c => c.id === id)?.fullName || '-';
  const getVehiclePlate = (id: string) => vehicles.find(v => v.id === id)?.plate || '-';

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Randevular</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Randevu</button>
      </div>
      <div style={S.card}>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : appointments.length === 0 ? <div style={S.empty}>Randevu bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Tarih</th><th style={S.th}>Saat</th><th style={S.th}>Müşteri</th><th style={S.th}>Araç</th><th style={S.th}>Hizmet</th><th style={S.th}>Durum</th><th style={S.th}>İşlem</th></tr></thead>
            <tbody>
              {appointments.sort((a, b) => `${a.date}${a.time}` > `${b.date}${b.time}` ? -1 : 1).map(a => (
                <tr key={a.id}>
                  <td style={S.td}><strong>{new Date(a.date).toLocaleDateString('tr-TR')}</strong></td>
                  <td style={S.td}>{a.time}</td>
                  <td style={S.td}>{getCustomerName(a.customerId)}</td>
                  <td style={S.td}>{getVehiclePlate(a.vehicleId)}</td>
                  <td style={S.td}>{a.service || '-'}</td>
                  <td style={S.td}><span style={{ ...S.badge(statusConfig[a.status]?.color === '#166534' ? 'green' : statusConfig[a.status]?.color === '#991b1b' ? 'red' : statusConfig[a.status]?.color === '#1e40af' ? 'blue' : 'yellow'), background: statusConfig[a.status]?.bg }}>{statusConfig[a.status]?.text || a.status}</span></td>
                  <td style={S.td}>
                    <select value={a.status} onChange={e => handleStatusChange(a.id, e.target.value)} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 12, fontWeight: 600 }}>
                      {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.text}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Randevu</div>
            <div style={S.formGroup}><label style={S.label}>Müşteri</label><select style={S.select} value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}><option value="">Seçiniz...</option>{customers.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}</select></div>
            <div style={S.formGroup}><label style={S.label}>Araç</label><select style={S.select} value={form.vehicleId} onChange={e => setForm({ ...form, vehicleId: e.target.value })}><option value="">Seçiniz...</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate} - {v.brand} {v.model}</option>)}</select></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Tarih</label><input style={S.input} type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>Saat</label><input style={S.input} type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} /></div>
            </div>
            <div style={S.formGroup}><label style={S.label}>Hizmet Türü</label><select style={S.select} value={form.service} onChange={e => setForm({ ...form, service: e.target.value })}><option value="">Seçiniz...</option><option value="PERIODIC_MAINTENANCE">Periyodik Bakım</option><option value="OIL_CHANGE">Yağ Değişimi</option><option value="BRAKE_SERVICE">Fren Servisi</option><option value="TIRE_SERVICE">Lastik Servisi</option><option value="MECHANICAL_REPAIR">Mekanik Tamir</option><option value="ELECTRICAL">Elektrik</option><option value="INSPECTION">Muayene Hazırlık</option></select></div>
            <div style={S.formGroup}><label style={S.label}>Telefon</label><input style={S.input} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0555 123 45 67" /></div>
            <div style={S.formGroup}><label style={S.label}>Not</label><textarea style={{ ...S.input, minHeight: 60, resize: 'vertical' }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button><button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ INVENTORY PAGE ============
function InventoryPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', brand: '', code: '', purchasePrice: '', salePrice: '', profitMargin: '', stock: '', category: '' });

  const load = useCallback(async () => {
    try { const res = await inventoryApi.listProducts(tenantId, 'limit=1000'); setProducts(res?.data || res || []); } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    try {
      await inventoryApi.createProduct(tenantId, {
        ...form,
        purchasePrice: Number(form.purchasePrice) || 0,
        salePrice: Number(form.salePrice) || 0,
        profitMargin: Number(form.profitMargin) || 0,
        stock: Number(form.stock) || 0,
      });
      setShowForm(false);
      setForm({ name: '', brand: '', code: '', purchasePrice: '', salePrice: '', profitMargin: '', stock: '', category: '' });
      addToast('Ürün eklendi', 'success');
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const filtered = products.filter(p => !search || p.name?.toLowerCase().includes(search.toLowerCase()) || p.brand?.toLowerCase().includes(search.toLowerCase()) || p.code?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Stok Yönetimi</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Ürün</button>
      </div>
      <div style={{ ...S.card, padding: '12px 24px' }}>
        <input placeholder="Ürün ara..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...S.input, marginBottom: 0, maxWidth: 400 }} />
      </div>
      <div style={S.card}>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : filtered.length === 0 ? <div style={S.empty}>Ürün bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Ürün</th><th style={S.th}>Marka</th><th style={S.th}>Kod</th><th style={{ ...S.th, textAlign: 'right' }}>Alış ₺</th><th style={{ ...S.th, textAlign: 'right' }}>Satış ₺</th><th style={{ ...S.th, textAlign: 'right' }}>Stok</th></tr></thead>
            <tbody>
              {filtered.map(p => (
                <tr key={p.id}>
                  <td style={S.td}><strong>{p.name}</strong></td>
                  <td style={S.td}>{p.brand || '-'}</td>
                  <td style={S.td}>{p.code || '-'}</td>
                  <td style={{ ...S.td, textAlign: 'right' }}>₺{Number(p.purchasePrice || 0).toLocaleString('tr-TR')}</td>
                  <td style={{ ...S.td, textAlign: 'right' }}><strong>₺{Number(p.salePrice || 0).toLocaleString('tr-TR')}</strong></td>
                  <td style={{ ...S.td, textAlign: 'right' }}><span style={{ fontWeight: 700, color: Number(p.stock) <= 0 ? '#dc2626' : Number(p.stock) <= 5 ? '#d97706' : '#16a34a' }}>{Number(p.stock || 0).toLocaleString('tr-TR')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Ürün</div>
            <div style={S.formGroup}><label style={S.label}>Ürün Adı</label><input style={S.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Marka</label><input style={S.input} value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>Kod</label><input style={S.input} value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Alış Fiyatı ₺</label><input style={S.input} type="number" value={form.purchasePrice} onChange={e => setForm({ ...form, purchasePrice: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>Kar Marjı %</label><input style={S.input} type="number" value={form.profitMargin} onChange={e => setForm({ ...form, profitMargin: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>Satış Fiyatı ₺</label><input style={S.input} type="number" value={form.salePrice} onChange={e => setForm({ ...form, salePrice: e.target.value })} /></div>
            </div>
            <div style={S.formGroup}><label style={S.label}>Stok Adedi</label><input style={S.input} type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button><button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ SUPPLIERS PAGE ============
function SuppliersPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', taxNo: '', notes: '' });

  const load = useCallback(async () => {
    try { const res = await inventoryApi.listSuppliers(tenantId); setSuppliers(res?.data || res || []); } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    try {
      await inventoryApi.createSupplier(tenantId, form);
      setShowForm(false);
      setForm({ name: '', phone: '', email: '', address: '', taxNo: '', notes: '' });
      addToast('Tedarikçi eklendi', 'success');
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tedarikçiyi silmek istediğinize emin misiniz?')) return;
    try {
      await inventoryApi.removeSupplier(tenantId, id);
      addToast('Tedarikçi silindi', 'success');
      load();
    } catch (e: any) { addToast(e.message || 'Silinemedi', 'error'); }
  };

  const filtered = suppliers.filter(s => !search || s.name?.toLowerCase().includes(search.toLowerCase()) || s.phone?.includes(search) || s.email?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Tedarikçiler</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Tedarikçi</button>
      </div>
      <div style={{ ...S.card, padding: '12px 24px' }}>
        <input placeholder="Tedarikçi ara..." value={search} onChange={e => setSearch(e.target.value)} style={{ ...S.input, marginBottom: 0, maxWidth: 400 }} />
      </div>
      <div style={S.card}>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : filtered.length === 0 ? <div style={S.empty}>Tedarikçi bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Firma Adı</th><th style={S.th}>Telefon</th><th style={S.th}>E-posta</th><th style={S.th}>Vergi No</th><th style={S.th}>Adres</th><th style={{ ...S.th, width: 80 }}></th></tr></thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id}>
                  <td style={S.td}><strong>{s.name}</strong></td>
                  <td style={S.td}>{s.phone || '-'}</td>
                  <td style={S.td}>{s.email || '-'}</td>
                  <td style={S.td}>{s.taxNo || '-'}</td>
                  <td style={{ ...S.td, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.address || '-'}</td>
                  <td style={S.td}>
                    <button onClick={() => handleDelete(s.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 18 }} title="Sil">🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowForm(false)}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 24, width: '100%', maxWidth: 500, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0 }}>Yeni Tedarikçi</h3>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#64748b' }}>×</button>
            </div>
            <div style={S.formGroup}><label style={S.label}>Firma Adı *</label><input style={S.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Telefon</label><input style={S.input} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>E-posta</label><input style={S.input} type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            </div>
            <div style={S.formGroup}><label style={S.label}>Vergi Numarası</label><input style={S.input} value={form.taxNo} onChange={e => setForm({ ...form, taxNo: e.target.value })} /></div>
            <div style={S.formGroup}><label style={S.label}>Adres</label><textarea style={{ ...S.input, minHeight: 60, resize: 'vertical' as const }} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></div>
            <div style={S.formGroup}><label style={S.label}>Notlar</label><textarea style={{ ...S.input, minHeight: 60, resize: 'vertical' as const }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button>
              <button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ MAINTENANCE PAGE ============
function MaintenancePage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [records, setRecords] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ vehicleId: '', maintenanceTypeId: '', performedAt: '', km: '', notes: '', totalAmount: '' });

  const load = useCallback(async () => {
    try {
      const [rRes, vRes] = await Promise.all([
        maintenanceApi.listRecords(tenantId, 'limit=1000'),
        vehicleApi.list(tenantId, 'limit=1000'),
      ]);
      setRecords(rRes?.data || rRes || []);
      setVehicles(vRes?.data || vRes || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    try {
      await maintenanceApi.createRecord(tenantId, {
        ...form,
        performedAt: form.performedAt || new Date().toISOString(),
        km: form.km ? Number(form.km) : undefined,
        totalAmount: Number(form.totalAmount) || 0,
      });
      setShowForm(false);
      setForm({ vehicleId: '', maintenanceTypeId: '', performedAt: '', km: '', notes: '', totalAmount: '' });
      addToast('Bakım kaydı eklendi', 'success');
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const getVehiclePlate = (id: string) => vehicles.find(v => v.id === id)?.plate || '-';

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Bakım Kayıtları</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Bakım</button>
      </div>
      <div style={S.card}>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : records.length === 0 ? <div style={S.empty}>Bakım kaydı bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Tarih</th><th style={S.th}>Araç</th><th style={S.th}>Bakım Tipi</th><th style={{ ...S.th, textAlign: 'right' }}>KM</th><th style={{ ...S.th, textAlign: 'right' }}>Tutar</th><th style={S.th}>Not</th></tr></thead>
            <tbody>
              {records.map(r => (
                <tr key={r.id}>
                  <td style={S.td}><strong>{r.performedAt ? new Date(r.performedAt).toLocaleDateString('tr-TR') : '-'}</strong></td>
                  <td style={S.td}>{getVehiclePlate(r.vehicleId)}</td>
                  <td style={S.td}>{r.maintenanceType?.name || 'Genel Bakım'}</td>
                  <td style={{ ...S.td, textAlign: 'right' }}>{r.km ? `${Number(r.km).toLocaleString('tr-TR')} km` : '-'}</td>
                  <td style={{ ...S.td, textAlign: 'right' }}><strong>₺{Number(r.totalAmount || 0).toLocaleString('tr-TR')}</strong></td>
                  <td style={S.td}>{r.notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Bakım Kaydı</div>
            <div style={S.formGroup}><label style={S.label}>Araç</label><select style={S.select} value={form.vehicleId} onChange={e => setForm({ ...form, vehicleId: e.target.value })}><option value="">Seçiniz...</option>{vehicles.map(v => <option key={v.id} value={v.id}>{v.plate} - {v.brand} {v.model}</option>)}</select></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Tarih</label><input style={S.input} type="date" value={form.performedAt} onChange={e => setForm({ ...form, performedAt: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>KM</label><input style={S.input} type="number" value={form.km} onChange={e => setForm({ ...form, km: e.target.value })} /></div>
            </div>
            <div style={S.formGroup}><label style={S.label}>Tutar ₺</label><input style={S.input} type="number" value={form.totalAmount} onChange={e => setForm({ ...form, totalAmount: e.target.value })} /></div>
            <div style={S.formGroup}><label style={S.label}>Not</label><textarea style={{ ...S.input, minHeight: 60, resize: 'vertical' }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button><button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ QUOTES PAGE ============
function QuotesPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [form, setForm] = useState({ customerId: '', vehicleId: '', validUntil: '', notes: '', items: [{ description: '', quantity: 1, unitPrice: 0 }] });

  const load = useCallback(async () => {
    try {
      const [qRes, cRes] = await Promise.all([
        quoteApi.list(tenantId),
        customerApi.list(tenantId, 'limit=1000'),
      ]);
      setQuotes(qRes?.data || qRes || []);
      setCustomers(cRes?.data || cRes || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!form.customerId) { addToast('Müşteri seçiniz', 'error'); return; }
    try {
      const subtotal = form.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
      await quoteApi.create(tenantId, {
        customerId: form.customerId,
        vehicleId: form.vehicleId || null,
        validUntil: form.validUntil || new Date(Date.now() + 30 * 86400000).toISOString(),
        notes: form.notes,
        subtotal,
        taxRate: 0,
        taxAmount: 0,
        discountAmount: 0,
        totalAmount: subtotal,
        items: form.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.quantity * item.unitPrice,
        })),
      });
      addToast('Teklif oluşturuldu', 'success');
      setShowForm(false);
      setForm({ customerId: '', vehicleId: '', validUntil: '', notes: '', items: [{ description: '', quantity: 1, unitPrice: 0 }] });
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const statusColors: Record<string, string> = { DRAFT: '#64748b', SENT: '#2563eb', ACCEPTED: '#16a34a', REJECTED: '#dc2626', EXPIRED: '#94a3b8' };
  const statusTexts: Record<string, string> = { DRAFT: 'Taslak', SENT: 'Gönderildi', ACCEPTED: 'Kabul', REJECTED: 'Red', EXPIRED: 'Süresi Dolmuş' };

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Teklifler</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Teklif</button>
      </div>
      <div style={S.card}>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : quotes.length === 0 ? <div style={S.empty}>Teklif bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Teklif No</th><th style={S.th}>Müşteri</th><th style={S.th}>Tarih</th><th style={{ ...S.th, textAlign: 'right' }}>Tutar</th><th style={S.th}>Durum</th></tr></thead>
            <tbody>
              {quotes.map(q => (
                <tr key={q.id}>
                  <td style={S.td}><strong>{q.quoteNumber}</strong></td>
                  <td style={S.td}>{q.customer?.firstName} {q.customer?.lastName}</td>
                  <td style={S.td}>{new Date(q.issueDate).toLocaleDateString('tr-TR')}</td>
                  <td style={{ ...S.td, textAlign: 'right' }}><strong>₺{Number(q.totalAmount || 0).toLocaleString('tr-TR')}</strong></td>
                  <td style={S.td}><span style={{ ...S.badge('blue'), background: statusColors[q.status] || '#64748b', color: 'white' }}>{statusTexts[q.status] || q.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Teklif</div>
            <div style={S.formGroup}><label style={S.label}>Müşteri *</label><select style={S.input} value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}><option value="">Seçiniz...</option>{customers.map(c => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}</select></div>
            <div style={S.formGroup}><label style={S.label}>Geçerlilik Tarihi</label><input style={S.input} type="date" value={form.validUntil} onChange={e => setForm({ ...form, validUntil: e.target.value })} /></div>
            <div style={S.formGroup}><label style={S.label}>Notlar</label><textarea style={{ ...S.input, minHeight: 60 }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button><button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ INVOICES PAGE ============
function InvoicesPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [form, setForm] = useState({ customerId: '', issueDate: '', dueDate: '', notes: '', items: [{ description: '', quantity: 1, unitPrice: 0 }] });

  const load = useCallback(async () => {
    try {
      const [iRes, cRes] = await Promise.all([
        invoiceApi.list(tenantId),
        customerApi.list(tenantId, 'limit=1000'),
      ]);
      setInvoices(iRes?.data || iRes || []);
      setCustomers(cRes?.data || cRes || []);
    } catch { /* ignore */ }
    setLoading(false);
  }, [tenantId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!form.customerId) { addToast('Müşteri seçiniz', 'error'); return; }
    try {
      await invoiceApi.create(tenantId, {
        customerId: form.customerId,
        issueDate: form.issueDate || new Date().toISOString(),
        dueDate: form.dueDate || new Date(Date.now() + 30 * 86400000).toISOString(),
        notes: form.notes,
        items: form.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      });
      addToast('Fatura oluşturuldu', 'success');
      setShowForm(false);
      setForm({ customerId: '', issueDate: '', dueDate: '', notes: '', items: [{ description: '', quantity: 1, unitPrice: 0 }] });
      load();
    } catch (e: any) { addToast(e.message || 'Hata', 'error'); }
  };

  const statusColors: Record<string, string> = { DRAFT: '#64748b', SENT: '#2563eb', PAID: '#16a34a', PARTIALLY_PAID: '#f59e0b', OVERDUE: '#dc2626', CANCELLED: '#94a3b8' };
  const statusTexts: Record<string, string> = { DRAFT: 'Taslak', SENT: 'Gönderildi', PAID: 'Ödendi', PARTIALLY_PAID: 'Kısmi Ödeme', OVERDUE: 'Vadesi Geçmiş', CANCELLED: 'İptal' };

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Faturalar</h1>
        <button style={S.btnPrimary as any} onClick={() => setShowForm(true)}>+ Yeni Fatura</button>
      </div>
      <div style={S.card}>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : invoices.length === 0 ? <div style={S.empty}>Fatura bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Fatura No</th><th style={S.th}>Müşteri</th><th style={S.th}>Tarih</th><th style={S.th}>Vade</th><th style={{ ...S.th, textAlign: 'right' }}>Tutar</th><th style={{ ...S.th, textAlign: 'right' }}>Ödenen</th><th style={S.th}>Durum</th></tr></thead>
            <tbody>
              {invoices.map(inv => (
                <tr key={inv.id}>
                  <td style={S.td}><strong>{inv.invoiceNumber}</strong></td>
                  <td style={S.td}>{inv.customer?.firstName} {inv.customer?.lastName}</td>
                  <td style={S.td}>{new Date(inv.issueDate).toLocaleDateString('tr-TR')}</td>
                  <td style={S.td}>{new Date(inv.dueDate).toLocaleDateString('tr-TR')}</td>
                  <td style={{ ...S.td, textAlign: 'right' }}><strong>₺{Number(inv.totalAmount || 0).toLocaleString('tr-TR')}</strong></td>
                  <td style={{ ...S.td, textAlign: 'right' }}>₺{Number(inv.paidAmount || 0).toLocaleString('tr-TR')}</td>
                  <td style={S.td}><span style={{ ...S.badge('blue'), background: statusColors[inv.status] || '#64748b', color: 'white' }}>{statusTexts[inv.status] || inv.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showForm && (
        <div style={S.modal} onClick={() => setShowForm(false)}>
          <div style={S.modalContent} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Yeni Fatura</div>
            <div style={S.formGroup}><label style={S.label}>Müşteri *</label><select style={S.input} value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })}><option value="">Seçiniz...</option>{customers.map(c => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}</select></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={S.formGroup}><label style={S.label}>Fatura Tarihi</label><input style={S.input} type="date" value={form.issueDate} onChange={e => setForm({ ...form, issueDate: e.target.value })} /></div>
              <div style={S.formGroup}><label style={S.label}>Vade Tarihi</label><input style={S.input} type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></div>
            </div>
            <div style={S.formGroup}><label style={S.label}>Notlar</label><textarea style={{ ...S.input, minHeight: 60 }} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button style={S.btnSecondary} onClick={() => setShowForm(false)}>İptal</button><button style={S.btnPrimary as any} onClick={handleCreate}>Kaydet</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ RECEIVABLES PAGE ============
function ReceivablesPage({ tenantId }: { tenantId: string }) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [paymentNote, setPaymentNote] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([
      customerApi.list(tenantId, 'limit=1000'),
      serviceOrderApi.list(tenantId, 'limit=1000'),
    ]).then(([cRes, oRes]) => {
      const customers = cRes?.data || cRes || [];
      const orders = oRes?.data || oRes || [];
      const map = new Map<string, any>();
      for (const c of customers) {
        map.set(c.id, { ...c, totalDebt: 0, totalPaid: 0, remainingBalance: 0, orderCount: 0, orders: [] });
      }
      for (const o of orders) {
        const cust = map.get(o.customerId);
        if (cust) {
          cust.totalDebt += Number(o.totalAmount || 0);
          cust.totalPaid += Number(o.paidAmount || 0);
          cust.remainingBalance += (Number(o.totalAmount || 0) - Number(o.paidAmount || 0));
          cust.orderCount += 1;
          cust.orders.push(o);
        }
      }
      setData(Array.from(map.values()).filter(c => c.orderCount > 0));
      setLoading(false);
    }).catch(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [tenantId]);

  const handlePayment = async () => {
    if (!selectedCustomer || !paymentAmount) return;
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Geçerli bir tutar giriniz.');
      return;
    }

    try {
      // Update the first unpaid/partially-paid service order
      const order = selectedCustomer.orders.find((o: any) => 
        Number(o.totalAmount || 0) > Number(o.paidAmount || 0)
      );
      if (order) {
        const currentPaid = Number(order.paidAmount || 0);
        const newPaid = Math.min(currentPaid + amount, Number(order.totalAmount || 0));
        await serviceOrderApi.update(tenantId, order.id, { paidAmount: newPaid });
        alert(`✓ ${amount.toLocaleString('tr-TR')} TL ödeme kaydedildi.`);
        setShowPaymentModal(false);
        setPaymentAmount('');
        setPaymentNote('');
        loadData();
      } else {
        alert('Ödenecek borç bulunamadı.');
      }
    } catch (err: any) {
      console.error('Payment failed:', err);
      alert('Ödeme kaydedilemedi: ' + (err.message || 'Bilinmeyen hata'));
    }
  };

  return (
    <div>
      <div style={S.header}><h1 style={S.pageTitle}>Cari Hesaplar</h1></div>
      <div style={S.card}>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : data.length === 0 ? <div style={S.empty}>Kayıt bulunamadı</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Müşteri</th><th style={S.th}>Toplam Borç</th><th style={S.th}>Ödenen</th><th style={S.th}>Kalan</th><th style={S.th}>Durum</th><th style={S.th}>İşlem</th></tr></thead>
            <tbody>
              {data.map(c => (
                <tr key={c.id}>
                  <td style={S.td}><strong>{c.fullName}</strong></td>
                  <td style={S.td}>₺{c.totalDebt.toLocaleString('tr-TR')}</td>
                  <td style={S.td}>₺{c.totalPaid.toLocaleString('tr-TR')}</td>
                  <td style={S.td}><strong style={{ color: c.remainingBalance > 0 ? '#dc2626' : '#16a34a' }}>₺{c.remainingBalance.toLocaleString('tr-TR')}</strong></td>
                  <td style={S.td}><span style={S.badge(c.remainingBalance > 0 ? 'red' : 'green')}>{c.remainingBalance > 0 ? 'Borçlu' : 'Temiz'}</span></td>
                  <td style={S.td}>
                    {c.remainingBalance > 0 && (
                      <button 
                        onClick={() => { setSelectedCustomer(c); setShowPaymentModal(true); }}
                        style={{ padding: '6px 12px', fontSize: 13, background: '#16a34a', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}
                      >
                        💰 Ödeme Al
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedCustomer && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowPaymentModal(false)}>
          <div style={{ background: 'white', borderRadius: 12, maxWidth: 500, width: '90%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid #e2e8f0' }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>💰 Ödeme Al</h2>
              <button onClick={() => setShowPaymentModal(false)} style={{ background: 'none', border: 'none', fontSize: 28, cursor: 'pointer', color: '#64748b', lineHeight: 1 }}>×</button>
            </div>
            <div style={{ padding: 24 }}>
              <div style={{ marginBottom: 16 }}>
                <strong>Müşteri:</strong> {selectedCustomer.fullName}
              </div>
              <div style={{ marginBottom: 16 }}>
                <strong>Kalan Borç:</strong>{' '}
                <span style={{ color: '#dc2626', fontSize: 18 }}>
                  ₺{selectedCustomer.remainingBalance.toLocaleString('tr-TR')}
                </span>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Ödeme Tutarı *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max={selectedCustomer.remainingBalance}
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                  placeholder="0.00"
                  style={{ width: '100%', padding: 12, border: '1px solid #cbd5e1', borderRadius: 8, fontSize: 18, fontWeight: 600 }}
                  autoFocus
                />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Ödeme Yöntemi</label>
                <select 
                  value={paymentMethod} 
                  onChange={e => setPaymentMethod(e.target.value)}
                  style={{ width: '100%', padding: 12, border: '1px solid #cbd5e1', borderRadius: 8 }}
                >
                  <option value="CASH">💵 Nakit</option>
                  <option value="CARD">💳 Kredi Kartı</option>
                  <option value="TRANSFER">🏦 Havale/EFT</option>
                  <option value="CHECK">📝 Çek</option>
                </select>
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', marginBottom: 6, fontWeight: 600 }}>Not</label>
                <textarea
                  value={paymentNote}
                  onChange={e => setPaymentNote(e.target.value)}
                  placeholder="Ödeme hakkında not (opsiyonel)"
                  rows={3}
                  style={{ width: '100%', padding: 12, border: '1px solid #cbd5e1', borderRadius: 8 }}
                />
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button onClick={() => setShowPaymentModal(false)} style={{ flex: 1, padding: 12, background: '#f1f5f9', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
                  İptal
                </button>
                <button onClick={handlePayment} style={{ flex: 1, padding: 12, background: '#16a34a', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
                  ✓ Ödemeyi Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ FINANCIAL PAGE ============
function FinancialPage({ tenantId }: { tenantId: string }) {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    serviceOrderApi.list(tenantId, 'limit=1000').then(res => {
      setOrders(res?.data || res || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [tenantId]);

  const now = new Date();
  const filteredOrders = orders.filter(o => {
    const d = new Date(o.createdAt);
    if (period === 'daily') return d.toDateString() === now.toDateString();
    if (period === 'weekly') { const weekAgo = new Date(now.getTime() - 7 * 86400000); return d >= weekAgo; }
    if (period === 'monthly') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    return d.getFullYear() === now.getFullYear();
  });

  const totalIncome = filteredOrders.reduce((s, o) => s + Number(o.paidAmount || 0), 0);
  const totalRevenue = filteredOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const totalUnpaid = totalRevenue - totalIncome;

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>Ön Muhasebe</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map(p => (
            <button key={p} style={period === p ? { ...S.btnPrimary as any, width: 'auto' } : S.btnSecondary}
              onClick={() => setPeriod(p)}>
              {p === 'daily' ? 'Günlük' : p === 'weekly' ? 'Haftalık' : p === 'monthly' ? 'Aylık' : 'Yıllık'}
            </button>
          ))}
        </div>
      </div>
      <div style={S.statGrid}>
        <div style={S.statCard}>
          <div style={S.statLabel}>Toplam Gelir (Tahsil)</div>
          <div style={{ ...S.statValue, color: '#16a34a' }}>₺{totalIncome.toLocaleString('tr-TR')}</div>
        </div>
        <div style={S.statCard}>
          <div style={S.statLabel}>Toplam Sipariş Tutarı</div>
          <div style={S.statValue}>₺{totalRevenue.toLocaleString('tr-TR')}</div>
        </div>
        <div style={S.statCard}>
          <div style={S.statLabel}>Tahsil Edilmeyen</div>
          <div style={{ ...S.statValue, color: '#dc2626' }}>₺{totalUnpaid.toLocaleString('tr-TR')}</div>
        </div>
        <div style={S.statCard}>
          <div style={S.statLabel}>Sipariş Sayısı</div>
          <div style={S.statValue}>{filteredOrders.length}</div>
        </div>
      </div>
      <div style={S.card}>
        <h3 style={{ marginBottom: 16, fontWeight: 600 }}>Sipariş Detayları</h3>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : filteredOrders.length === 0 ? <div style={S.empty}>Bu dönemde sipariş yok</div> : (
          <table style={S.table}>
            <thead><tr><th style={S.th}>Tarih</th><th style={S.th}>Tutar</th><th style={S.th}>Ödenen</th><th style={S.th}>Kalan</th><th style={S.th}>Durum</th></tr></thead>
            <tbody>
              {filteredOrders.map(o => (
                <tr key={o.id}>
                  <td style={S.td}>{new Date(o.createdAt).toLocaleDateString('tr-TR')}</td>
                  <td style={S.td}>₺{Number(o.totalAmount || 0).toLocaleString('tr-TR')}</td>
                  <td style={S.td}>₺{Number(o.paidAmount || 0).toLocaleString('tr-TR')}</td>
                  <td style={S.td}><strong style={{ color: Number(o.totalAmount) - Number(o.paidAmount) > 0 ? '#dc2626' : '#16a34a' }}>₺{(Number(o.totalAmount) - Number(o.paidAmount)).toLocaleString('tr-TR')}</strong></td>
                  <td style={S.td}><span style={S.badge(o.paymentStatus === 'PAID' ? 'green' : o.paymentStatus === 'PARTIAL' ? 'yellow' : 'red')}>{o.paymentStatus === 'PAID' ? 'Ödendi' : o.paymentStatus === 'PARTIAL' ? 'Kısmi' : 'Ödenmedi'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ============ MAINTENANCE SMS REMINDER PAGE ============
const SMS_STATUS_LABEL: Record<string, string> = { OVERDUE: 'Gecikmiş', DUE_SOON: 'Yaklaşıyor', UPCOMING: 'Yakın' };

function MaintenanceSmsPage({ tenantId }: { tenantId: string }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [due, setDue] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<{ maintenanceTypeId: string; scope: 'overdue' | 'soon' | 'all' }>({ maintenanceTypeId: '', scope: 'overdue' });

  const [showConfig, setShowConfig] = useState(false);
  const [config, setConfig] = useState<any>({ usercode: '', senderTitle: '', template: '', hasPassword: false, configured: false });
  const [cfgForm, setCfgForm] = useState({ usercode: '', senderTitle: '', template: '', password: '' });
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<any>(null);

  const loadConfigAndTypes = useCallback(async () => {
    try {
      const [cfg, tp] = await Promise.all([
        smsApi.getConfig(tenantId),
        smsApi.maintenanceTypes(tenantId),
      ]);
      setConfig(cfg);
      setCfgForm({ usercode: cfg.usercode || '', senderTitle: cfg.senderTitle || '', template: cfg.template || '', password: '' });
      setTypes(Array.isArray(tp) ? tp : (tp?.data || []));
    } catch (e: any) {
      addToast(e.message || 'Ayarlar yüklenemedi', 'error');
    }
  }, [tenantId]);

  const loadDue = useCallback(async () => {
    setLoading(true);
    try {
      const dueRes = await smsApi.maintenanceDue(tenantId, {
        maintenanceTypeId: filters.maintenanceTypeId || undefined,
        scope: filters.scope,
      });
      const list = Array.isArray(dueRes) ? dueRes : (dueRes?.data || []);
      setDue(list);
      setSelected(new Set(list.filter((d: any) => d.hasPhone).map((d: any) => d.key)));
      setResult(null);
    } catch (e: any) {
      addToast(e.message || 'Veriler yüklenemedi', 'error');
    }
    setLoading(false);
  }, [tenantId, filters]);

  useEffect(() => { loadConfigAndTypes(); }, [loadConfigAndTypes]);
  useEffect(() => { loadDue(); }, [loadDue]);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const payload: any = { usercode: cfgForm.usercode, senderTitle: cfgForm.senderTitle, template: cfgForm.template };
      if (cfgForm.password) payload.password = cfgForm.password;
      const cfg = await smsApi.saveConfig(tenantId, payload);
      setConfig(cfg);
      setCfgForm(f => ({ ...f, password: '' }));
      addToast('SMS ayarları kaydedildi', 'success');
      loadDue();
    } catch (e: any) {
      addToast(e.message || 'Ayarlar kaydedilemedi', 'error');
    }
    setSaving(false);
  };

  const toggle = (key: string) => setSelected(prev => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  const sendableKeys = due.filter(d => d.hasPhone).map(d => d.key);
  const allSelected = sendableKeys.length > 0 && sendableKeys.every(k => selected.has(k));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(sendableKeys));

  const handleSend = async () => {
    if (sending) return;
    const items = due.filter(d => selected.has(d.key)).map(d => ({ vehicleId: d.vehicleId, maintenanceTypeId: d.maintenanceTypeId }));
    if (items.length === 0) { addToast('Gönderilecek müşteri seçilmedi', 'info'); return; }
    if (!config.configured) { setShowConfig(true); addToast('Önce NetGSM hesap bilgilerinizi kaydedin', 'error'); return; }
    if (!window.confirm(`${items.length} kayıta bakım hatırlatma SMS'i gönderilsin mi?`)) return;
    setSending(true);
    setResult(null);
    try {
      const res = await smsApi.sendMaintenanceDue(tenantId, items);
      setResult(res);
      addToast(`Gönderim bitti: ${res.success} başarılı, ${res.failed} hatalı`, res.failed > 0 ? 'error' : 'success');
    } catch (e: any) {
      addToast(e.message || 'Gönderim başarısız', 'error');
    }
    setSending(false);
  };

  const noPhoneCount = due.filter(d => !d.hasPhone).length;
  const overdueCount = due.filter(d => d.status === 'OVERDUE').length;

  const dueText = (d: any) => {
    if (d.status === 'OVERDUE') {
      const parts: string[] = [];
      if (d.overdueDays) parts.push(`${d.overdueDays} gün geçti`);
      if (d.overdueKm) parts.push(`${d.overdueKm.toLocaleString('tr-TR')} km aşıldı`);
      return parts.join(' / ') || 'vadesi geçmiş';
    }
    const parts: string[] = [];
    if (d.daysRemaining != null && d.daysRemaining >= 0) parts.push(`${d.daysRemaining} gün kaldı`);
    if (d.kmRemaining != null && d.kmRemaining >= 0) parts.push(`${d.kmRemaining.toLocaleString('tr-TR')} km kaldı`);
    return parts.join(' / ') || '—';
  };

  return (
    <div>
      <div style={S.header}>
        <h1 style={S.pageTitle}>📲 Bakım Hatırlatma SMS</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={S.btnSecondary} onClick={() => setShowConfig(v => !v)}>{showConfig ? 'Ayarları Gizle' : '⚙️ SMS Ayarları'}</button>
          <button style={{ ...(S.btnPrimary as any), width: 'auto' }} onClick={handleSend} disabled={sending || sendableKeys.length === 0}>
            {sending ? 'Gönderiliyor...' : `Seçilenlere Gönder (${selected.size})`}
          </button>
        </div>
      </div>

      {!config.configured && !showConfig && (
        <div style={S.error}>NetGSM hesap bilgileri tanımlı değil. SMS göndermek için önce <strong>⚙️ SMS Ayarları</strong> bölüminden kullanıcı kodu, şifre ve gönderen adını kaydedin.</div>
      )}

      {showConfig && (
        <div style={S.card}>
          <h3 style={{ marginBottom: 12, fontWeight: 600 }}>NetGSM Hesap Bilgileri</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={S.formGroup}><label style={S.label}>Kullanıcı Kodu</label><input style={S.input} value={cfgForm.usercode} onChange={e => setCfgForm({ ...cfgForm, usercode: e.target.value })} placeholder="NetGSM kullanıcı kodu" /></div>
            <div style={S.formGroup}><label style={S.label}>Gönderen Adı (Title)</label><input style={S.input} value={cfgForm.senderTitle} onChange={e => setCfgForm({ ...cfgForm, senderTitle: e.target.value })} placeholder="Firma / servis adı" /></div>
          </div>
          <div style={S.formGroup}>
            <label style={S.label}>Şifre {config.hasPassword ? '(kayıtlı — değiştirmek için yeni değer girin)' : ''}</label>
            <input style={S.input} type="password" value={cfgForm.password} onChange={e => setCfgForm({ ...cfgForm, password: e.target.value })} placeholder={config.hasPassword ? '••••••••' : 'NetGSM şifresi'} />
          </div>
          <div style={S.formGroup}>
            <label style={S.label}>Mesaj Şablonu</label>
            <textarea style={{ ...S.input, minHeight: 70, resize: 'vertical' }} value={cfgForm.template} onChange={e => setCfgForm({ ...cfgForm, template: e.target.value })} />
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Değişkenler: {'{musteri} {ad} {plaka} {marka} {model} {bakim} {tarih} {km} {servis}'}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}><button style={{ ...(S.btnPrimary as any), width: 'auto' }} onClick={handleSaveConfig} disabled={saving}>{saving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}</button></div>
        </div>
      )}

      {result && (
        <div style={{ ...S.card, border: '1px solid #e2e8f0' }}>
          <h3 style={{ marginBottom: 8, fontWeight: 600 }}>Gönderim Sonucu</h3>
          <div style={{ display: 'flex', gap: 16, fontSize: 14, marginBottom: 12 }}>
            <span style={{ color: '#16a34a' }}>✓ Başarılı: <strong>{result.success}</strong></span>
            <span style={{ color: '#dc2626' }}>✕ Hatalı: <strong>{result.failed}</strong></span>
            {result.skipped > 0 && <span style={{ color: '#94a3b8' }}>Telefonu olmayan: <strong>{result.skipped}</strong></span>}
          </div>
          {result.results?.some((r: any) => !r.ok) && (
            <div style={{ fontSize: 13, color: '#dc2626' }}>
              {result.results.filter((r: any) => !r.ok).map((r: any, i: number) => <div key={r.key || i}>• {r.plate} ({r.maintenanceTypeName}): {r.error}</div>)}
            </div>
          )}
        </div>
      )}

      <div style={S.card}>
        <div style={{ ...S.toolbar, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ ...S.label, margin: 0, whiteSpace: 'nowrap' }}>Bakım türü:</label>
            <select style={{ ...S.input, width: 'auto', minWidth: 160 }} value={filters.maintenanceTypeId} onChange={e => setFilters(f => ({ ...f, maintenanceTypeId: e.target.value }))}>
              <option value="">Tüm bakımlar</option>
              {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ ...S.label, margin: 0, whiteSpace: 'nowrap' }}>Kapsam:</label>
            <select style={{ ...S.input, width: 'auto', minWidth: 180 }} value={filters.scope} onChange={e => setFilters(f => ({ ...f, scope: e.target.value as any }))}>
              <option value="overdue">Sadece vadesi geçenler</option>
              <option value="soon">Vadesi geçenler + yaklaşanlar</option>
              <option value="all">Tümü (30 gün / 5000 km içi)</option>
            </select>
          </div>
          <button style={{ ...S.btnSecondary, marginLeft: 'auto' }} onClick={toggleAll}>{allSelected ? 'Seçimi Kaldır' : 'Tümünü Seç'}</button>
        </div>
        <div style={{ fontSize: 13, color: '#64748b', margin: '4px 0 12px' }}>
          <strong>{due.length}</strong> kayıt listeleniyor{filters.scope !== 'overdue' ? ` (${overdueCount} gecikmiş)` : ''}.
          {noPhoneCount > 0 && <span style={{ color: '#d97706', marginLeft: 8 }}>({noPhoneCount} müşterinin kayıtlı telefonu yok)</span>}
        </div>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : due.length === 0 ? (
          <div style={S.empty}>Seçilen filtrede vadesi gelen bakım bulunamadı. Filtreyi genişletebilir veya araçların bakım planlarını "Araçlar" sayfasından tanımlayabilirsiniz.</div>
        ) : (
          <table style={S.table}>
            <thead><tr>
              <th style={{ ...S.th, width: 40 }}></th>
              <th style={S.th}>Müşteri</th>
              <th style={S.th}>Telefon</th>
              <th style={S.th}>Plaka</th>
              <th style={S.th}>Bakım</th>
              <th style={S.th}>Durum</th>
              <th style={S.th}>Mesaj</th>
            </tr></thead>
            <tbody>
              {due.map(d => (
                <tr key={d.key} style={{ opacity: d.hasPhone ? 1 : 0.55 }}>
                  <td style={S.td}><input type="checkbox" disabled={!d.hasPhone} checked={selected.has(d.key)} onChange={() => toggle(d.key)} /></td>
                  <td style={S.td}><strong>{d.customerName}</strong></td>
                  <td style={S.td}>{d.phone || <span style={{ color: '#d97706' }}>tanımsız</span>}</td>
                  <td style={S.td}>{d.plate}{d.brand ? ` • ${d.brand} ${d.model || ''}` : ''}</td>
                  <td style={S.td}>{d.maintenanceTypeName}</td>
                  <td style={S.td}>
                    <span style={{ color: d.status === 'OVERDUE' ? '#dc2626' : d.status === 'DUE_SOON' ? '#d97706' : '#64748b', fontWeight: d.status === 'OVERDUE' ? 600 : 400 }}>
                      {SMS_STATUS_LABEL[d.status] || d.status}
                    </span>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{dueText(d)}</div>
                  </td>
                  <td style={{ ...S.td, fontSize: 12, color: '#64748b', maxWidth: 320 }}><div style={{ whiteSpace: 'pre-wrap' }}>{d.message}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ============ SETTINGS PAGE ============
function SettingsPage({ user }: { user: User }) {
  const { addToast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', city: '', website: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    tenantApi.getMe()
      .then((t: any) => {
        setProfile(t);
        setForm({ name: t.name || '', phone: t.phone || '', email: t.email || '', address: t.address || '', city: t.city || '', website: t.website || '' });
      })
      .catch((e: any) => addToast(e.message || 'Firma bilgileri yüklenemedi', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const setField = (key: string, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const t = await tenantApi.updateMe(form);
      setProfile(t);
      setForm(prev => ({ ...prev, website: t.website || '' }));
      addToast('Firma bilgileri kaydedildi', 'success');
    } catch (e: any) {
      addToast(e.message || 'Kaydedilemedi', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); addToast('Link kopyalandı', 'success'); }
    catch { addToast('Link kopyalanamadı', 'error'); }
  };

  const slug = profile?.slug || '';
  const links = slug ? [
    { icon: '📅', title: 'Online Randevu Linki', desc: 'Müşterileriniz bu link üzerinden online randevu alabilir.', url: `${PORTAL_URL}/${slug}/appointment` },
    { icon: '🚗', title: 'Araç Sorgu Linki', desc: 'Müşterileriniz plaka girerek araç bakım geçmişini görüntüleyebilir.', url: `${PORTAL_URL}/${slug}` },
  ] : [];

  return (
    <div>
      <div style={S.header}><h1 style={S.pageTitle}>Ayarlar</h1></div>

      <div style={S.card}>
        <h3 style={{ marginBottom: 16, fontWeight: 600 }}>Firma Bilgileri</h3>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              <div style={S.formGroup}>
                <label style={S.label}>Firma Adı</label>
                <input style={{ ...S.input, marginBottom: 0 }} value={form.name} onChange={e => setField('name', e.target.value)} placeholder="Oto Servis Adı" />
              </div>
              <div style={S.formGroup}>
                <label style={S.label}>Telefon</label>
                <input style={{ ...S.input, marginBottom: 0 }} value={form.phone} onChange={e => setField('phone', e.target.value)} placeholder="0555 123 45 67" />
              </div>
              <div style={S.formGroup}>
                <label style={S.label}>E-posta</label>
                <input style={{ ...S.input, marginBottom: 0 }} value={form.email} onChange={e => setField('email', e.target.value)} placeholder="firma@email.com" />
              </div>
              <div style={S.formGroup}>
                <label style={S.label}>Şehir</label>
                <input style={{ ...S.input, marginBottom: 0 }} value={form.city} onChange={e => setField('city', e.target.value)} placeholder="İzmir" />
              </div>
              <div style={S.formGroup}>
                <label style={S.label}>Web Sitesi</label>
                <input style={{ ...S.input, marginBottom: 0 }} value={form.website} onChange={e => setField('website', e.target.value)} placeholder="www.siteniz.com" />
              </div>
              <div style={S.formGroup}>
                <label style={S.label}>Adres</label>
                <input style={{ ...S.input, marginBottom: 0 }} value={form.address} onChange={e => setField('address', e.target.value)} placeholder="Mahalle, sokak, no..." />
              </div>
            </div>
            <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button onClick={handleSave} disabled={saving} style={{ ...S.btnPrimary, width: 'auto', padding: '12px 28px', opacity: saving ? 0.7 : 1 }}>{saving ? 'Kaydediliyor...' : 'Kaydet'}</button>
              <span style={{ fontSize: 13, color: '#64748b' }}>Web sitesi adresiniz, müşteri portalındaki firma sayfanızda görünür.</span>
            </div>
          </>
        )}
      </div>

      <div style={S.card}>
        <h3 style={{ marginBottom: 6, fontWeight: 600 }}>Müşteri Linkleriniz</h3>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>Bu linkleri müşterilerinizle SMS, WhatsApp veya sosyal medya üzerinden paylaşabilirsiniz.</p>
        {loading ? <div style={S.empty}>Yükleniyor...</div> : links.length === 0 ? (
          <div style={S.empty}>Link oluşturulamadı — firma bilgileri yüklenemedi.</div>
        ) : links.map(l => (
          <div key={l.title} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{l.icon} {l.title}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>{l.desc}</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <code style={{ flex: '1 1 320px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px', fontSize: 13, wordBreak: 'break-all' }}>{l.url}</code>
              <button onClick={() => handleCopy(l.url)} style={S.btnSecondary}>📋 Kopyala</button>
              <a href={l.url} target="_blank" rel="noreferrer" style={{ ...S.btnSuccess, textDecoration: 'none', display: 'inline-block' }}>Aç ↗</a>
            </div>
          </div>
        ))}
      </div>

      <div style={S.card}>
        <h3 style={{ marginBottom: 16, fontWeight: 600 }}>Hesap Bilgileri</h3>
        <div style={{ display: 'grid', gap: 12 }}>
          <div><strong>E-posta:</strong> {user.email}</div>
          <div><strong>Ad Soyad:</strong> {user.firstName} {user.lastName}</div>
          <div><strong>Rol:</strong> {user.roles?.map((r: any) => r.name).join(', ') || 'Admin'}</div>
          {slug && <div><strong>Firma Kodu:</strong> {slug}</div>}
        </div>
      </div>
    </div>
  );
}

// ============ DOWNLOAD PAGE ============
function DownloadPage({ onBack }: { onBack: () => void }) {
  const isMobile = useIsMobile();
  return (
    <div style={{ minHeight: '100vh', background: '#ffffff' }}>
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: isMobile ? '12px 16px' : '16px 48px', maxWidth: 1280, margin: '0 auto', borderBottom: '1px solid #f1f5f9' }}>
        <img src="/logo.png" alt="OtoServis" style={{ height: isMobile ? 32 : 40, cursor: 'pointer' }} onClick={onBack} />
        <button onClick={onBack} style={{ padding: '9px 18px', background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>← Geri</button>
      </nav>
      <div style={{ maxWidth: 680, margin: '0 auto', padding: isMobile ? '40px 16px' : '80px 40px', textAlign: 'center' as const }}>
        <div style={{ display: 'inline-block', padding: '6px 16px', background: '#eff6ff', color: '#2563eb', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 24 }}>Desktop Uygulaması</div>
        <h1 style={{ fontSize: isMobile ? 30 : 44, fontWeight: 800, color: '#0f172a', marginBottom: 16, letterSpacing: -0.5 }}>OtoServis Desktop</h1>
        <p style={{ fontSize: isMobile ? 15 : 18, color: '#64748b', marginBottom: isMobile ? 28 : 48, lineHeight: 1.7 }}>Windows için masaüstü uygulamasını indirin.<br />Yönetici izni gerekmeden birkaç dakikada kurulur.</p>
        <div style={{ background: '#fafbfc', borderRadius: 20, padding: isMobile ? 20 : 40, marginBottom: 48, border: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 28 }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>🪟</div>
            <div style={{ textAlign: 'left' as const }}>
              <div style={{ color: '#0f172a', fontSize: 18, fontWeight: 700 }}>Windows 10/11 (64-bit)</div>
              <div style={{ color: '#94a3b8', fontSize: 13 }}>Installer (.exe) • ~82 MB</div>
            </div>
          </div>
          <a href="https://github.com/acaybak/otoservis/releases/latest/download/OtoServis-Setup.exe" download style={{ display: 'inline-block', padding: '16px 56px', background: '#2563eb', color: 'white', borderRadius: 10, fontSize: 17, fontWeight: 700, textDecoration: 'none', cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.3)' }}>İndir</a>
          <p style={{ color: '#94a3b8', fontSize: 12, marginTop: 16 }}>v0.1.2 • Otomatik güncelleme destekli</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, textAlign: 'center' as const }}>
          {[
            { icon: '🔑', title: 'Lisans Sistemi', desc: 'Aktivasyon anahtarı ile güvenli kullanım', color: '#2563eb' },
            { icon: '📡', title: 'Offline + Online', desc: 'İnternet olmadan da çalışır, bulut senkronizasyon', color: '#059669' },
            { icon: '🔧', title: 'Kolay Kurulum', desc: 'Yönetici izni gerektirmeyen hızlı kurulum', color: '#7c3aed' },
          ].map((f, i) => (
            <div key={i} style={{ background: '#fafbfc', borderRadius: 14, padding: 24, border: '1px solid #f1f5f9' }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: f.color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, marginBottom: 12, margin: '0 auto 12px' }}>{f.icon}</div>
              <h3 style={{ color: '#0f172a', fontSize: 14, fontWeight: 700, marginBottom: 4 }}>{f.title}</h3>
              <p style={{ color: '#94a3b8', fontSize: 12, margin: 0 }}>{f.desc}</p>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 40, background: '#fafbfc', borderRadius: 16, padding: 28, textAlign: 'left' as const, border: '1px solid #f1f5f9' }}>
          <h3 style={{ color: '#0f172a', fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Kurulum Adımları</h3>
          {['OtoServis Setup dosyasını indirin', 'Kurulum dosyasını çalıştırın', 'Sunucu adresini girin: https://otoservis-api-lsuv.onrender.com', 'Lisans anahtarınızı girin', 'Giriş yapın ve kullanmaya başlayın'].map((step, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#2563eb', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
              <span style={{ color: '#475569', fontSize: 14 }}>{step}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============ PRICING PAGE ============
function PricingPage({ onBack, onGetStarted }: { onBack: () => void; onGetStarted: () => void }) {
  const isMobile = useIsMobile();
  const plans = [
    {
      name: 'Başlangıç',
      price: '2.990',
      desc: 'Tek kişilik servisler için',
      features: ['1 kullanıcı', '100 müşteri kaydı', '200 araç kaydı', 'Temel raporlama', 'E-posta desteği'],
      popular: false,
    },
    {
      name: 'Profesyonel',
      price: '5.990',
      desc: 'Küçük-orta servisler için',
      features: ['3 kullanıcı', 'Sınırsız müşteri', 'Sınırsız araç', 'Gelişmiş raporlama', 'SMS bildirimleri', 'Öncelikli destek', 'Müşteri portalı'],
      popular: true,
    },
    {
      name: 'Kurumsal',
      price: '9.990',
      desc: 'Büyük servisler için',
      features: ['10 kullanıcı', 'Sınırsız her şey', 'Özel entegrasyonlar', 'API erişimi', 'Öncelikli destek 7/24', 'Özel raporlama', 'Çoklu şube desteği', 'Beyaz etiket seçeneği'],
      popular: false,
    },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#ffffff' }}>
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: isMobile ? '12px 16px' : '16px 48px', maxWidth: 1280, margin: '0 auto', borderBottom: '1px solid #f1f5f9' }}>
        <img src="/logo.png" alt="OtoServis" style={{ height: isMobile ? 32 : 40, cursor: 'pointer' }} onClick={onBack} />
        <button onClick={onBack} style={{ padding: '9px 18px', background: '#f8fafc', color: '#475569', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>← Geri</button>
      </nav>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: isMobile ? '40px 16px' : '80px 48px' }}>
        <div style={{ textAlign: 'center' as const, marginBottom: isMobile ? 40 : 64 }}>
          <div style={{ display: 'inline-block', padding: '6px 16px', background: '#eff6ff', color: '#2563eb', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 20 }}>Fiyatlandırma</div>
          <h1 style={{ fontSize: isMobile ? 30 : 48, fontWeight: 800, color: '#0f172a', marginBottom: 16, letterSpacing: -0.5 }}>İhtiyacınıza uygun plan</h1>
          <p style={{ fontSize: isMobile ? 15 : 18, color: '#64748b', maxWidth: 500, margin: '0 auto' }}>Tüm planlar 7 gün ücretsiz deneme içerir. Kredi kartı gerekmez.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24, alignItems: 'stretch' }}>
          {plans.map((plan, i) => (
            <div key={i} style={{
              background: plan.popular ? '#ffffff' : '#fafbfc',
              borderRadius: 20,
              padding: '36px 32px',
              border: plan.popular ? '2px solid #2563eb' : '1px solid #f1f5f9',
              position: 'relative' as const,
              display: 'flex',
              flexDirection: 'column' as const,
              boxShadow: plan.popular ? '0 8px 30px rgba(37,99,235,0.12)' : 'none',
            }}>
              {plan.popular && (
                <div style={{ position: 'absolute' as const, top: -13, left: '50%', transform: 'translateX(-50%)', background: '#2563eb', color: 'white', padding: '5px 18px', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>EN POPÜLER</div>
              )}
              <div style={{ marginBottom: 28 }}>
                <h3 style={{ color: '#0f172a', fontSize: 20, fontWeight: 700, marginBottom: 6 }}>{plan.name}</h3>
                <p style={{ color: '#94a3b8', fontSize: 14, marginBottom: 20 }}>{plan.desc}</p>
                <div>
                  <span style={{ fontSize: 16, color: '#64748b', verticalAlign: 'top' }}>₺</span>
                  <span style={{ fontSize: 48, fontWeight: 800, color: '#0f172a' }}>{plan.price}</span>
                  <span style={{ fontSize: 15, color: '#94a3b8' }}>/yıl</span>
                </div>
              </div>
              <div style={{ flex: 1, marginBottom: 28 }}>
                {plan.features.map((f, j) => (
                  <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>✓</div>
                    <span style={{ color: '#475569', fontSize: 14 }}>{f}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={onGetStarted}
                style={{
                  width: '100%',
                  padding: '14px 24px',
                  background: plan.popular ? '#2563eb' : '#f8fafc',
                  color: plan.popular ? 'white' : '#334155',
                  border: plan.popular ? 'none' : '1px solid #e2e8f0',
                  borderRadius: 10,
                  fontSize: 15,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: plan.popular ? '0 4px 14px rgba(37,99,235,0.3)' : 'none',
                }}
              >
                Ücretsiz Dene
              </button>
            </div>
          ))}
        </div>

        {/* FAQ */}
        <div style={{ marginTop: isMobile ? 48 : 80, textAlign: 'center' as const }}>
          <h2 style={{ fontSize: isMobile ? 24 : 28, fontWeight: 800, color: '#0f172a', marginBottom: 32 }}>Sıkça Sorulan Sorular</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, maxWidth: 800, margin: '0 auto', textAlign: 'left' as const }}>
            {[
              { q: 'Ücretsiz deneme süresi ne kadar?', a: 'Tüm planlar 7 gün ücretsiz deneme içerir. Kredi kartı gerekmez.' },
              { q: 'Yıllık ödeme zorunlu mu?', a: 'Hayır, aylık ödeme de yapabilirsiniz. Yıllık ödemede 2 ay bedava.' },
              { q: 'Paket değiştirebilir miyim?', a: 'Evet, istediğiniz zaman yükseltme veya düşürme yapabilirsiniz.' },
              { q: 'Verilerim güvende mi?', a: 'Tüm veriler 256-bit SSL ile şifrelenerek saklanır ve günlük yedekleme yapılır.' },
            ].map((faq, i) => (
              <div key={i} style={{ background: '#fafbfc', borderRadius: 14, padding: 24, border: '1px solid #f1f5f9' }}>
                <h4 style={{ color: '#0f172a', fontSize: 15, fontWeight: 700, marginBottom: 8, margin: '0 0 8px' }}>{faq.q}</h4>
                <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'center' as const, padding: '32px 20px', borderTop: '1px solid #f1f5f9', color: '#94a3b8', fontSize: 13 }}>
        © 2026 OtoServis. Tüm hakları saklıdır.
      </div>
    </div>
  );
}

// ============ LANDING PAGE ============
function LandingPage({ onGetStarted, onLogin }: { onGetStarted: () => void; onLogin: () => void }) {
  const isMobile = useIsMobile();
  const [showDownload, setShowDownload] = useState(false);
  const [showPricing, setShowPricing] = useState(false);

  if (showDownload) return <DownloadPage onBack={() => setShowDownload(false)} />;
  if (showPricing) return <PricingPage onBack={() => setShowPricing(false)} onGetStarted={onGetStarted} />;

  return (
    <div style={{ minHeight: '100vh', background: '#ffffff', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      {/* Nav */}
      <nav style={{ position: 'fixed' as const, top: 0, left: 0, right: 0, zIndex: 50, background: 'rgba(15,23,42,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' as const, gap: 8, padding: isMobile ? '10px 16px' : '12px 48px', maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo.png" alt="OtoServis" style={{ height: isMobile ? 28 : 34 }} />
            <span style={{ color: 'white', fontSize: isMobile ? 16 : 18, fontWeight: 800, letterSpacing: -0.3 }}>OtoServis</span>
          </div>
          <div style={{ display: 'flex', gap: isMobile ? 6 : 10, alignItems: 'center' }}>
            {!isMobile && (
              <>
                <button onClick={() => setShowPricing(true)} style={{ padding: '8px 16px', background: 'transparent', color: 'rgba(255,255,255,0.7)', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>Fiyatlar</button>
                <button onClick={() => setShowDownload(true)} style={{ padding: '8px 16px', background: 'transparent', color: 'rgba(255,255,255,0.7)', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>İndir</button>
              </>
            )}
            <button onClick={onLogin} style={{ padding: isMobile ? '7px 12px' : '8px 16px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6, fontSize: isMobile ? 13 : 14, fontWeight: 500, cursor: 'pointer' }}>Giriş</button>
            <button onClick={onGetStarted} style={{ padding: isMobile ? '7px 14px' : '8px 20px', background: '#2563eb', color: 'white', border: 'none', borderRadius: 6, fontSize: isMobile ? 13 : 14, fontWeight: 700, cursor: 'pointer' }}>Ücretsiz Dene</button>
          </div>
        </div>
      </nav>

      {/* Hero - Dark automotive theme */}
      <div style={{ background: 'linear-gradient(165deg, #0f172a 0%, #1e293b 40%, #0f172a 100%)', paddingTop: isMobile ? 80 : 100, paddingBottom: isMobile ? 60 : 100, position: 'relative' as const, overflow: 'hidden' }}>
        {/* Subtle grid pattern */}
        <div style={{ position: 'absolute' as const, inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)', backgroundSize: '32px 32px', pointerEvents: 'none' as const }} />
        <div style={{ maxWidth: 1000, margin: '0 auto', padding: isMobile ? '40px 20px' : '60px 48px', textAlign: 'center' as const, position: 'relative' as const, zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 18px', background: 'rgba(37,99,235,0.15)', border: '1px solid rgba(37,99,235,0.3)', color: '#60a5fa', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 28 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} /> Türkiye'nin Oto Servis Yazılımı
          </div>
          <h1 style={{ fontSize: isMobile ? 32 : 56, fontWeight: 800, color: 'white', lineHeight: 1.15, marginBottom: 24, letterSpacing: -0.5 }}>
            Servisinizi <span style={{ background: 'linear-gradient(135deg, #3b82f6, #60a5fa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Profesyonelce</span><br />Yönetin
          </h1>
          <p style={{ fontSize: isMobile ? 16 : 19, color: 'rgba(255,255,255,0.6)', maxWidth: 600, margin: '0 auto 40px', lineHeight: 1.7 }}>Plaka yazın, müşteri bilgileri gelsin. Servis kaydı açın, stoktan parça ekleyin, cari hesapları takip edin. <strong style={{ color: 'rgba(255,255,255,0.85)' }}>Hepsi tek yerde.</strong></p>
          <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' as const, marginBottom: 48 }}>
            <button onClick={onGetStarted} style={{ padding: '15px 36px', background: '#2563eb', color: 'white', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 20px rgba(37,99,235,0.4)' }}>7 Gün Ücretsiz Başla →</button>
            <button onClick={onLogin} style={{ padding: '15px 36px', background: 'rgba(255,255,255,0.06)', color: 'white', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8, fontSize: 16, fontWeight: 600, cursor: 'pointer' }}>Demo İzle</button>
          </div>
          {/* Trust badges */}
          <div style={{ display: 'flex', gap: isMobile ? 16 : 32, justifyContent: 'center', flexWrap: 'wrap' as const, opacity: 0.5 }}>
            {['7 Gün Ücretsiz', 'Kredi Kartı Yok', 'Kurulum Yok', '7/24 Destek'].map((t, i) => (
              <span key={i} style={{ color: 'white', fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#22c55e' }}>✓</span>{t}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div style={{ background: '#f8fafc', padding: isMobile ? '48px 16px' : '72px 48px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div style={{ textAlign: 'center' as const, marginBottom: isMobile ? 32 : 48 }}>
            <h2 style={{ fontSize: isMobile ? 24 : 32, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>Servisiniz İçin Her Şey</h2>
            <p style={{ fontSize: 15, color: '#64748b', maxWidth: 450, margin: '0 auto' }}>Tek yazılımda tüm iş akışınızı yönetin</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
            {[
              { icon: '👥', title: 'Müşteri Yönetimi', desc: 'Müşteri bilgileri, araç geçmişi ve iletişim tek yerde. Plaka yazın, her şey gelsin.', color: '#2563eb' },
              { icon: '🔧', title: 'Servis Siparişleri', desc: 'İş emirleri, parça takibi ve işçilik yönetimi. Her servis kaydını detaylı takip edin.', color: '#7c3aed' },
              { icon: '📦', title: 'Stok Yönetimi', desc: 'Parça stoklarınızı takip edin, kar marjı belirleyin, otomatik satış fiyatı.', color: '#059669' },
              { icon: '💰', title: 'Ön Muhasebe', desc: 'Faturalar, ödemeler ve cari hesap takibi. Gelir-gider raporları.', color: '#d97706' },
              { icon: '🚗', title: 'Araç & Plaka Takibi', desc: 'Plaka bazlı hızlı arama, araç bilgileri ve servis geçmişi.', color: '#dc2626' },
              { icon: '📱', title: 'Desktop & Web', desc: 'Masaüstü uygulaması ile offline çalışın, web ile her yerden erişin.', color: '#0891b2' },
            ].map((f, i) => (
              <div key={i} style={{ background: 'white', borderRadius: 12, padding: '28px 24px', border: '1px solid #e2e8f0', transition: 'box-shadow 0.2s, transform 0.2s' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: f.color + '12', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, marginBottom: 14 }}>{f.icon}</div>
                <h3 style={{ color: '#0f172a', fontSize: 15, fontWeight: 700, marginBottom: 8 }}>{f.title}</h3>
                <p style={{ color: '#64748b', fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* What is OtoServis? */}
      <div style={{ background: '#f8fafc', borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9', padding: isMobile ? '48px 16px' : '80px 48px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' as const }}>
          <div style={{ display: 'inline-block', padding: '6px 16px', background: '#eff6ff', color: '#2563eb', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 20 }}>OtoServis Nedir?</div>
          <h2 style={{ fontSize: isMobile ? 26 : 38, fontWeight: 800, color: '#0f172a', marginBottom: 20, lineHeight: 1.3 }}>Oto Servisler İçin Tam Kapsamlı Yönetim Yazılımı</h2>
          <p style={{ fontSize: isMobile ? 15 : 17, color: '#475569', lineHeight: 1.8, maxWidth: 750, margin: '0 auto 24px' }}>
            OtoServis, araç servislerinin günlük iş akışlarını dijitalleştirmek için tasarlanmış bulut tabanlı bir yönetim platformudur.
            Müşteri kayıtlarından araç takibine, stok yönetiminden ön muhasebeye kadar tüm operasyonel süreçlerinizi tek bir yerden yönetin.
            Hem masaüstü uygulaması hem de web arayüzü ile her yerden erişim sağlayın.
          </p>
          <p style={{ fontSize: isMobile ? 15 : 17, color: '#475569', lineHeight: 1.8, maxWidth: 750, margin: '0 auto' }}>
            Plaka bazlı hızlı arama ile müşteri ve araç bilgilerine saniyeler içinde ulaşın. Servis kayıtlarını kolayca oluşturun,
            parça ve işçilik takibi yapın, cari hesapları yönetin ve detaylı raporlarla işletmenizin performansını analiz edin.
          </p>
        </div>
      </div>

      {/* How it works */}
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: isMobile ? '48px 16px' : '80px 48px' }}>
        <div style={{ textAlign: 'center' as const, marginBottom: isMobile ? 36 : 56 }}>
          <div style={{ display: 'inline-block', padding: '6px 16px', background: '#f0fdf4', color: '#16a34a', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 20 }}>Nasıl Çalışır?</div>
          <h2 style={{ fontSize: isMobile ? 26 : 36, fontWeight: 800, color: '#0f172a', marginBottom: 16 }}>Dakikalar İçinde Başlayın</h2>
          <p style={{ fontSize: isMobile ? 15 : 17, color: '#64748b', maxWidth: 500, margin: '0 auto' }}>3 kolay adımda servisinizi dijitalleştirin</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 32 }}>
          {[
            { step: '1', icon: '📝', title: 'Hesap Oluşturun', desc: '7 gün ücretsiz deneme için kaydolun. Kredi kartı gerekmez. Hesabınız anında aktif olur ve tüm özellikleri kullanabilirsiniz.' },
            { step: '2', icon: '🚀', title: 'Verilerinizi Girin', desc: 'Müşterilerinizi, araçları ve mevcut stok bilgilerinizi sisteme ekleyin. Plaka ile hızlı arama yaparak kayıtları kolayca oluşturun.' },
            { step: '3', icon: '✅', title: 'Yönetmeye Başlayın', desc: 'Servis kayıtları açın, parça ve işçilik ekleyin, stok takibi yapın, cari hesapları yönetin ve raporlarınızı inceleyin.' },
          ].map((s, i) => (
            <div key={i} style={{ textAlign: 'center' as const, padding: '24px 16px' }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, margin: '0 auto 16px', position: 'relative' as const }}>
                {s.icon}
                <div style={{ position: 'absolute' as const, top: -6, right: -6, width: 26, height: 26, borderRadius: '50%', background: '#2563eb', color: 'white', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.step}</div>
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>{s.title}</h3>
              <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.7 }}>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Who can use it */}
      <div style={{ background: '#0f172a', padding: isMobile ? '48px 16px' : '80px 48px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <div style={{ textAlign: 'center' as const, marginBottom: isMobile ? 36 : 56 }}>
            <div style={{ display: 'inline-block', padding: '6px 16px', background: 'rgba(37,99,235,0.2)', color: '#60a5fa', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 20 }}>Kimler Kullanabilir?</div>
            <h2 style={{ fontSize: isMobile ? 26 : 36, fontWeight: 800, color: 'white', marginBottom: 16 }}>Her Ölçekten Servis İçin Uygun</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
            {[
              { icon: '🔧', title: 'Oto Tamirhaneler', desc: 'Küçük ve büyük tamirhaneler için servis kaydı, parça takibi ve müşteri yönetimi.' },
              { icon: '🎨', title: 'Oto Boya & Kaporta', desc: 'Hasar kayıtları, boya işlemleri, sigorta takibi ve müşteri bilgilendirme.' },
              { icon: '🛞', title: 'Lastikçiler', desc: 'Lastik satışı, montaj kayıtları, stok takibi ve cari hesap yönetimi.' },
              { icon: '⚡', title: 'Oto Elektrikçiler', desc: 'Elektrik arıza kayıtları, parça kullanımı ve işçilik takibi.' },
              { icon: '🏎️', title: 'Detaylı Temizlik', desc: 'Yıkama kayıtları, paket satışları, randevu sistemi ve müşteri sadakati.' },
              { icon: '🚐', title: 'Çoklu Şube Servisler', desc: 'Merkezi yönetim, şube bazlı raporlama ve ortak stok/müşteri havuzu.' },
            ].map((item, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 14, padding: '24px 20px', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: 28, marginBottom: 12 }}>{item.icon}</div>
                <h3 style={{ color: 'white', fontSize: 16, fontWeight: 700, marginBottom: 8 }}>{item.title}</h3>
                <p style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detailed Features */}
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: isMobile ? '48px 16px' : '80px 48px' }}>
        <div style={{ textAlign: 'center' as const, marginBottom: isMobile ? 36 : 56 }}>
          <div style={{ display: 'inline-block', padding: '6px 16px', background: '#fef3c7', color: '#d97706', borderRadius: 20, fontSize: 13, fontWeight: 600, marginBottom: 20 }}>Özellikler</div>
          <h2 style={{ fontSize: isMobile ? 26 : 36, fontWeight: 800, color: '#0f172a', marginBottom: 16 }}>Tüm İhtiyaçlarınız Tek Platformda</h2>
          <p style={{ fontSize: isMobile ? 15 : 17, color: '#64748b', maxWidth: 550, margin: '0 auto' }}>İşletmenizin her yönünü yönetmek için güçlü araçlar</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          {[
            { icon: '👥', title: 'Müşteri Yönetimi', desc: 'Müşteri bilgilerini, iletişim detaylarını, araç geçmişini ve tüm etkileşimleri tek bir ekranda görüntüleyin. Cari hesap takibi ile borç-alacak durumlarını anlık olarak takip edin.', items: ['Müşteri kartı ve iletişim bilgileri', 'Araç sahiplik geçmişi', 'Cari hesap borç/alacak takibi', 'Telefon ve e-posta ile hızlı arama'] },
            { icon: '🔧', title: 'Servis Kayıtları & İş Emirleri', desc: 'Plaka bazlı hızlı arama ile araç bulun, servis kaydı oluşturun. Müşteri şikayeti, ön tanı, yapılan işler ve kullanılan parçalar detaylı şekilde kaydedilir.', items: ['Plaka ile hızlı araç/müşteri bulma', 'İş emri durum takibi (Alındı → Tamir → Test → Teslim)', 'Parça ve işçilik ekleme (stoktan seçim)', 'Yazdırılabilir servis fişi'] },
            { icon: '📦', title: 'Stok Yönetimi', desc: 'Ürün girişlerini yapın, kar marjı belirleyin ve satış fiyatını otomatik hesaplayın. Servis kaydına parça eklerken stoktan seçin, stok otomatik düşsün.', items: ['Ürün kartı (ad, kod, marka, alış/satış fiyatı)', 'Kar marjı (%) ile otomatik satış fiyatı hesaplama', 'Stok düşümü (servis kaydından parça eklenince otomatik)', 'Min. stok uyarısı'] },
            { icon: '💰', title: 'Ön Muhasebe & Cari Hesaplar', desc: 'Gelir-gider kayıtları, faturalar, ödemeler ve cari hesap takibi. Hangi müşteriden ne kadar alacağınız var, anlık görün.', items: ['Cari hesap borç/alacak ekranı', 'Ödeme kayıtları (nakit, kart, havale)', 'Fatura oluşturma ve yönetimi', 'Günlük/haftalık/aylık gelir-gider raporu'] },
            { icon: '📅', title: 'Randevu Sistemi', desc: 'Müşterileriniz online randevu alabilsin. Teknisyen bazlı takvim yönetimi, çakışan randevu kontrolü ve durum takibi.', items: ['Online randevu oluşturma', 'Teknisyen bazlı zaman planlama', 'Randevu durum yönetimi (Bekliyor → Onaylandı → Tamamlandı)', 'Müşteri portalı üzerinden randevu görüntüleme'] },
            { icon: '📊', title: 'Raporlama & Dashboard', desc: 'Günlük ciro, en çok yapılan işler, stok durumu, müşteri istatistikleri ve daha fazlası. Anlık dashboard ile işletmenizin nabzını tutun.', items: ['Günlük ciro ve işlem sayısı', 'En çok kullanılan parçalar', 'Düşük stok uyarıları', 'Teknisyen performans raporu'] },
          ].map((f, i) => (
            <div key={i} style={{ background: '#fafbfc', borderRadius: 16, padding: '28px 24px', border: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>{f.icon}</div>
                <h3 style={{ color: '#0f172a', fontSize: 17, fontWeight: 700, margin: 0 }}>{f.title}</h3>
              </div>
              <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.7, marginBottom: 14 }}>{f.desc}</p>
              <div style={{ display: 'flex', flexDirection: 'column' as const, gap: 6 }}>
                {f.items.map((item, j) => (
                  <div key={j} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>✓</div>
                    <span style={{ color: '#475569', fontSize: 13 }}>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Why OtoServis */}
      <div style={{ background: '#f8fafc', borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9', padding: isMobile ? '48px 16px' : '80px 48px' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' as const }}>
          <h2 style={{ fontSize: isMobile ? 26 : 36, fontWeight: 800, color: '#0f172a', marginBottom: 40 }}>Neden OtoServis?</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24 }}>
            {[
              { icon: '⚡', title: 'Hızlı & Kolay', desc: 'Plaka yazın, müşteri ve araç bilgileri otomatik gelsin. Servis kaydı 30 saniyede oluşur.' },
              { icon: '☁️', title: 'Bulut Tabanlı', desc: 'Verileriniz güvenle bulutta saklanır. Her yerden, her cihazdan erişin.' },
              { icon: '🖥️', title: 'Desktop + Web', desc: 'Windows masaüstü uygulaması ve web arayüzü. Offline çalışabilme desteği.' },
              { icon: '🔒', title: 'Güvenli', desc: '256-bit SSL şifreleme, günlük yedekleme, çoklu kullanıcı yetkilendirme.' },
              { icon: '💸', title: 'Uygun Fiyat', desc: 'Aylık düşük maliyetle tüm servisinizi dijitalleştirin. 7 gün ücretsiz deneme.' },
              { icon: '🇹🇷', title: 'Türkçe Destek', desc: 'Tamamen Türkçe arayüz ve yerel destek ekibi. Sorunlarınıza hızlı çözüm.' },
            ].map((item, i) => (
              <div key={i} style={{ padding: '16px 12px' }}>
                <div style={{ fontSize: 32, marginBottom: 10 }}>{item.icon}</div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>{item.title}</h3>
                <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.6 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div style={{ background: '#f8fafc', borderTop: '1px solid #f1f5f9', borderBottom: '1px solid #f1f5f9', padding: isMobile ? '32px 16px' : '48px 48px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: isMobile ? 20 : 32, textAlign: 'center' as const }}>
          {[
            { val: '7', label: 'Gün Ücretsiz Deneme' },
            { val: '%99.9', label: 'Çalışma Süresi' },
            { val: '256-bit', label: 'SSL Şifreleme' },
            { val: '7/24', label: 'Destek' },
          ].map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#2563eb', marginBottom: 4 }}>{s.val}</div>
              <div style={{ fontSize: 14, color: '#64748b', fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA - Dark */}
      <div style={{ background: 'linear-gradient(165deg, #0f172a 0%, #1e293b 100%)', padding: isMobile ? '56px 16px' : '80px 48px', textAlign: 'center' as const }}>
        <h2 style={{ fontSize: isMobile ? 26 : 38, fontWeight: 800, color: 'white', marginBottom: 16 }}>Servisinizi Dijitalleştirin</h2>
        <p style={{ fontSize: isMobile ? 15 : 17, color: 'rgba(255,255,255,0.6)', marginBottom: 36, maxWidth: 500, margin: '0 auto 36px' }}>7 gün ücretsiz deneme. Kredi kartı gerekmez. Kurulum yok.</p>
        <button onClick={onGetStarted} style={{ padding: '16px 48px', background: '#2563eb', color: 'white', border: 'none', borderRadius: 8, fontSize: 17, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 20px rgba(37,99,235,0.4)' }}>Ücretsiz Hesap Oluştur →</button>
      </div>

      {/* Footer */}
      <div style={{ background: '#0f172a', textAlign: 'center' as const, padding: '28px 20px', color: 'rgba(255,255,255,0.4)', fontSize: 13 }}>
        © 2026 OtoServis. Tüm hakları saklıdır.
      </div>
    </div>
  );
}

// ============ ADMIN PANEL ============
// ============ PROFESSIONAL ADMIN PANEL ============
const AdminStyles = {
  container: { display: 'flex', minHeight: '100vh', background: '#f8fafc' } as React.CSSProperties,
  sidebar: { width: 260, background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)', color: 'white', position: 'fixed' as const, top: 0, bottom: 0, left: 0, display: 'flex', flexDirection: 'column' as const, zIndex: 100 } as React.CSSProperties,
  sidebarHeader: { padding: '24px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)' } as React.CSSProperties,
  sidebarLogo: { fontSize: 20, fontWeight: 800, color: 'white', marginBottom: 4 } as React.CSSProperties,
  sidebarSub: { fontSize: 12, color: '#94a3b8' } as React.CSSProperties,
  sidebarNav: { flex: 1, padding: '16px 12px' } as React.CSSProperties,
  navItem: (active: boolean) => ({ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 8, background: active ? '#2563eb' : 'transparent', color: active ? 'white' : '#94a3b8', fontSize: 14, fontWeight: active ? 600 : 500, cursor: 'pointer', marginBottom: 4, transition: 'all 0.2s', border: 'none', width: '100%', textAlign: 'left' as const }),
  main: { flex: 1, marginLeft: 260, padding: '24px 32px' } as React.CSSProperties,
  pageHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, gap: 12, flexWrap: 'wrap' as const } as React.CSSProperties,
  pageTitle: { fontSize: 24, fontWeight: 700, color: '#0f172a', margin: 0 } as React.CSSProperties,
  statCard: (color: string) => ({ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', borderLeft: `4px solid ${color}` } as React.CSSProperties),
  statLabel: { fontSize: 13, color: '#64748b', marginBottom: 4 } as React.CSSProperties,
  statValue: { fontSize: 'clamp(20px, 5vw, 28px)', fontWeight: 700, color: '#0f172a' } as React.CSSProperties,
  card: { background: 'white', borderRadius: 12, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 20 } as React.CSSProperties,
  table: { width: '100%', borderCollapse: 'collapse' as const, fontSize: 14 },
  th: { textAlign: 'left' as const, padding: '12px 16px', borderBottom: '2px solid #e2e8f0', color: '#64748b', fontWeight: 600, fontSize: 12, textTransform: 'uppercase' as const, letterSpacing: 0.5 },
  td: { padding: '14px 16px', borderBottom: '1px solid #f1f5f9', color: '#334155' } as React.CSSProperties,
  badge: (status: string) => {
    const colors: Record<string, { bg: string; text: string }> = {
      ACTIVE: { bg: '#dcfce7', text: '#16a34a' },
      AVAILABLE: { bg: '#dcfce7', text: '#16a34a' },
      COMPLETED: { bg: '#dcfce7', text: '#16a34a' },
      USED: { bg: '#fef3c7', text: '#ca8a04' },
      PENDING: { bg: '#fef3c7', text: '#ca8a04' },
      TRIAL: { bg: '#dbeafe', text: '#2563eb' },
      SUSPENDED: { bg: '#fee2e2', text: '#dc2626' },
      EXPIRED: { bg: '#fee2e2', text: '#dc2626' },
      CANCELLED: { bg: '#fee2e2', text: '#dc2626' },
      INACTIVE: { bg: '#fee2e2', text: '#dc2626' },
    };
    const c = colors[status] || { bg: '#f1f5f9', text: '#64748b' };
    return { display: 'inline-block', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: c.bg, color: c.text };
  },
  btnPrimary: { padding: '10px 20px', background: '#2563eb', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as React.CSSProperties,
  btnSuccess: { padding: '10px 20px', background: '#16a34a', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as React.CSSProperties,
  btnDanger: { padding: '8px 16px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' } as React.CSSProperties,
  btnSecondary: { padding: '10px 20px', background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' } as React.CSSProperties,
  input: { width: '100%', padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box' as const } as React.CSSProperties,
  select: { padding: '10px 14px', border: '1px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none' } as React.CSSProperties,
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 } as React.CSSProperties,
  modal: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 1000 },
  modalContent: { background: 'white', borderRadius: 16, padding: 32, width: 600, maxWidth: '90vw', maxHeight: '85vh', overflowY: 'auto' as const, boxShadow: '0 25px 50px rgba(0,0,0,0.25)' } as React.CSSProperties,
};

function AdminPanel({ onBack }: { onBack: () => void }) {
  const { addToast } = useToast();
  const [stats, setStats] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'customers' | 'vehicles' | 'orders' | 'users'>('overview');
  const [tenantData, setTenantData] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({ email: '', password: '', firstName: '', lastName: '' });
  const [addError, setAddError] = useState('');
  const [adminView, setAdminView] = useState<'dashboard' | 'tenants' | 'licenses'>('dashboard');
  const [licenseKeys, setLicenseKeys] = useState<any[]>([]);
  const [licenses, setLicenses] = useState<any[]>([]);
  const [showCreateKeys, setShowCreateKeys] = useState(false);
  const [keyForm, setKeyForm] = useState({ count: 5, planType: 'STANDARD', maxUsers: 3, duration: 365, note: '' });
  const [keysLoading, setKeysLoading] = useState(false);
  const isMobile = useIsMobile();
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [copiedLicenseKey, setCopiedLicenseKey] = useState('');

  useEffect(() => {
    Promise.all([adminApi.getStats(), adminApi.getTenants()])
      .then(([s, t]) => { setStats(s); setTenants(t); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const loadTenantData = async (tenantId: string, dataType: string) => {
    setDataLoading(true);
    try {
      const data = await adminApi.getTenantData(tenantId, dataType);
      setTenantData(data);
    } catch { setTenantData([]); }
    setDataLoading(false);
  };

  const handleStatusChange = async (id: string, status: string) => {
    await adminApi.updateTenantStatus(id, status);
    setTenants(tenants.map(t => t.id === id ? { ...t, status } : t));
    if (selectedTenant?.id === id) setSelectedTenant({ ...selectedTenant, status });
  };

  const handleViewDetail = async (id: string) => {
    const detail = await adminApi.getTenantDetail(id);
    setSelectedTenant(detail);
    setActiveTab('overview');
    setTenantData([]);
  };

  const handleCreateLicenseForTenant = async (tenantId: string) => {
    const planType = prompt('Plan tipi (STANDARD/PROFESSIONAL/ENTERPRISE):', 'STANDARD');
    if (!planType) return;
    
    const maxUsers = parseInt(prompt('Maksimum kullanıcı sayısı:', '3') || '3');
    const duration = parseInt(prompt('Süre (gün):', '365') || '365');

    try {
      await licenseApi.createForTenant(tenantId, planType, maxUsers, duration);
      addToast('Firma için lisans oluşturuldu!', 'success');
      loadLicenses();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || 'Lisans oluşturma hatası';
      addToast(msg, 'error');
    }
  };

  const handleCopyKey = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedLicenseKey(key);
      setTimeout(() => setCopiedLicenseKey(''), 2000);
    } catch { /* pano erişimi yoksa yoksay */ }
  };

  const handleTabChange = (tab: 'overview' | 'customers' | 'vehicles' | 'orders' | 'users') => {
    setActiveTab(tab);
    if (tab !== 'overview' && selectedTenant) {
      const typeMap: Record<string, string> = { customers: 'customers', vehicles: 'vehicles', orders: 'service-orders', users: 'users' };
      loadTenantData(selectedTenant.id, typeMap[tab]);
    }
  };

  const handleDelete = async (dataType: string, id: string) => {
    if (!confirm('Silmek istediğinize emin misiniz?')) return;
    await adminApi.deleteTenantData(selectedTenant.id, dataType, id);
    const typeMap: Record<string, string> = { customers: 'customers', vehicles: 'vehicles', orders: 'service-orders', users: 'users' };
    const tabKey = Object.entries(typeMap).find(([, v]) => v === dataType)?.[0] as any;
    if (tabKey) loadTenantData(selectedTenant.id, dataType);
  };

  const handleUpdate = async (dataType: string, id: string, data: any) => {
    await adminApi.updateTenantData(selectedTenant.id, dataType, id, data);
    setEditItem(null);
    const typeMap: Record<string, string> = { customers: 'customers', vehicles: 'vehicles', orders: 'service-orders', users: 'users' };
    const tabKey = Object.entries(typeMap).find(([, v]) => v === dataType)?.[0] as any;
    if (tabKey) loadTenantData(selectedTenant.id, dataType);
  };

  const handleAddUser = async () => {
    setAddError('');
    if (!newUser.email || !newUser.password || !newUser.firstName || !newUser.lastName) {
      setAddError('Tüm alanları doldurun.'); return;
    }
    if (!isPasswordValid(newUser.password)) {
      setAddError('Şifre en az 8 karakter olmalı ve büyük harf, küçük harf ile rakam içermelidir.'); return;
    }
    try {
      await adminApi.createTenantUser(selectedTenant.id, newUser);
      setShowAddUser(false);
      setNewUser({ email: '', password: '', firstName: '', lastName: '' });
      loadTenantData(selectedTenant.id, 'users');
    } catch (e: any) { setAddError(e.message); }
  };

  const loadLicenses = async () => {
    setKeysLoading(true);
    try {
      const [keys, lics] = await Promise.all([licenseApi.listKeys(), licenseApi.listLicenses()]);
      setLicenseKeys(keys);
      setLicenses(lics);
    } catch {}
    setKeysLoading(false);
  };

  const handleCreateKeys = async () => {
    try {
      await licenseApi.createKeys(keyForm.count, keyForm.planType, keyForm.maxUsers, keyForm.duration, keyForm.note || undefined);
      setShowCreateKeys(false);
      loadLicenses();
    } catch {}
  };

  if (loading) return <div style={{ ...AdminStyles.container, alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>Yükleniyor...</div>;

  return (
    <div style={AdminStyles.container}>
      {/* Mobil üst bar */}
      {isMobile && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 56, background: 'linear-gradient(90deg, #0f172a 0%, #1e293b 100%)', color: 'white', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', zIndex: 130 }}>
          <button onClick={() => setAdminMenuOpen(true)} aria-label="Menü" style={{ width: 40, height: 40, borderRadius: 10, border: 'none', background: 'rgba(255,255,255,0.12)', color: 'white', fontSize: 20, cursor: 'pointer' }}>☰</button>
          <span style={{ fontSize: 16, fontWeight: 700 }}>Süper Admin</span>
        </div>
      )}
      {/* Sidebar */}
      {(!isMobile || adminMenuOpen) && (
        <>
          {isMobile && <div onClick={() => setAdminMenuOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 125 }} />}
          <div style={{ ...AdminStyles.sidebar, zIndex: 130, boxShadow: isMobile ? '0 0 40px rgba(0,0,0,0.4)' : 'none' }}>
            <div style={AdminStyles.sidebarHeader}>
              <div style={AdminStyles.sidebarLogo}>OtoServis</div>
              <div style={AdminStyles.sidebarSub}>Süper Admin Paneli</div>
            </div>
            <div style={AdminStyles.sidebarNav}>
              <button style={AdminStyles.navItem(adminView === 'dashboard')} onClick={() => { setAdminView('dashboard'); setAdminMenuOpen(false); }}>
                <span>📊</span> Dashboard
              </button>
              <button style={AdminStyles.navItem(adminView === 'tenants')} onClick={() => { setAdminView('tenants'); setAdminMenuOpen(false); }}>
                <span>🏢</span> Servisler
              </button>
              <button style={AdminStyles.navItem(adminView === 'licenses')} onClick={() => { setAdminView('licenses'); loadLicenses(); setAdminMenuOpen(false); }}>
                <span>🔑</span> Lisanslar
              </button>
            </div>
            <div style={{ padding: '16px 12px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
              <button style={AdminStyles.navItem(false)} onClick={onBack}>
                <span>←</span> Panele Dön
              </button>
            </div>
          </div>
        </>
      )}

      {/* Main Content */}
      <div style={isMobile ? { ...AdminStyles.main, marginLeft: 0, padding: '72px 16px 24px' } : AdminStyles.main}>
        {/* Dashboard View */}
        {adminView === 'dashboard' && (
          <>
            <div style={AdminStyles.pageHeader}>
              <h1 style={AdminStyles.pageTitle}>Dashboard</h1>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 16, marginBottom: 24 }}>
              <div style={AdminStyles.statCard('#2563eb')}>
                <div style={AdminStyles.statLabel}>Toplam Servis</div>
                <div style={AdminStyles.statValue}>{stats?.tenantCount || 0}</div>
              </div>
              <div style={AdminStyles.statCard('#16a34a')}>
                <div style={AdminStyles.statLabel}>Aktif Servis</div>
                <div style={{ ...AdminStyles.statValue, color: '#16a34a' }}>{stats?.activeTenants || 0}</div>
              </div>
              <div style={AdminStyles.statCard('#8b5cf6')}>
                <div style={AdminStyles.statLabel}>Toplam Kullanıcı</div>
                <div style={AdminStyles.statValue}>{stats?.userCount || 0}</div>
              </div>
              <div style={AdminStyles.statCard('#f59e0b')}>
                <div style={AdminStyles.statLabel}>Toplam Müşteri</div>
                <div style={AdminStyles.statValue}>{stats?.customerCount || 0}</div>
              </div>
              <div style={AdminStyles.statCard('#ec4899')}>
                <div style={AdminStyles.statLabel}>Toplam Araç</div>
                <div style={AdminStyles.statValue}>{stats?.vehicleCount || 0}</div>
              </div>
              <div style={AdminStyles.statCard('#06b6d4')}>
                <div style={AdminStyles.statLabel}>Toplam Sipariş</div>
                <div style={AdminStyles.statValue}>{stats?.serviceOrderCount || 0}</div>
              </div>
            </div>
            <div style={AdminStyles.card}>
              <h3 style={{ margin: '0 0 16px', fontWeight: 600, color: '#0f172a' }}>Son Kayıtlı Servisler</h3>
              <table style={AdminStyles.table}>
                <thead>
                  <tr>
                    <th style={AdminStyles.th}>Firma</th>
                    <th style={AdminStyles.th}>Slug</th>
                    <th style={AdminStyles.th}>Durum</th>
                    <th style={AdminStyles.th}>Kayıt Tarihi</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.slice(0, 5).map(t => (
                    <tr key={t.id}>
                      <td style={AdminStyles.td}><strong>{t.name}</strong></td>
                      <td style={AdminStyles.td}>{t.slug}</td>
                      <td style={AdminStyles.td}><span style={AdminStyles.badge(t.status)}>{t.status}</span></td>
                      <td style={AdminStyles.td}>{new Date(t.createdAt).toLocaleDateString('tr-TR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Tenants View */}
        {adminView === 'tenants' && (
          <>
            <div style={AdminStyles.pageHeader}>
              <h1 style={AdminStyles.pageTitle}>Servisler</h1>
            </div>
            <div style={AdminStyles.card}>
              <table style={AdminStyles.table}>
                <thead>
                  <tr>
                    <th style={AdminStyles.th}>Firma</th>
                    <th style={AdminStyles.th}>İletişim</th>
                    <th style={AdminStyles.th}>Slug</th>
                    <th style={AdminStyles.th}>Portal Linkleri</th>
                    <th style={AdminStyles.th}>Durum</th>
                    <th style={AdminStyles.th}>Kullanıcı</th>
                    <th style={AdminStyles.th}>Müşteri</th>
                    <th style={AdminStyles.th}>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map(t => (
                    <tr key={t.id}>
                      <td style={AdminStyles.td}><strong>{t.name}</strong></td>
                      <td style={AdminStyles.td}>
                        <div style={{ fontSize: 13 }}>
                          {t.phone && <div>📞 {t.phone}</div>}
                          {t.email && <div>✉️ {t.email}</div>}
                          {!t.phone && !t.email && <span style={{ color: '#94a3b8' }}>-</span>}
                        </div>
                      </td>
                      <td style={AdminStyles.td}><code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>{t.slug}</code></td>
                      <td style={AdminStyles.td}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          <a href={`https://portal.otoservisapp.com/${t.slug}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: '#2563eb', textDecoration: 'none' }} title="Portal Ana Sayfa">🏠 Portal</a>
                          <a href={`https://portal.otoservisapp.com/${t.slug}/appointment`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: '#2563eb', textDecoration: 'none' }} title="Randevu Linki">📅 Randevu</a>
                        </div>
                      </td>
                      <td style={AdminStyles.td}>
                        <select value={t.status} onChange={e => handleStatusChange(t.id, e.target.value)} style={{ ...AdminStyles.select, padding: '6px 10px', fontSize: 12 }}>
                          <option value="ACTIVE">Aktif</option>
                          <option value="SUSPENDED">Askıya Al</option>
                          <option value="TRIAL">Deneme</option>
                        </select>
                      </td>
                      <td style={AdminStyles.td}>{t.stats.userCount}</td>
                      <td style={AdminStyles.td}>{t.stats.customerCount}</td>
                      <td style={AdminStyles.td}>{t.stats.vehicleCount}</td>
                      <td style={AdminStyles.td}>{t.stats.serviceOrderCount}</td>
                      <td style={AdminStyles.td}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button style={AdminStyles.btnPrimary} onClick={() => handleViewDetail(t.id)}>Yönet</button>
                          <button style={{ ...AdminStyles.btnSuccess, fontSize: 11, padding: '6px 10px' }} onClick={() => handleCreateLicenseForTenant(t.id)}>🔑 Lisans Ver</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Licenses View */}
        {adminView === 'licenses' && (
          <>
            <div style={AdminStyles.pageHeader}>
              <h1 style={AdminStyles.pageTitle}>Lisans Yönetimi</h1>
              <button style={AdminStyles.btnSuccess} onClick={() => setShowCreateKeys(true)}>+ Yeni Anahtar Oluştur</button>
            </div>
            <div style={{ ...AdminStyles.card, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <h4 style={{ margin: '0 0 8px', fontWeight: 700, color: '#1e40af', fontSize: 15 }}>Lisans Nasıl Verilir?</h4>
              <ol style={{ margin: 0, paddingLeft: 20, color: '#1e3a8a', fontSize: 13, lineHeight: 1.8 }}>
                <li>Aşağıdan <strong>yeni anahtar oluşturun</strong> (plan, kullanıcı sayısı ve süre seçin).</li>
                <li>Oluşan anahtarı <strong>kopyalayıp müşteriye gönderin</strong> (WhatsApp / e-posta).</li>
                <li>Müşteri, masaüstü programında <strong>Ayarlar → Lisans Durumu</strong> bölümünden anahtarı girip etkinleştirir.</li>
                <li>Süre dolunca aynı şekilde <strong>yeni anahtar</strong> gönderin; mevcut bitiş tarihinden itibaren uzatılır.</li>
              </ol>
            </div>
            {/* Lisans Uyarı Özeti */}
            {(() => {
              const expired = licenses.filter((l: any) => l.expiresAt && Math.ceil((new Date(l.expiresAt).getTime() - Date.now()) / 86400000) <= 0);
              const expiringSoon = licenses.filter((l: any) => { const d = l.expiresAt ? Math.ceil((new Date(l.expiresAt).getTime() - Date.now()) / 86400000) : null; return d !== null && d > 0 && d <= 7; });
              const expiringWarning = licenses.filter((l: any) => { const d = l.expiresAt ? Math.ceil((new Date(l.expiresAt).getTime() - Date.now()) / 86400000) : null; return d !== null && d > 7 && d <= 30; });
              if (expired.length === 0 && expiringSoon.length === 0 && expiringWarning.length === 0) return null;
              return (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
                  {expired.length > 0 && (
                    <div style={{ ...AdminStyles.card, background: '#fef2f2', border: '2px solid #dc2626', padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#dc2626', fontSize: 15 }}>🚨 Süresi Dolmuş</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#dc2626' }}>{expired.length} lisans</div>
                      <div style={{ fontSize: 12, color: '#991b1b' }}>Acil uzatma gerekli!</div>
                    </div>
                  )}
                  {expiringSoon.length > 0 && (
                    <div style={{ ...AdminStyles.card, background: '#fff7ed', border: '2px solid #ea580c', padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#ea580c', fontSize: 15 }}>⚠️ 7 Gün İçinde Dolacak</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#ea580c' }}>{expiringSoon.length} lisans</div>
                      <div style={{ fontSize: 12, color: '#9a3412' }}>Yakında uzatma yapın</div>
                    </div>
                  )}
                  {expiringWarning.length > 0 && (
                    <div style={{ ...AdminStyles.card, background: '#fefce8', border: '2px solid #ca8a04', padding: '12px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#ca8a04', fontSize: 15 }}>📅 30 Gün İçinde Dolacak</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: '#ca8a04' }}>{expiringWarning.length} lisans</div>
                      <div style={{ fontSize: 12, color: '#854d0e' }}>Planlama yapın</div>
                    </div>
                  )}
                </div>
              );
            })()}
            {showCreateKeys && (
              <div style={{ ...AdminStyles.card, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <h4 style={{ margin: '0 0 16px', fontWeight: 600 }}>Yeni Lisans Anahtarı Oluştur</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                  <div><label style={AdminStyles.label}>Adet</label><input style={AdminStyles.input} type="number" value={keyForm.count} onChange={e => setKeyForm({ ...keyForm, count: parseInt(e.target.value) || 1 })} /></div>
                  <div><label style={AdminStyles.label}>Plan</label><select style={{ ...AdminStyles.select, width: '100%' }} value={keyForm.planType} onChange={e => setKeyForm({ ...keyForm, planType: e.target.value })}><option value="STANDARD">Standard</option><option value="PROFESSIONAL">Professional</option><option value="ENTERPRISE">Enterprise</option></select></div>
                  <div><label style={AdminStyles.label}>Max Kullanıcı</label><input style={AdminStyles.input} type="number" value={keyForm.maxUsers} onChange={e => setKeyForm({ ...keyForm, maxUsers: parseInt(e.target.value) || 1 })} /></div>
                  <div><label style={AdminStyles.label}>Süre (gün)</label><input style={AdminStyles.input} type="number" value={keyForm.duration} onChange={e => setKeyForm({ ...keyForm, duration: parseInt(e.target.value) || 365 })} /></div>
                </div>
                <div style={{ marginTop: 12 }}><label style={AdminStyles.label}>Not</label><input style={AdminStyles.input} placeholder="Opsiyonel not" value={keyForm.note} onChange={e => setKeyForm({ ...keyForm, note: e.target.value })} /></div>
                <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                  <button style={AdminStyles.btnPrimary} onClick={handleCreateKeys}>Oluştur</button>
                  <button style={AdminStyles.btnSecondary} onClick={() => setShowCreateKeys(false)}>İptal</button>
                </div>
              </div>
            )}
            <div style={AdminStyles.card}>
              <h3 style={{ margin: '0 0 16px', fontWeight: 600, color: '#0f172a' }}>Lisans Anahtarları</h3>
              {keysLoading ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Yükleniyor...</div> : (
                <table style={AdminStyles.table}>
                  <thead>
                    <tr>
                      <th style={AdminStyles.th}>Anahtar</th>
                      <th style={AdminStyles.th}>Plan</th>
                      <th style={AdminStyles.th}>Max User</th>
                      <th style={AdminStyles.th}>Süre</th>
                      <th style={AdminStyles.th}>Durum</th>
                      <th style={AdminStyles.th}>Firma</th>
                      <th style={AdminStyles.th}>Tarih</th>
                    </tr>
                  </thead>
                  <tbody>
                    {licenseKeys.map((k: any) => (
                      <tr key={k.id}>
                        <td style={{ ...AdminStyles.td, fontFamily: 'monospace', fontWeight: 700, letterSpacing: 1 }}>
                          {k.key}
                          <button onClick={() => handleCopyKey(k.key)} title="Anahtarı kopyala" style={{ marginLeft: 8, border: '1px solid #e2e8f0', background: copiedLicenseKey === k.key ? '#f0fdf4' : 'white', color: copiedLicenseKey === k.key ? '#16a34a' : '#475569', borderRadius: 6, padding: '2px 8px', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
                            {copiedLicenseKey === k.key ? '✓ Kopyalandı' : '📋'}
                          </button>
                        </td>
                        <td style={AdminStyles.td}>{k.planType}</td>
                        <td style={AdminStyles.td}>{k.maxUsers}</td>
                        <td style={AdminStyles.td}>{k.duration} gün</td>
                        <td style={AdminStyles.td}><span style={AdminStyles.badge(k.status)}>{k.status}</span></td>
                        <td style={AdminStyles.td}>{k.tenant?.name || '-'}</td>
                        <td style={AdminStyles.td}>{new Date(k.createdAt).toLocaleDateString('tr-TR')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div style={AdminStyles.card}>
              <h3 style={{ margin: '0 0 16px', fontWeight: 600, color: '#0f172a' }}>Aktif Lisanslar</h3>
              <table style={AdminStyles.table}>
                <thead>
                  <tr>
                    <th style={AdminStyles.th}>Firma</th>
                    <th style={AdminStyles.th}>Plan</th>
                    <th style={AdminStyles.th}>Durum</th>
                    <th style={AdminStyles.th}>Max User</th>
                    <th style={AdminStyles.th}>Aktivasyon</th>
                    <th style={AdminStyles.th}>Bitiş</th>
                    <th style={AdminStyles.th}>Kalan Gün</th>
                    <th style={AdminStyles.th}>İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {[...licenses].sort((a: any, b: any) => {
                    const dA = a.expiresAt ? Math.ceil((new Date(a.expiresAt).getTime() - Date.now()) / 86400000) : Infinity;
                    const dB = b.expiresAt ? Math.ceil((new Date(b.expiresAt).getTime() - Date.now()) / 86400000) : Infinity;
                    return dA - dB;
                  }).map((l: any) => {
                    const daysLeft = l.expiresAt ? Math.ceil((new Date(l.expiresAt).getTime() - Date.now()) / 86400000) : null;
                    const isExpiringSoon = daysLeft !== null && daysLeft <= 7;
                    const isExpiringWarning = daysLeft !== null && daysLeft > 7 && daysLeft <= 30;
                    const isExpired = daysLeft !== null && daysLeft <= 0;
                    const daysColor = isExpired ? '#dc2626' : isExpiringSoon ? '#ea580c' : isExpiringWarning ? '#ca8a04' : '#16a34a';
                    return (
                    <tr key={l.id} style={{ background: isExpiringSoon ? '#fef2f2' : isExpiringWarning ? '#fefce8' : 'transparent' }}>
                      <td style={AdminStyles.td}><strong>{l.tenant?.name || '-'}</strong></td>
                      <td style={AdminStyles.td}>{l.planType}</td>
                      <td style={AdminStyles.td}><span style={AdminStyles.badge(l.status)}>{l.status}</span></td>
                      <td style={AdminStyles.td}>{l.maxUsers}</td>
                      <td style={AdminStyles.td}>{l.activatedAt ? new Date(l.activatedAt).toLocaleDateString('tr-TR') : '-'}</td>
                      <td style={AdminStyles.td}>{l.expiresAt ? new Date(l.expiresAt).toLocaleDateString('tr-TR') : 'Süresiz'}</td>
                      <td style={{ ...AdminStyles.td, fontWeight: 700, color: daysColor, textAlign: 'center' }}>
                        {daysLeft === null ? '∞' : daysLeft <= 0 ? 'DOLMUŞ' : `${daysLeft} gün`}
                      </td>
                      <td style={AdminStyles.td}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <select value={l.status} onChange={async (e) => { await licenseApi.updateStatus(l.id, e.target.value); loadLicenses(); }} style={{ ...AdminStyles.select, padding: '6px 10px', fontSize: 12 }}>
                            <option value="ACTIVE">Aktif</option>
                            <option value="SUSPENDED">Askıya Al</option>
                            <option value="EXPIRED">Süresi Dolmuş</option>
                          </select>
                          <button style={{ ...AdminStyles.btnSuccess, fontSize: 11, padding: '6px 10px' }} onClick={async () => {
                            const days = parseInt(prompt('Kaç gün uzatmak istiyorsunuz?', '30') || '30');
                            if (days > 0) {
                              try {
                                await licenseApi.extend(l.id, days);
                                addToast(`Lisans ${days} gün uzatıldı!`, 'success');
                                loadLicenses();
                              } catch (err: any) {
                                addToast(err.message || 'Uzatma hatası', 'error');
                              }
                            }
                          }}>⏰ Uzat</button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Tenant Detail Modal */}
      {selectedTenant && (
        <div style={AdminStyles.modal} onClick={() => setSelectedTenant(null)}>
          <div style={{ ...AdminStyles.modalContent, width: 900 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{selectedTenant.name}</h2>
              <button style={AdminStyles.btnSecondary} onClick={() => setSelectedTenant(null)}>✕</button>
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid #e2e8f0', paddingBottom: 8, flexWrap: 'wrap' as const }}>
              <button style={{ ...AdminStyles.btnSecondary, background: activeTab === 'overview' ? '#2563eb' : 'transparent', color: activeTab === 'overview' ? 'white' : '#475569', border: 'none' }} onClick={() => handleTabChange('overview')}>Genel Bakış</button>
              <button style={{ ...AdminStyles.btnSecondary, background: activeTab === 'customers' ? '#2563eb' : 'transparent', color: activeTab === 'customers' ? 'white' : '#475569', border: 'none' }} onClick={() => handleTabChange('customers')}>Müşteriler</button>
              <button style={{ ...AdminStyles.btnSecondary, background: activeTab === 'vehicles' ? '#2563eb' : 'transparent', color: activeTab === 'vehicles' ? 'white' : '#475569', border: 'none' }} onClick={() => handleTabChange('vehicles')}>Araçlar</button>
              <button style={{ ...AdminStyles.btnSecondary, background: activeTab === 'orders' ? '#2563eb' : 'transparent', color: activeTab === 'orders' ? 'white' : '#475569', border: 'none' }} onClick={() => handleTabChange('orders')}>Siparişler</button>
              <button style={{ ...AdminStyles.btnSecondary, background: activeTab === 'users' ? '#2563eb' : 'transparent', color: activeTab === 'users' ? 'white' : '#475569', border: 'none' }} onClick={() => handleTabChange('users')}>Kullanıcılar</button>
            </div>

            {activeTab === 'overview' && (
              <div>
                {/* Contact Info Section */}
                <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: 16, marginBottom: 20 }}>
                  <h4 style={{ margin: '0 0 12px', color: '#0369a1', fontSize: 14 }}>📞 İletişim Bilgileri</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Telefon</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedTenant.phone || <span style={{ color: '#94a3b8', fontWeight: 400 }}>Belirtilmemiş</span>}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>E-posta</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedTenant.email || <span style={{ color: '#94a3b8', fontWeight: 400 }}>Belirtilmemiş</span>}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Web Sitesi</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedTenant.website || <span style={{ color: '#94a3b8', fontWeight: 400 }}>Belirtilmemiş</span>}</div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Adres</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedTenant.address || <span style={{ color: '#94a3b8', fontWeight: 400 }}>Belirtilmemiş</span>}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Şehir</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedTenant.city || <span style={{ color: '#94a3b8', fontWeight: 400 }}>Belirtilmemiş</span>}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Vergi No</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedTenant.taxNumber || <span style={{ color: '#94a3b8', fontWeight: 400 }}>Belirtilmemiş</span>}</div>
                    </div>
                  </div>
                </div>
                {/* Portal Linkleri */}
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: 16, marginBottom: 20 }}>
                  <h4 style={{ margin: '0 0 12px', color: '#15803d', fontSize: 14 }}>🔗 Portal Linkleri</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
                    <div style={{ background: 'white', borderRadius: 6, padding: 12, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>🏠 Portal Ana Sayfa</div>
                      <a href={`https://portal.otoservisapp.com/${selectedTenant.slug}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, color: '#2563eb', wordBreak: 'break-all', textDecoration: 'none' }}>
                        portal.otoservisapp.com/{selectedTenant.slug}
                      </a>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>Müşteriler araç bakım geçmişi sorgular</div>
                    </div>
                    <div style={{ background: 'white', borderRadius: 6, padding: 12, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6 }}>📅 Randevu Linki</div>
                      <a href={`https://portal.otoservisapp.com/${selectedTenant.slug}/appointment`} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, color: '#2563eb', wordBreak: 'break-all', textDecoration: 'none' }}>
                        portal.otoservisapp.com/{selectedTenant.slug}/appointment
                      </a>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>Müşteriler online randevu alır</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button onClick={() => { navigator.clipboard.writeText(`https://portal.otoservisapp.com/${selectedTenant.slug}/appointment`); addToast('Randevu linki kopyalandı!', 'success'); }} style={{ ...AdminStyles.btnSecondary, fontSize: 12, padding: '6px 12px' }}>📋 Randevu Linkini Kopyala</button>
                    <button onClick={() => { navigator.clipboard.writeText(`https://portal.otoservisapp.com/${selectedTenant.slug}`); addToast('Portal linki kopyalandı!', 'success'); }} style={{ ...AdminStyles.btnSecondary, fontSize: 12, padding: '6px 12px' }}>📋 Portal Linkini Kopyala</button>
                  </div>
                </div>
                {/* Lisans ve Deneme Bilgileri */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12, marginBottom: 20 }}>
                  {/* Lisans Bilgisi */}
                  <div style={{ background: selectedTenant.license ? '#f0fdf4' : '#fef2f2', border: `1px solid ${selectedTenant.license ? '#bbf7d0' : '#fecaca'}`, borderRadius: 8, padding: 16 }}>
                    <h4 style={{ margin: '0 0 12px', color: selectedTenant.license ? '#15803d' : '#dc2626', fontSize: 14 }}>
                      {selectedTenant.license ? '✅ Lisans Aktif' : '❌ Lisans Yok'}
                    </h4>
                    {selectedTenant.license ? (
                      <div style={{ display: 'grid', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>Plan:</span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{selectedTenant.license.planType}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>Durum:</span>
                          <span style={{ fontSize: 13, fontWeight: 600, color: selectedTenant.license.status === 'ACTIVE' ? '#16a34a' : '#dc2626' }}>{selectedTenant.license.status}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>Bitiş:</span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{selectedTenant.license.expiresAt ? new Date(selectedTenant.license.expiresAt).toLocaleDateString('tr-TR') : 'Süresiz'}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>Kalan Gün:</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: selectedTenant.license.daysLeft <= 0 ? '#dc2626' : selectedTenant.license.daysLeft <= 7 ? '#ea580c' : '#16a34a' }}>
                            {selectedTenant.license.daysLeft !== null ? (selectedTenant.license.daysLeft <= 0 ? 'DOLMUŞ' : `${selectedTenant.license.daysLeft} gün`) : '∞'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>Max Kullanıcı:</span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{selectedTenant.license.maxUsers}</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: '#991b1b', fontSize: 13 }}>Bu firmanın henüz lisansı yok. "Lisans Ver" butonunu kullanarak lisans oluşturun.</div>
                    )}
                  </div>
                  {/* Deneme Bilgisi */}
                  <div style={{ background: selectedTenant.trial ? (selectedTenant.trial.expired ? '#fef2f2' : '#fefce8') : '#f0fdf4', border: `1px solid ${selectedTenant.trial ? (selectedTenant.trial.expired ? '#fecaca' : '#fde68a') : '#bbf7d0'}`, borderRadius: 8, padding: 16 }}>
                    <h4 style={{ margin: '0 0 12px', color: selectedTenant.trial ? (selectedTenant.trial.expired ? '#dc2626' : '#ca8a04') : '#15803d', fontSize: 14 }}>
                      {selectedTenant.trial ? (selectedTenant.trial.expired ? '⚠️ Deneme Süresi Doldu' : '📅 Deneme Süreci') : '✅ Sınırsız Erişim'}
                    </h4>
                    {selectedTenant.trial ? (
                      <div style={{ display: 'grid', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>Bitiş:</span>
                          <span style={{ fontSize: 13, fontWeight: 600 }}>{new Date(selectedTenant.trial.endsAt).toLocaleDateString('tr-TR')}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ fontSize: 12, color: '#64748b' }}>Kalan Gün:</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: selectedTenant.trial.expired ? '#dc2626' : '#ca8a04' }}>
                            {selectedTenant.trial.daysLeft <= 0 ? 'DOLMUŞ' : `${selectedTenant.trial.daysLeft} gün`}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: '#15803d', fontSize: 13 }}>Admin hesabı — deneme süresi kısıtlaması yok, sınırsız erişim.</div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 20 }}>
                  <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}><strong>Slug:</strong> {selectedTenant.slug}</div>
                  <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}>
                    <strong>Durum:</strong>{' '}
                    <select value={selectedTenant.status} onChange={e => handleStatusChange(selectedTenant.id, e.target.value)} style={{ ...AdminStyles.select, padding: '4px 8px', fontSize: 13 }}>
                      <option value="ACTIVE">Aktif</option>
                      <option value="SUSPENDED">Askıya Al</option>
                      <option value="TRIAL">Deneme</option>
                    </select>
                  </div>
                  <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}><strong>Kayıt:</strong> {new Date(selectedTenant.createdAt).toLocaleDateString('tr-TR')}</div>
                  <div style={{ padding: 16, background: '#f8fafc', borderRadius: 8 }}><strong>ID:</strong> <span style={{ fontSize: 11, fontFamily: 'monospace' }}>{selectedTenant.id}</span></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                  <div style={AdminStyles.statCard('#8b5cf6')}><div style={AdminStyles.statLabel}>Kullanıcı</div><div style={{ ...AdminStyles.statValue, fontSize: 24 }}>{selectedTenant.stats?.userCount || 0}</div></div>
                  <div style={AdminStyles.statCard('#f59e0b')}><div style={AdminStyles.statLabel}>Müşteri</div><div style={{ ...AdminStyles.statValue, fontSize: 24 }}>{selectedTenant.stats?.customerCount || 0}</div></div>
                  <div style={AdminStyles.statCard('#ec4899')}><div style={AdminStyles.statLabel}>Araç</div><div style={{ ...AdminStyles.statValue, fontSize: 24 }}>{selectedTenant.stats?.vehicleCount || 0}</div></div>
                  <div style={AdminStyles.statCard('#06b6d4')}><div style={AdminStyles.statLabel}>Sipariş</div><div style={{ ...AdminStyles.statValue, fontSize: 24 }}>{selectedTenant.stats?.serviceOrderCount || 0}</div></div>
                </div>
              </div>
            )}

            {activeTab === 'customers' && (
              <div>
                {dataLoading ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Yükleniyor...</div> : tenantData.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Müşteri bulunamadı.</div> : (
                  <table style={AdminStyles.table}>
                    <thead><tr><th style={AdminStyles.th}>Ad Soyad</th><th style={AdminStyles.th}>Telefon</th><th style={AdminStyles.th}>E-posta</th><th style={AdminStyles.th}>Plaka</th><th style={AdminStyles.th}>İşlem</th></tr></thead>
                    <tbody>
                      {tenantData.map((c: any) => (
                        <tr key={c.id}>
                          <td style={AdminStyles.td}>{c.firstName} {c.lastName}</td>
                          <td style={AdminStyles.td}>{c.phone || '-'}</td>
                          <td style={AdminStyles.td}>{c.email || '-'}</td>
                          <td style={AdminStyles.td}>{c.licensePlate || '-'}</td>
                          <td style={AdminStyles.td}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button style={AdminStyles.btnSecondary} onClick={() => setEditItem({ ...c, _type: 'customers' })}>Düzenle</button>
                              <button style={AdminStyles.btnDanger} onClick={() => handleDelete('customers', c.id)}>Sil</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'vehicles' && (
              <div>
                {dataLoading ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Yükleniyor...</div> : tenantData.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Araç bulunamadı.</div> : (
                  <table style={AdminStyles.table}>
                    <thead><tr><th style={AdminStyles.th}>Plaka</th><th style={AdminStyles.th}>Marka</th><th style={AdminStyles.th}>Model</th><th style={AdminStyles.th}>Yıl</th><th style={AdminStyles.th}>İşlem</th></tr></thead>
                    <tbody>
                      {tenantData.map((v: any) => (
                        <tr key={v.id}>
                          <td style={AdminStyles.td}><strong>{v.licensePlate}</strong></td>
                          <td style={AdminStyles.td}>{v.brand || '-'}</td>
                          <td style={AdminStyles.td}>{v.model || '-'}</td>
                          <td style={AdminStyles.td}>{v.year || '-'}</td>
                          <td style={AdminStyles.td}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button style={AdminStyles.btnSecondary} onClick={() => setEditItem({ ...v, _type: 'vehicles' })}>Düzenle</button>
                              <button style={AdminStyles.btnDanger} onClick={() => handleDelete('vehicles', v.id)}>Sil</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div>
                {dataLoading ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Yükleniyor...</div> : tenantData.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Sipariş bulunamadı.</div> : (
                  <table style={AdminStyles.table}>
                    <thead><tr><th style={AdminStyles.th}>No</th><th style={AdminStyles.th}>Müşteri</th><th style={AdminStyles.th}>Araç</th><th style={AdminStyles.th}>Durum</th><th style={AdminStyles.th}>Tutar</th><th style={AdminStyles.th}>Tarih</th><th style={AdminStyles.th}>İşlem</th></tr></thead>
                    <tbody>
                      {tenantData.map((o: any) => (
                        <tr key={o.id}>
                          <td style={AdminStyles.td}><strong>#{o.orderNumber || o.id.slice(0, 6)}</strong></td>
                          <td style={AdminStyles.td}>{o.customer ? `${o.customer.firstName} ${o.customer.lastName}` : '-'}</td>
                          <td style={AdminStyles.td}>{o.vehicle?.licensePlate || '-'}</td>
                          <td style={AdminStyles.td}><span style={AdminStyles.badge(o.status)}>{o.status}</span></td>
                          <td style={AdminStyles.td}>{o.totalAmount ? `${o.totalAmount} ₺` : '-'}</td>
                          <td style={AdminStyles.td}>{new Date(o.createdAt).toLocaleDateString('tr-TR')}</td>
                          <td style={AdminStyles.td}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button style={AdminStyles.btnSecondary} onClick={() => setEditItem({ ...o, _type: 'service-orders' })}>Düzenle</button>
                              <button style={AdminStyles.btnDanger} onClick={() => handleDelete('service-orders', o.id)}>Sil</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'users' && (
              <div>
                <div style={{ marginBottom: 16 }}>
                  <button style={AdminStyles.btnSuccess} onClick={() => { setShowAddUser(true); setAddError(''); }}>+ Yeni Kullanıcı Ekle</button>
                </div>
                {showAddUser && (
                  <div style={{ background: '#f8fafc', borderRadius: 8, padding: 16, marginBottom: 16, border: '1px solid #e2e8f0' }}>
                    <h4 style={{ margin: '0 0 12px' }}>Yeni Kullanıcı</h4>
                    {addError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: 10, borderRadius: 6, marginBottom: 12, fontSize: 13 }}>{addError}</div>}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                      <input style={AdminStyles.input} placeholder="Ad" value={newUser.firstName} onChange={e => setNewUser({ ...newUser, firstName: e.target.value })} />
                      <input style={AdminStyles.input} placeholder="Soyad" value={newUser.lastName} onChange={e => setNewUser({ ...newUser, lastName: e.target.value })} />
                      <input style={AdminStyles.input} placeholder="E-posta" type="email" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} />
                      <input style={AdminStyles.input} placeholder="Şifre" type="password" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })} />
                    </div>
                    <PasswordChecklist password={newUser.password} compact />
                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                      <button style={AdminStyles.btnPrimary} onClick={handleAddUser}>Ekle</button>
                      <button style={AdminStyles.btnSecondary} onClick={() => setShowAddUser(false)}>İptal</button>
                    </div>
                  </div>
                )}
                {dataLoading ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Yükleniyor...</div> : tenantData.length === 0 ? <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>Kullanıcı bulunamadı.</div> : (
                  <table style={AdminStyles.table}>
                    <thead><tr><th style={AdminStyles.th}>Ad Soyad</th><th style={AdminStyles.th}>E-posta</th><th style={AdminStyles.th}>Telefon</th><th style={AdminStyles.th}>Durum</th><th style={AdminStyles.th}>Kayıt</th><th style={AdminStyles.th}>İşlem</th></tr></thead>
                    <tbody>
                      {tenantData.map((u: any) => (
                        <tr key={u.id}>
                          <td style={AdminStyles.td}>{u.firstName} {u.lastName}</td>
                          <td style={AdminStyles.td}>{u.email}</td>
                          <td style={AdminStyles.td}>{u.phone || <span style={{ color: '#94a3b8' }}>-</span>}</td>
                          <td style={AdminStyles.td}><span style={AdminStyles.badge(u.status)}>{u.status}</span></td>
                          <td style={AdminStyles.td}>{new Date(u.createdAt).toLocaleDateString('tr-TR')}</td>
                          <td style={AdminStyles.td}>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button style={{ ...AdminStyles.btnSecondary, fontSize: 11, padding: '4px 8px' }} onClick={async () => {
                                const newPwd = prompt(`${u.firstName} ${u.lastName} için yeni şifre belirleyin (min 6 karakter):`, '');
                                if (!newPwd || newPwd.length < 6) { addToast('Şifre en az 6 karakter olmalı!', 'error'); return; }
                                try {
                                  await adminApi.resetUserPassword(u.id, newPwd);
                                  addToast(`${u.email} için şifre sıfırlandı!`, 'success');
                                } catch { addToast('Şifre sıfırlama hatası', 'error'); }
                              }}>🔑 Şifre Sıfırla</button>
                              <button style={AdminStyles.btnSecondary} onClick={() => setEditItem({ ...u, _type: 'users' })}>Düzenle</button>
                              <button style={AdminStyles.btnDanger} onClick={() => handleDelete('users', u.id)}>Sil</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {editItem && (
              <EditRecordModal
                item={editItem}
                onSave={(data) => handleUpdate(editItem._type, editItem.id, data)}
                onClose={() => setEditItem(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============ EDIT RECORD MODAL ============
function EditRecordModal({ item, onSave, onClose }: { item: any; onSave: (data: any) => void; onClose: () => void }) {
  const [form, setForm] = useState<any>({});
  const type = item._type;

  const fieldMap: Record<string, { label: string; key: string; type?: string }[]> = {
    customers: [
      { label: 'Ad', key: 'firstName' },
      { label: 'Soyad', key: 'lastName' },
      { label: 'Telefon', key: 'phone' },
      { label: 'E-posta', key: 'email' },
      { label: 'Plaka', key: 'licensePlate' },
      { label: 'Adres', key: 'address' },
    ],
    vehicles: [
      { label: 'Plaka', key: 'licensePlate' },
      { label: 'Marka', key: 'brand' },
      { label: 'Model', key: 'model' },
      { label: 'Yıl', key: 'year' },
      { label: 'Renk', key: 'color' },
      { label: 'VIN', key: 'vin' },
    ],
    'service-orders': [
      { label: 'Durum', key: 'status' },
      { label: 'Toplam Tutar', key: 'totalAmount', type: 'number' },
      { label: 'İndirim', key: 'discount', type: 'number' },
      { label: 'KDV', key: 'tax', type: 'number' },
      { label: 'Notlar', key: 'notes' },
    ],
    users: [
      { label: 'Ad', key: 'firstName' },
      { label: 'Soyad', key: 'lastName' },
      { label: 'E-posta', key: 'email' },
      { label: 'Durum', key: 'status' },
    ],
  };

  const fields = fieldMap[type] || [];

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100 }} onClick={onClose}>
      <div style={{ ...S.modalContent, width: 450 }} onClick={e => e.stopPropagation()}>
        <div style={S.modalTitle}>Düzenle</div>
        {fields.map(f => (
          <div style={S.formGroup} key={f.key}>
            <label style={S.label}>{f.label}</label>
            {f.key === 'status' ? (
              <select style={S.select} value={form[f.key] ?? item[f.key] ?? ''} onChange={e => setForm({ ...form, [f.key]: e.target.value })}>
                {type === 'users' ? (
                  <><option value="ACTIVE">Aktif</option><option value="INACTIVE">Pasif</option></>
                ) : (
                  <><option value="PENDING">Bekliyor</option><option value="IN_PROGRESS">Devam Ediyor</option><option value="COMPLETED">Tamamlandı</option><option value="CANCELLED">İptal</option></>
                )}
              </select>
            ) : f.key === 'notes' || f.key === 'address' ? (
              <textarea style={{ ...S.input, minHeight: 60, resize: 'vertical' as const }} value={form[f.key] ?? item[f.key] ?? ''} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
            ) : (
              <input style={S.input} type={f.type || 'text'} value={form[f.key] ?? item[f.key] ?? ''} onChange={e => setForm({ ...form, [f.key]: e.target.value })} />
            )}
          </div>
        ))}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
          <button style={S.btnSecondary} onClick={onClose}>İptal</button>
          <button style={S.btnPrimary} onClick={() => onSave(form)}>Kaydet</button>
        </div>
      </div>
    </div>
  );
}

// ============ ADMIN LOGIN PAGE ============
function AdminLoginPage({ onLogin }: { onLogin: (email: string, password: string) => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(email, password);
      addToast('Admin girişi başarılı!', 'success');
    } catch (err: any) {
      const msg = err?.response?.data?.error?.message || err.message || 'Giriş başarısız';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
      <div style={{ background: 'white', borderRadius: 20, padding: 'clamp(32px, 6vw, 48px)', width: '100%', maxWidth: 440, boxShadow: '0 24px 64px rgba(0,0,0,0.4)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Admin Panel</h1>
          <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>Sistem yönetimi için giriş yapın</p>
        </div>

        {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 10, marginBottom: 16, fontSize: 14, border: '1px solid #fecaca' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>E-posta</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="admin@example.com"
              style={{ width: '100%', padding: '12px 16px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Şifre</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••"
              style={{ width: '100%', padding: '12px 16px', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <button type="submit" disabled={loading}
            style={{ width: '100%', padding: '14px 24px', background: loading ? '#94a3b8' : '#2563eb', color: 'white', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? 'Giriş yapılıyor...' : '🔓 Giriş Yap'}
          </button>
        </form>

        <div style={{ marginTop: 24, padding: 16, background: '#f1f5f9', borderRadius: 10, fontSize: 13, color: '#64748b' }}>
          <strong style={{ color: '#0f172a' }}>ℹ️ Not:</strong> Bu panel sadece yetkili yöneticiler içindir.
        </div>
      </div>
    </div>
  );
}

// ============ MAIN APP ============
export function App() {
  return (
    <ToastProvider>
      <AppInner />
    </ToastProvider>
  );
}

function AppInner() {
  const { user, loading, login, register, logout } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [showLanding, setShowLanding] = useState(true);
  const [showAdmin, setShowAdmin] = useState(false);

  // Sunucu uyandırma: sayfa/ekran açılışında API'ye sessiz ping atılır;
  // kullanıcı kayıt/giriş formunu doldururken sunucu arka planda uyanır.
  useEffect(() => { warmupApi(); }, [showLanding, isLogin]);

  // Panel açık kaldığı sürece 8 dakikada bir sessiz ping: Render ücretsiz sunucu
  // 15 dk hareketsizlikte uyuduğu için, açık bir sekme olması API'yi uyanık tutar.
  useEffect(() => {
    const t = window.setInterval(() => warmupApi(), 8 * 60 * 1000);
    return () => window.clearInterval(t);
  }, []);

  // Admin kullanıcı giriş yaptığında otomatik olarak admin panele yönlendir
  useEffect(() => {
    if (user && ADMIN_EMAILS.includes((user.email || '').toLowerCase())) {
      setShowAdmin(true);
    }
  }, [user]);

  // Admin panel erişimi yalnızca yönetici e-postalarına açıktır
  const isAdminUser = !!user && ADMIN_EMAILS.includes((user.email || '').toLowerCase());

  // Admin panel - URL'den erişim: #admin veya /admin
  const isAdminUrl = window.location.hash === '#admin' || window.location.pathname === '/admin';
  
  // /admin URL'ine giriş yapılmamışsa, profesyonel admin giriş sayfası göster
  if (isAdminUrl && !user && !loading) {
    return <AdminLoginPage onLogin={login} />;
  }
  
  // Admin giriş yapmışsa ve admin yetkisi varsa, admin paneli göster
  if (isAdminUrl && user && isAdminUser) {
    return <AdminPanel onBack={() => { window.location.hash = ''; window.location.pathname = '/'; }} />;
  }
  
  // Admin URL'ine giriş yapmış ama admin yetkisi yoksa, ana sayfaya yönlendir
  if (isAdminUrl && user && !isAdminUser) {
    window.location.pathname = '/';
    return <div style={{ ...S.loginWrap, color: 'white' }}>Yönlendiriliyor...</div>;
  }

  // Admin panel - buton ile erişim
  if (showAdmin && user && isAdminUser) {
    return <AdminPanel onBack={() => setShowAdmin(false)} />;
  }

  if (loading) return <div style={{ ...S.loginWrap, color: 'white' }}>Yükleniyor...</div>;

  // Landing page
  if (showLanding && !user) {
    return (
      <LandingPage
        onGetStarted={() => { setIsLogin(false); setShowLanding(false); }}
        onLogin={() => { setIsLogin(true); setShowLanding(false); }}
      />
    );
  }

  if (!user) {
    return isLogin ? (
      <div>
        <LoginPage onLogin={login} onSwitch={() => setIsLogin(false)} />
        <div style={{ position: 'fixed', bottom: 20, right: 20 }}>
          <button onClick={() => setShowLanding(true)} style={{ ...S.btnSecondary, opacity: 0.7 }}>← Ana Sayfa</button>
        </div>
      </div>
    ) : (
      <div>
        <RegisterPage onRegister={register} onSwitch={() => setIsLogin(true)} />
        <div style={{ position: 'fixed', bottom: 20, right: 20 }}>
          <button onClick={() => setShowLanding(true)} style={{ ...S.btnSecondary, opacity: 0.7 }}>← Ana Sayfa</button>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Layout user={user} onLogout={logout} onAdmin={isAdminUser ? () => setShowAdmin(true) : undefined}>
        <Routes>
          <Route path="/" element={<DashboardPage tenantId={user.tenantId} />} />
          <Route path="/service-orders" element={<ServiceOrdersPage tenantId={user.tenantId} />} />
          <Route path="/service-orders/new" element={<NewServiceOrderPage tenantId={user.tenantId} />} />
          <Route path="/appointments" element={<AppointmentsPage tenantId={user.tenantId} />} />
          <Route path="/customers" element={<CustomersPage tenantId={user.tenantId} />} />
          <Route path="/vehicles" element={<VehiclesPage tenantId={user.tenantId} />} />
          <Route path="/vehicles/:id" element={<VehicleDetailPage tenantId={user.tenantId} />} />
          <Route path="/inventory" element={<InventoryPage tenantId={user.tenantId} />} />
          <Route path="/suppliers" element={<SuppliersPage tenantId={user.tenantId} />} />
          <Route path="/maintenance" element={<MaintenancePage tenantId={user.tenantId} />} />
                    <Route path="/maintenance-sms" element={<MaintenanceSmsPage tenantId={user.tenantId} />} />
          <Route path="/estimates" element={<QuotesPage tenantId={user.tenantId} />} />
          <Route path="/invoices" element={<InvoicesPage tenantId={user.tenantId} />} />
          <Route path="/receivables" element={<ReceivablesPage tenantId={user.tenantId} />} />
          <Route path="/financial" element={<FinancialPage tenantId={user.tenantId} />} />
          <Route path="/settings" element={<SettingsPage user={user} />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
