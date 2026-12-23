'use client';

import { useState, useEffect, useCallback, FormEvent } from 'react';
import {
  Users,
  ShieldCheck,
  Plus,
  Search,
  Edit,
  ClipboardList,
  Bell,
  X,
  CheckCircle2,
  RefreshCw,
  Mail,
  MessageSquare,
} from 'lucide-react';
import { AdminPageHeader, AdminToastContainer, useAdminToast } from '@/components/AdminUI';
import { adminFetch, extractApiError, getAdminUser } from '@/lib/adminAuth';

type RoleType = 'SUPER_ADMIN' | 'VENDEDOR' | 'ALMACEN' | 'CLIENTE';

interface ManagedUser {
  id: string;
  nombre_completo: string;
  tipo_documento: 'DNI' | 'RUC';
  num_documento: string;
  email: string;
  telefono: string | null;
  rol: RoleType;
  activo: boolean;
  createdAt: string;
  _count?: { orders: number };
}

interface AuditEntry {
  id: string;
  userId: string | null;
  userNombre: string;
  userRol: string;
  accion: string;
  modulo: string;
  entidadId: string | null;
  detalle: string;
  createdAt: string;
}

interface NotificationEntry {
  id: string;
  canal: string;
  tipo: string;
  destinatario: string;
  asunto: string;
  mensaje: string;
  estadoEnvio: string;
  createdAt: string;
}

const ROLE_BADGE: Record<string, string> = {
  SUPER_ADMIN: 'bg-blue-600 text-white border-blue-600',
  VENDEDOR: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  ALMACEN: 'bg-amber-100 text-amber-800 border-amber-200',
  CLIENTE: 'bg-slate-100 text-slate-700 border-slate-200',
};

const MODULE_DOT: Record<string, string> = {
  USUARIOS: 'bg-blue-600',
  PRODUCTOS: 'bg-amber-500',
  PEDIDOS: 'bg-emerald-500',
  COMPROBANTES: 'bg-indigo-500',
  RECLAMOS: 'bg-rose-500',
};

export default function AdminUsuariosAuditoriaPage() {
  const [activeTab, setActiveTab] = useState<'USUARIOS' | 'AUDITORIA' | 'ALERTAS'>('USUARIOS');
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('TODOS');
  const [moduleFilter, setModuleFilter] = useState<string>('TODOS');

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [currentAdminId, setCurrentAdminId] = useState<string>('');

  const [form, setForm] = useState({
    nombre_completo: '',
    tipo_documento: 'DNI' as 'DNI' | 'RUC',
    num_documento: '',
    email: '',
    telefono: '',
    password: '',
    rol: 'VENDEDOR' as RoleType,
    activo: true,
  });

  const { toasts, showToast, dismissToast } = useAdminToast();

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, auditRes, notifRes] = await Promise.all([
        adminFetch('/api/admin/users'),
        adminFetch('/api/admin/audit?limit=80'),
        adminFetch('/api/admin/notifications?limit=60'),
      ]);

      if (usersRes.ok) {
        const d = await usersRes.json();
        if (d.success) setUsers(d.data || []);
      } else if (usersRes.status !== 401) {
        showToast(await extractApiError(usersRes, 'No se pudieron cargar los usuarios'), 'error');
      }

      if (auditRes.ok) {
        const d = await auditRes.json();
        if (d.success) setAuditLogs(d.data || []);
      }

      if (notifRes.ok) {
        const d = await notifRes.json();
        if (d.success) setNotifications(d.data || []);
      }
    } catch {
      showToast('Error de conexión al cargar usuarios y auditoría.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    setCurrentAdminId(getAdminUser()?.id || '');
    cargarDatos();
  }, [cargarDatos]);

  const abrirCrear = () => {
    setEditingUser(null);
    setForm({
      nombre_completo: '',
      tipo_documento: 'DNI',
      num_documento: '',
      email: '',
      telefono: '',
      password: '',
      rol: 'VENDEDOR',
      activo: true,
    });
    setShowModal(true);
  };

  const abrirEditar = (u: ManagedUser) => {
    setEditingUser(u);
    setForm({
      nombre_completo: u.nombre_completo,
      tipo_documento: u.tipo_documento,
      num_documento: u.num_documento,
      email: u.email,
      telefono: u.telefono || '',
      password: '',
      rol: u.rol,
      activo: u.activo,
    });
    setShowModal(true);
  };

  const guardarUsuario = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingUser) {
        const res = await adminFetch(`/api/admin/users/${editingUser.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            nombre_completo: form.nombre_completo.trim(),
            tipo_documento: form.tipo_documento,
            num_documento: form.num_documento.trim(),
            telefono: form.telefono.trim() || null,
            rol: form.rol,
            activo: form.activo,
            ...(form.password.trim() ? { password: form.password.trim() } : {}),
          }),
        });

        if (res.ok) {
          showToast('Usuario actualizado correctamente.', 'success');
          setShowModal(false);
          cargarDatos();
        } else if (res.status !== 401) {
          showToast(await extractApiError(res, 'No se pudo actualizar el usuario'), 'error');
        }
      } else {
        const res = await adminFetch('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            nombre_completo: form.nombre_completo.trim(),
            tipo_documento: form.tipo_documento,
            num_documento: form.num_documento.trim(),
            email: form.email.trim(),
            telefono: form.telefono.trim() || null,
            password: form.password,
            rol: form.rol,
            activo: form.activo,
          }),
        });

        if (res.ok) {
          showToast('Usuario creado y registrado en auditoría.', 'success');
          setShowModal(false);
          cargarDatos();
        } else if (res.status !== 401) {
          showToast(await extractApiError(res, 'No se pudo crear el usuario'), 'error');
        }
      }
    } catch {
      showToast('Error de red al guardar usuario.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleEstadoUsuario = async (u: ManagedUser) => {
    if (u.id === currentAdminId) {
      showToast('No puedes desactivar tu propia sesión activa.', 'error');
      return;
    }

    setTogglingId(u.id);
    try {
      const res = await adminFetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ activo: !u.activo }),
      });

      if (res.ok) {
        setUsers((prev) =>
          prev.map((item) => (item.id === u.id ? { ...item, activo: !u.activo } : item))
        );
        showToast(
          !u.activo
            ? `Acceso habilitado para ${u.nombre_completo}.`
            : `Cuenta de ${u.nombre_completo} suspendida.`,
          'success'
        );
        const auditRes = await adminFetch('/api/admin/audit?limit=80');
        if (auditRes.ok) {
          const d = await auditRes.json();
          if (d.success) setAuditLogs(d.data || []);
        }
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo actualizar el estado'), 'error');
      }
    } catch {
      showToast('Error de red al actualizar estado.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const cambiarRolDirecto = async (u: ManagedUser, nuevoRol: RoleType) => {
    if (u.id === currentAdminId && nuevoRol !== 'SUPER_ADMIN') {
      showToast('No puedes quitarte el rol SUPER_ADMIN a ti mismo.', 'error');
      return;
    }

    try {
      const res = await adminFetch(`/api/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ rol: nuevoRol }),
      });

      if (res.ok) {
        setUsers((prev) =>
          prev.map((item) => (item.id === u.id ? { ...item, rol: nuevoRol } : item))
        );
        showToast(`Rol de ${u.nombre_completo} actualizado a ${nuevoRol}.`, 'success');
        const auditRes = await adminFetch('/api/admin/audit?limit=80');
        if (auditRes.ok) {
          const d = await auditRes.json();
          if (d.success) setAuditLogs(d.data || []);
        }
      } else if (res.status !== 401) {
        showToast(await extractApiError(res, 'No se pudo cambiar el rol'), 'error');
      }
    } catch {
      showToast('Error de red al cambiar el rol.', 'error');
    }
  };

  const staffCount = users.filter((u) => u.rol !== 'CLIENTE').length;
  const clientCount = users.filter((u) => u.rol === 'CLIENTE').length;
  const suspendedCount = users.filter((u) => !u.activo).length;

  const filteredUsers = users.filter((u) => {
    const matchRole =
      roleFilter === 'TODOS'
        ? true
        : roleFilter === 'PERSONAL'
          ? u.rol !== 'CLIENTE'
          : u.rol === roleFilter;
    const q = search.trim().toLowerCase();
    if (!q) return matchRole;
    return (
      matchRole &&
      (u.nombre_completo.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.num_documento.toLowerCase().includes(q))
    );
  });

  const filteredAudit = auditLogs.filter((log) =>
    moduleFilter === 'TODOS' ? true : log.modulo === moduleFilter
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="RBAC · Seguridad y Trazabilidad"
        title="Usuarios, Roles y Auditoría"
        description="Administra cuentas del equipo interno (Super Admin, Vendedores, Almacén), permisos y bitácora de acciones."
        actions={
          <>
            <button
              type="button"
              onClick={cargarDatos}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              Actualizar
            </button>
            <button
              type="button"
              onClick={abrirCrear}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-600/20 cursor-pointer"
            >
              <Plus size={16} />
              Nuevo Usuario
            </button>
          </>
        }
      />

      {/* Resumen KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Personal Interno
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">{staffCount}</p>
          <p className="text-xs text-blue-600 font-semibold mt-1">
            Super Admin · Vendedor · Almacén
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Clientes Tienda
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">{clientCount}</p>
          <p className="text-xs text-slate-500 mt-1">Cuentas registradas</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Eventos Auditados
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">{auditLogs.length}</p>
          <p className="text-xs text-emerald-600 font-semibold mt-1">Últimos movimientos</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Cuentas Suspendidas
          </p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1.5">{suspendedCount}</p>
          <p className="text-xs text-slate-500 mt-1">Sin acceso al sistema</p>
        </div>
      </div>

      {/* Pestañas */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('USUARIOS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'USUARIOS'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Users size={15} />
          Personal y Permisos ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('AUDITORIA')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'AUDITORIA'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ClipboardList size={15} />
          Registro de Auditoría ({auditLogs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ALERTAS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'ALERTAS'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Bell size={15} />
          Historial de Alertas ({notifications.length})
        </button>
      </div>

      {/* TAB 1: USUARIOS */}
      {activeTab === 'USUARIOS' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Buscar por nombre, correo o DNI/RUC..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { key: 'TODOS', label: `Todos (${users.length})` },
                { key: 'PERSONAL', label: `Equipo Interno (${staffCount})` },
                { key: 'SUPER_ADMIN', label: 'Super Admin' },
                { key: 'VENDEDOR', label: 'Vendedores' },
                { key: 'ALMACEN', label: 'Almacén' },
                { key: 'CLIENTE', label: `Clientes (${clientCount})` },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setRoleFilter(f.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    roleFilter === f.key
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Usuario</th>
                    <th className="px-5 py-3.5">Documento / Teléfono</th>
                    <th className="px-5 py-3.5">Rol</th>
                    <th className="px-5 py-3.5">Estado</th>
                    <th className="px-5 py-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                        Cargando usuarios...
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                        No se encontraron usuarios con esos criterios.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const initials = u.nombre_completo
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((n) => n[0]?.toUpperCase())
                        .join('');
                      const isSelf = u.id === currentAdminId;

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center shrink-0">
                                {initials || 'US'}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                                  {u.nombre_completo}
                                  {isSelf && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                      Tú
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-slate-500">{u.email}</p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5 text-xs text-slate-600">
                            <p className="font-semibold text-slate-800">
                              {u.tipo_documento}: {u.num_documento}
                            </p>
                            <p className="text-slate-500">
                              {u.telefono || 'Sin teléfono'} · {u._count?.orders || 0} pedidos
                            </p>
                          </td>

                          <td className="px-5 py-3.5">
                            <select
                              value={u.rol}
                              disabled={isSelf}
                              onChange={(e) => cambiarRolDirecto(u, e.target.value as RoleType)}
                              className={`text-xs font-extrabold rounded-full px-3 py-1 border outline-none cursor-pointer disabled:cursor-not-allowed ${
                                ROLE_BADGE[u.rol] || 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              <option value="SUPER_ADMIN" className="bg-white text-slate-900">
                                SUPER_ADMIN
                              </option>
                              <option value="VENDEDOR" className="bg-white text-slate-900">
                                VENDEDOR
                              </option>
                              <option value="ALMACEN" className="bg-white text-slate-900">
                                ALMACEN
                              </option>
                              <option value="CLIENTE" className="bg-white text-slate-900">
                                CLIENTE
                              </option>
                            </select>
                          </td>

                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              disabled={isSelf || togglingId === u.id}
                              onClick={() => toggleEstadoUsuario(u)}
                              title={
                                isSelf
                                  ? 'Sesión actual'
                                  : u.activo
                                    ? 'Suspender acceso'
                                    : 'Reactivar acceso'
                              }
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                u.activo ? 'bg-blue-600' : 'bg-slate-300'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                  u.activo ? 'translate-x-6' : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </td>

                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => abrirEditar(u)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                              <Edit size={13} /> Editar
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REGISTRO DE AUDITORÍA */}
      {activeTab === 'AUDITORIA' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <ShieldCheck size={18} className="text-blue-600" />
                Bitácora de Actividad Administrativa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Trazabilidad en tiempo real de cambios de stock, pedidos, comprobantes y usuarios.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {['TODOS', 'USUARIOS', 'PRODUCTOS', 'PEDIDOS', 'COMPROBANTES', 'RECLAMOS'].map(
                (mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => setModuleFilter(mod)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      moduleFilter === mod
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {mod}
                  </button>
                )
              )}
            </div>
          </div>

          {filteredAudit.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Aún no hay eventos registrados para este módulo.
            </div>
          ) : (
            <div className="relative pl-6 space-y-3 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {filteredAudit.map((log) => (
                <div
                  key={log.id}
                  className="relative bg-slate-50/80 hover:bg-slate-50 border border-slate-200/80 rounded-2xl p-4 transition-colors"
                >
                  <span
                    className={`absolute -left-[21px] top-5 w-3 h-3 rounded-full ring-4 ring-white ${
                      MODULE_DOT[log.modulo] || 'bg-slate-500'
                    }`}
                  />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{log.detalle}</p>
                    <span className="text-[11px] font-medium text-slate-500 shrink-0">
                      {new Date(log.createdAt).toLocaleString('es-PE', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                    <span className="font-bold text-slate-700">{log.userNombre}</span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {log.userRol}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700">
                      {log.modulo}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: HISTORIAL DE ALERTAS */}
      {activeTab === 'ALERTAS' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Bell size={18} className="text-indigo-600" />
              Registro de Notificaciones (WhatsApp y Correo)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comunicaciones disparadas al emitir comprobantes PDF, actualizar pedidos o responder reclamos.
            </p>
          </div>

          {notifications.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No hay notificaciones registradas todavía.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
              {notifications.map((n) => (
                <div key={n.id} className="p-4 flex items-start justify-between gap-4 bg-white">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        n.canal === 'WHATSAPP'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      {n.canal === 'WHATSAPP' ? <MessageSquare size={17} /> : <Mail size={17} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{n.asunto}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Destino: <span className="font-semibold text-slate-700">{n.destinatario}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                        n.estadoEnvio === 'ENVIADO_SMTP' || n.estadoEnvio === 'ENLACE_LISTO'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {n.estadoEnvio}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(n.createdAt).toLocaleString('es-PE', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL CREAR / EDITAR USUARIO */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingUser ? 'Editar Usuario y Permisos' : 'Registrar Nuevo Usuario'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-xl"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={guardarUsuario} className="overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  value={form.nombre_completo}
                  onChange={(e) => setForm({ ...form, nombre_completo: e.target.value })}
                  placeholder="Ej: Lucía Paredes"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Tipo Doc *
                  </label>
                  <select
                    value={form.tipo_documento}
                    onChange={(e) =>
                      setForm({ ...form, tipo_documento: e.target.value as 'DNI' | 'RUC' })
                    }
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50"
                  >
                    <option value="DNI">DNI</option>
                    <option value="RUC">RUC</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    N° Documento *
                  </label>
                  <input
                    type="text"
                    value={form.num_documento}
                    onChange={(e) => setForm({ ...form, num_documento: e.target.value })}
                    placeholder="72345678"
                    minLength={8}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    disabled={Boolean(editingUser)}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="usuario@repreguerra.com"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 disabled:opacity-60"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={form.telefono}
                    onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                    placeholder="998264982"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Rol en el Sistema *
                  </label>
                  <select
                    value={form.rol}
                    disabled={editingUser?.id === currentAdminId}
                    onChange={(e) => setForm({ ...form, rol: e.target.value as RoleType })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 bg-slate-50"
                  >
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    <option value="VENDEDOR">VENDEDOR</option>
                    <option value="ALMACEN">ALMACEN</option>
                    <option value="CLIENTE">CLIENTE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    {editingUser ? 'Nueva Contraseña (opcional)' : 'Contraseña *'}
                  </label>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingUser ? 'Dejar vacío para no cambiar' : 'Mínimo 6 caracteres'}
                    minLength={editingUser ? undefined : 6}
                    required={!editingUser}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 bg-slate-50 focus:bg-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.activo}
                  disabled={editingUser?.id === currentAdminId}
                  onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <span className="text-sm font-bold text-slate-800">
                  Cuenta habilitada para iniciar sesión
                </span>
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-xl cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  {saving ? 'Guardando...' : editingUser ? 'Guardar Cambios' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
