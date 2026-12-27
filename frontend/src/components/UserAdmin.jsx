import React, { useState, useEffect } from 'react';

const EyeIcon = ({ open }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {open ? (
      <>
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </>
    ) : (
      <>
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </>
    )}
  </svg>
);

/**
 * UserAdmin Component — Friendly Users & Access Workspace
 * Restricted to SUPER_ADMIN: accounts & permissions, audit footprints, and personal credentials.
 */
const UserAdmin = () => {
  const [users, setUsers] = useState([]);
  const [footprints, setFootprints] = useState([]);
  const [activeSubTab, setActiveSubTab] = useState('accounts'); // 'accounts' | 'footprints' | 'profile'
  const [loading, setLoading] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create user form states
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('USER');
  const [allowedWarehouse, setAllowedWarehouse] = useState(true);
  const [allowedSales, setAllowedSales] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Footprints filters
  const [filterAction, setFilterAction] = useState('ALL');
  const [searchLogs, setSearchLogs] = useState('');

  const currentUser = JSON.parse(localStorage.getItem('hims_user') || '{}');

  // Profile credentials
  const [profileName, setProfileName] = useState(currentUser.name || '');
  const [profileUsername, setProfileUsername] = useState(currentUser.username || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileConfirmPassword, setProfileConfirmPassword] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [showProfilePassword, setShowProfilePassword] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('hims_token');
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to fetch users');
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchFootprints = async () => {
    setLoadingLogs(true);
    try {
      const token = localStorage.getItem('hims_token');
      const res = await fetch('/api/footprints', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to fetch footprints');
      setFootprints(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchFootprints();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const allowedSections = [];
    if (allowedWarehouse) allowedSections.push('WAREHOUSE');
    if (allowedSales) allowedSections.push('SALES');

    if (role === 'USER' && allowedSections.length === 0) {
      setError('Assign at least one module (Warehouse or Sales) for a standard operator.');
      return;
    }

    setCreating(true);
    try {
      const token = localStorage.getItem('hims_token');
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          password,
          role,
          allowedSections: allowedSections.length > 0 ? allowedSections : ['WAREHOUSE', 'SALES']
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to create user');

      setSuccess(`Account created for "${name.trim()}".`);
      setName('');
      setUsername('');
      setPassword('');
      setRole('USER');
      setAllowedWarehouse(true);
      setAllowedSales(false);
      fetchUsers();
      fetchFootprints();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleUpdatePrivileges = async (userId, targetUserRole, targetWarehouseFlag, targetSalesFlag) => {
    setError('');
    setSuccess('');
    if (userId === currentUser.id) {
      setError('Super Admins cannot change their own privileges.');
      return;
    }

    const allowedSections = [];
    if (targetWarehouseFlag) allowedSections.push('WAREHOUSE');
    if (targetSalesFlag) allowedSections.push('SALES');

    if (allowedSections.length === 0) {
      setError('Each user must keep access to at least one module.');
      return;
    }

    try {
      const token = localStorage.getItem('hims_token');
      const res = await fetch(`/api/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          role: targetUserRole,
          allowedSections
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update privileges');

      setSuccess('User role and module access updated.');
      fetchUsers();
      fetchFootprints();
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('hims_token');
      const res = await fetch(`/api/users/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to delete user');

      setSuccess(`Deleted account "${deleteTarget.name}".`);
      setDeleteTarget(null);
      fetchUsers();
      fetchFootprints();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredFootprints = footprints.filter((fp) => {
    const matchesAction = filterAction === 'ALL' || fp.action_type === filterAction;
    const q = searchLogs.toLowerCase();
    const matchesSearch =
      !q ||
      (fp.user_name && fp.user_name.toLowerCase().includes(q)) ||
      (fp.username && fp.username.toLowerCase().includes(q)) ||
      (fp.details && fp.details.toLowerCase().includes(q)) ||
      (fp.action_type && fp.action_type.toLowerCase().includes(q));
    return matchesAction && matchesSearch;
  });

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!profileUsername.trim()) {
      setError('Username is required.');
      return;
    }
    if (profileUsername.trim().toLowerCase() === 'superadmin') {
      setError('Username cannot be the default "superadmin".');
      return;
    }
    if (profilePassword && profilePassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (profilePassword && profilePassword !== profileConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setProfileLoading(true);
    try {
      const token = localStorage.getItem('hims_token');
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: profileName.trim(),
          newUsername: profileUsername.trim(),
          newPassword: profilePassword
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update credentials.');

      setSuccess('Your credentials were updated. Refreshing session…');
      localStorage.setItem('hims_token', data.token);
      localStorage.setItem('hims_user', JSON.stringify(data.user));
      setProfilePassword('');
      setProfileConfirmPassword('');

      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (err) {
      setError(err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  return (
    <div className="ua-workspace">
      {/* Sub-navigation Card */}
      <div className="ua-tabs-bar">
        <div className="ua-tabs" role="tablist" aria-label="User administration sections">
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'accounts'}
            className={`rpk-btn-plain ua-tab ${activeSubTab === 'accounts' ? 'is-active' : ''}`}
            onClick={() => setActiveSubTab('accounts')}
          >
            <span>User Accounts</span>
            {users.length > 0 && <span className="tab-count">{users.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'footprints'}
            className={`rpk-btn-plain ua-tab ${activeSubTab === 'footprints' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveSubTab('footprints');
              fetchFootprints();
            }}
          >
            <span>Audit Footprints</span>
            {footprints.length > 0 && <span className="tab-count">{footprints.length}</span>}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'profile'}
            className={`rpk-btn-plain ua-tab ${activeSubTab === 'profile' ? 'is-active' : ''}`}
            onClick={() => setActiveSubTab('profile')}
          >
            <span>My Credentials</span>
          </button>
        </div>
      </div>

      {error && <div className="ua-feedback error" role="alert">{error}</div>}
      {success && <div className="ua-feedback success" role="status">{success}</div>}

      {/* Accounts Tab */}
      {activeSubTab === 'accounts' && (
        <div className="ua-grid">
          <section className="ua-card accent-top" aria-label="Register new operator">
            <div className="card-head">
              <h3>Add Operator Account</h3>
              <p>Create a login and choose which modules this staff member can access.</p>
            </div>
            <form onSubmit={handleCreateUser} className="ua-form">
              <div className="field-block">
                <label htmlFor="ua-name">Full Name</label>
                <input
                  id="ua-name"
                  type="text"
                  placeholder="e.g. Ama Mensah"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="field-block">
                <label htmlFor="ua-username">Username</label>
                <input
                  id="ua-username"
                  type="text"
                  placeholder="e.g. amensah"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoCapitalize="none"
                  required
                />
              </div>

              <div className="field-block">
                <label htmlFor="ua-password">Password</label>
                <div className="pw-wrap">
                  <input
                    id="ua-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="rpk-btn-plain pw-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>

              <div className="field-block">
                <label htmlFor="ua-role">Role</label>
                <select id="ua-role" value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="USER">User (Standard Operator)</option>
                  <option value="ADMIN">Admin (Supervisor)</option>
                  <option value="SUPER_ADMIN">Super Admin (Owner)</option>
                </select>
              </div>

              {role === 'USER' && (
                <div className="field-block">
                  <label>Allowed Modules</label>
                  <div className="module-checks">
                    <label className={`module-check ${allowedWarehouse ? 'is-on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={allowedWarehouse}
                        onChange={(e) => setAllowedWarehouse(e.target.checked)}
                      />
                      <div>
                        <strong>Warehouse</strong>
                        <span>Movements, transfers, assets</span>
                      </div>
                    </label>
                    <label className={`module-check ${allowedSales ? 'is-on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={allowedSales}
                        onChange={(e) => setAllowedSales(e.target.checked)}
                      />
                      <div>
                        <strong>Sales Terminal</strong>
                        <span>Customer orders &amp; reports</span>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              <button type="submit" disabled={creating} className="rpk-btn-plain btn-ua-submit">
                {creating ? 'Creating Account…' : 'Create User Account'}
              </button>
            </form>
          </section>

          <section className="ua-card" aria-label="Registered accounts">
            <div className="card-head">
              <h3>Registered Accounts</h3>
              <p>Adjust roles or toggle module access for standard operators.</p>
            </div>
            <div className="card-body-flush">
              {loading ? (
                <p className="state-note">Loading active accounts…</p>
              ) : users.length === 0 ? (
                <p className="state-note">No user accounts found.</p>
              ) : (
                <div className="table-wrap">
                  <table className="ua-table">
                    <thead>
                      <tr>
                        <th>Account</th>
                        <th>Role</th>
                        <th>Access</th>
                        <th style={{ textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => {
                        const sections = u.allowed_sections ? u.allowed_sections.split(',') : [];
                        const hasWh = sections.includes('WAREHOUSE');
                        const hasSales = sections.includes('SALES');
                        const isSelf = u.id === currentUser.id;
                        const initial = (u.name || u.username || 'U').charAt(0).toUpperCase();

                        return (
                          <tr key={u.id} className={isSelf ? 'is-self' : ''}>
                            <td>
                              <div className="user-cell">
                                <span className="avatar-chip">{initial}</span>
                                <div>
                                  <strong>
                                    {u.name}
                                    {isSelf && <span className="self-pill">You</span>}
                                  </strong>
                                  <span className="username-sub">@{u.username}</span>
                                </div>
                              </div>
                            </td>
                            <td>
                              <select
                                value={u.role}
                                onChange={(e) => handleUpdatePrivileges(u.id, e.target.value, hasWh, hasSales)}
                                disabled={isSelf}
                                className={`role-select is-${u.role.toLowerCase()}`}
                                aria-label={`Role for ${u.name}`}
                              >
                                <option value="USER">USER</option>
                                <option value="ADMIN">ADMIN</option>
                                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                              </select>
                            </td>
                            <td>
                              {u.role === 'USER' ? (
                                <div className="perm-toggles">
                                  <label className="perm-chip">
                                    <input
                                      type="checkbox"
                                      checked={hasWh}
                                      onChange={(e) => handleUpdatePrivileges(u.id, u.role, e.target.checked, hasSales)}
                                      disabled={isSelf}
                                    />
                                    <span>Warehouse</span>
                                  </label>
                                  <label className="perm-chip">
                                    <input
                                      type="checkbox"
                                      checked={hasSales}
                                      onChange={(e) => handleUpdatePrivileges(u.id, u.role, hasWh, e.target.checked)}
                                      disabled={isSelf}
                                    />
                                    <span>Sales</span>
                                  </label>
                                </div>
                              ) : (
                                <span className="full-access-pill">Full Access</span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className="rpk-btn-plain btn-del-user"
                                onClick={() => setDeleteTarget({ id: u.id, name: u.name })}
                                disabled={isSelf}
                                title={isSelf ? 'You cannot delete your own account' : 'Delete account'}
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Footprints Tab */}
      {activeSubTab === 'footprints' && (
        <section className="ua-card" aria-label="Audit footprints">
          <div className="logs-toolbar">
            <div>
              <h3>System Audit Footprints</h3>
              <p>Immutable log of sign-ins, stock actions, catalog updates, and privilege changes.</p>
            </div>
            <div className="logs-controls">
              <input
                type="text"
                placeholder="Search details or user…"
                value={searchLogs}
                onChange={(e) => setSearchLogs(e.target.value)}
                className="logs-search"
              />
              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="logs-filter"
              >
                <option value="ALL">All Actions</option>
                <option value="LOGIN">Logins</option>
                <option value="LOGOUT">Logouts</option>
                <option value="CREATE_PRODUCT">Product Creation</option>
                <option value="STOCK_MOVEMENT">Stock Movement</option>
                <option value="STOCK_TRANSFER">Stock Transfer</option>
                <option value="BULK_IMPORT_MOVEMENTS">Bulk Movements</option>
                <option value="ROLE_CHANGE">Permission Updates</option>
                <option value="CREATE_USER">User Created</option>
                <option value="DELETE_USER">User Deleted</option>
              </select>
              <button type="button" onClick={fetchFootprints} className="rpk-btn-plain btn-refresh">
                Refresh
              </button>
            </div>
          </div>

          <div className="card-body-flush">
            {loadingLogs ? (
              <p className="state-note">Loading audit footprints…</p>
            ) : filteredFootprints.length === 0 ? (
              <p className="state-note">No footprint records match your filters.</p>
            ) : (
              <div className="table-wrap logs-scroll">
                <table className="ua-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Operator</th>
                      <th>Action</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFootprints.map((fp) => (
                      <tr key={fp.id}>
                        <td className="time-col">{new Date(fp.timestamp).toLocaleString()}</td>
                        <td>
                          <strong>{fp.user_name}</strong>{' '}
                          <span className="username-inline">@{fp.username}</span>
                        </td>
                        <td>
                          <span className={`action-badge badge-${String(fp.action_type || '').toLowerCase()}`}>
                            {fp.action_type}
                          </span>
                        </td>
                        <td className="details-col">{fp.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Profile Credentials Tab */}
      {activeSubTab === 'profile' && (
        <section className="ua-card accent-top profile-card" aria-label="Manage my credentials">
          <div className="card-head">
            <h3>My Credentials</h3>
            <p>Update your display name, username, or password. Leave password blank to keep it unchanged.</p>
          </div>
          <form onSubmit={handleUpdateProfile} className="ua-form">
            <div className="field-block">
              <label htmlFor="prof-name">Display Name</label>
              <input
                id="prof-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                required
                disabled={profileLoading}
              />
            </div>

            <div className="field-block">
              <label htmlFor="prof-user">Username</label>
              <input
                id="prof-user"
                type="text"
                value={profileUsername}
                onChange={(e) => setProfileUsername(e.target.value)}
                autoCapitalize="none"
                required
                disabled={profileLoading}
              />
            </div>

            <div className="field-block">
              <label htmlFor="prof-pw">New Password <span className="opt-tag">(optional)</span></label>
              <div className="pw-wrap">
                <input
                  id="prof-pw"
                  type={showProfilePassword ? 'text' : 'password'}
                  placeholder="At least 6 characters"
                  value={profilePassword}
                  onChange={(e) => setProfilePassword(e.target.value)}
                  disabled={profileLoading}
                />
                <button
                  type="button"
                  className="rpk-btn-plain pw-toggle"
                  onClick={() => setShowProfilePassword((prev) => !prev)}
                  aria-label={showProfilePassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon open={showProfilePassword} />
                </button>
              </div>
            </div>

            <div className="field-block">
              <label htmlFor="prof-pw2">Confirm New Password</label>
              <input
                id="prof-pw2"
                type={showProfilePassword ? 'text' : 'password'}
                placeholder="Repeat new password"
                value={profileConfirmPassword}
                onChange={(e) => setProfileConfirmPassword(e.target.value)}
                disabled={profileLoading}
              />
            </div>

            <button type="submit" disabled={profileLoading} className="rpk-btn-plain btn-ua-submit">
              {profileLoading ? 'Saving Changes…' : 'Save Credentials'}
            </button>
          </form>
        </section>
      )}

      {/* Custom Delete User Modal */}
      {deleteTarget && (
        <div className="ua-modal-overlay" onClick={() => !deleting && setDeleteTarget(null)}>
          <div className="ua-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="ua-del-title">
            <div className="ua-modal-head">
              <h3 id="ua-del-title">Remove User Account</h3>
              <button type="button" className="rpk-btn-plain modal-x" onClick={() => setDeleteTarget(null)} disabled={deleting} aria-label="Close">&times;</button>
            </div>
            <div className="ua-modal-body">
              <p>
                Permanently remove <strong>{deleteTarget.name}</strong>? They will lose access to HIMS immediately.
              </p>
            </div>
            <div className="ua-modal-foot">
              <button type="button" className="rpk-btn-plain btn-modal-cancel" onClick={() => setDeleteTarget(null)} disabled={deleting}>
                Cancel
              </button>
              <button type="button" className="rpk-btn-plain btn-modal-danger" onClick={confirmDeleteUser} disabled={deleting}>
                {deleting ? 'Removing…' : 'Remove Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .ua-workspace { display: flex; flex-direction: column; gap: 18px; width: 100%; min-width: 0; }

        .ua-tabs-bar {
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 12px;
          padding: 0 12px;
          box-shadow: var(--hw-shadow);
        }
        .ua-tabs { display: flex; gap: 4px; overflow-x: auto; }
        .ua-tab {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 13px 14px;
          font-size: 13px;
          font-weight: 600;
          color: var(--hw-steel);
          border-bottom: 2px solid transparent;
          white-space: nowrap;
        }
        .ua-tab:hover { color: var(--hw-charcoal); }
        .ua-tab.is-active { color: var(--rpk-accent-text); border-bottom-color: var(--rpk-berry); }
        .tab-count {
          font-size: 11px;
          padding: 1px 7px;
          border-radius: 999px;
          background: var(--hw-bg);
          color: var(--hw-steel);
        }
        .ua-tab.is-active .tab-count { background: var(--rpk-berry-soft); color: var(--rpk-berry); }
        :global(.dark-theme) .ua-tab.is-active .tab-count { color: #f48cb0; }

        .ua-feedback {
          padding: 11px 14px;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 500;
        }
        .ua-feedback.success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .ua-feedback.error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
        :global(.dark-theme) .ua-feedback.success { background: rgba(5, 150, 105, 0.18); color: #a7f3d0; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .ua-feedback.error { background: rgba(220, 38, 38, 0.18); color: #fecaca; border-color: rgba(239, 68, 68, 0.35); }

        .ua-grid {
          display: grid;
          grid-template-columns: minmax(300px, 380px) minmax(0, 1fr);
          gap: 20px;
          align-items: start;
        }
        @media (max-width: 1080px) { .ua-grid { grid-template-columns: 1fr; } }

        .ua-card {
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-radius: 16px;
          box-shadow: var(--hw-shadow);
          overflow: hidden;
          min-width: 0;
        }
        .ua-card.accent-top::before {
          content: '';
          display: block;
          height: 3px;
          width: 100%;
          background: linear-gradient(90deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
        }
        .profile-card { width: 100%; max-width: 520px; margin: 4px auto 0; }

        .card-head { padding: 20px 22px; border-bottom: 1px solid var(--hw-border); }
        .card-head h3, .logs-toolbar h3 { margin: 0; font-size: 16px; font-weight: 700; color: var(--hw-charcoal); }
        .card-head p, .logs-toolbar p { margin: 3px 0 0; font-size: 12.5px; color: var(--hw-steel); }
        .card-body-flush { padding: 14px 18px 18px; }

        .ua-form { padding: 20px 22px 22px; display: flex; flex-direction: column; gap: 15px; }
        .field-block { display: flex; flex-direction: column; gap: 6px; }
        .field-block label { font-size: 12px; font-weight: 600; color: var(--hw-steel); }
        .opt-tag { font-weight: 400; opacity: 0.78; }
        .field-block input, .field-block select {
          width: 100%;
          height: 42px;
          padding: 0 12px !important;
          border-radius: 9px !important;
          border: 1.5px solid var(--hw-border) !important;
          background: var(--hw-panel-bg) !important;
          color: var(--hw-charcoal) !important;
          font-size: 14px !important;
          box-sizing: border-box;
        }
        .pw-wrap { position: relative; display: flex; align-items: center; }
        .pw-wrap input { padding-right: 42px !important; }
        .pw-toggle {
          position: absolute;
          right: 6px;
          width: 32px;
          height: 32px;
          border-radius: 7px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--hw-steel);
        }
        .pw-toggle:hover { background: var(--rpk-plum-soft); color: var(--rpk-accent-text); }

        .module-checks { display: flex; flex-direction: column; gap: 8px; }
        .module-check {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1.5px solid var(--hw-border);
          background: var(--hw-bg-light);
          cursor: pointer;
        }
        .module-check.is-on { border-color: var(--rpk-plum); background: var(--rpk-plum-soft); }
        :global(.dark-theme) .module-check.is-on { border-color: #d94c7a; background: rgba(176, 32, 80, 0.14); }
        .module-check input { width: auto !important; height: auto !important; margin: 0; accent-color: var(--rpk-plum); }
        .module-check strong { display: block; font-size: 13px; color: var(--hw-charcoal); }
        .module-check span { display: block; font-size: 11.5px; color: var(--hw-steel); }

        .btn-ua-submit {
          height: 44px;
          width: 100%;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--rpk-plum) 0%, #861a51 60%, var(--rpk-berry) 100%);
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          box-shadow: 0 8px 18px -8px rgba(88, 24, 96, 0.55);
        }
        .btn-ua-submit:disabled { opacity: 0.6; cursor: not-allowed; }

        /* Table */
        .table-wrap { overflow-x: auto; border: 1px solid var(--hw-border); border-radius: 10px; }
        .logs-scroll { max-height: 480px; overflow-y: auto; }
        .ua-table { width: 100%; border-collapse: collapse; min-width: 580px; font-size: 13px; }
        .ua-table th, .ua-table td { padding: 12px 14px; text-align: left; border-bottom: 1px solid var(--hw-border); vertical-align: middle; }
        .ua-table th { background: var(--hw-bg-light); font-size: 11px; color: var(--hw-steel); text-transform: uppercase; letter-spacing: 0.04em; position: sticky; top: 0; z-index: 1; }
        .ua-table tbody tr:last-child td { border-bottom: none; }
        .ua-table tr.is-self { background: var(--rpk-plum-soft); }
        :global(.dark-theme) .ua-table tr.is-self { background: rgba(176, 32, 80, 0.1); }

        .user-cell { display: flex; align-items: center; gap: 10px; }
        .avatar-chip {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--rpk-plum) 0%, var(--rpk-berry) 100%);
          color: #ffffff;
          font-size: 12.5px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .user-cell strong { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: var(--hw-charcoal); }
        .self-pill { font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 999px; background: var(--rpk-berry); color: #ffffff; }
        .username-sub { display: block; font-size: 11.5px; color: var(--hw-steel); }
        .username-inline { font-size: 11.5px; color: var(--hw-steel); }

        .role-select {
          height: 32px;
          padding: 0 8px !important;
          border-radius: 7px !important;
          font-size: 11.5px !important;
          font-weight: 700 !important;
        }
        .role-select.is-super_admin { border-color: var(--rpk-berry) !important; color: var(--rpk-berry) !important; }
        .role-select.is-admin { border-color: var(--rpk-plum) !important; color: var(--rpk-accent-text) !important; }

        .perm-toggles { display: flex; gap: 8px; flex-wrap: wrap; }
        .perm-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          color: var(--hw-charcoal);
          cursor: pointer;
        }
        .perm-chip input { margin: 0; accent-color: var(--rpk-plum); }
        .full-access-pill {
          font-size: 11px;
          font-weight: 600;
          padding: 3px 9px;
          border-radius: 999px;
          background: var(--rpk-plum-soft);
          color: var(--rpk-accent-text);
        }

        .btn-del-user {
          height: 30px;
          padding: 0 11px;
          border-radius: 7px;
          border: 1px solid #fecaca;
          background: #fef2f2;
          color: #b91c1c;
          font-size: 12px;
          font-weight: 600;
        }
        .btn-del-user:hover:not(:disabled) { background: #dc2626; color: #ffffff; border-color: #dc2626; }
        .btn-del-user:disabled { opacity: 0.4; cursor: not-allowed; }
        :global(.dark-theme) .btn-del-user { background: rgba(220, 38, 38, 0.14); border-color: rgba(239, 68, 68, 0.3); color: #fca5a5; }

        /* Footprints Toolbar */
        .logs-toolbar {
          padding: 18px 22px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
        }
        .logs-controls { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
        .logs-search, .logs-filter {
          height: 36px;
          padding: 0 11px !important;
          border-radius: 8px !important;
          border: 1px solid var(--hw-border) !important;
          background: var(--hw-bg-light) !important;
          color: var(--hw-charcoal) !important;
          font-size: 12.5px !important;
        }
        .logs-search { width: 200px; }
        .btn-refresh {
          height: 36px;
          padding: 0 14px;
          border-radius: 8px;
          background: var(--rpk-plum);
          color: #ffffff;
          font-size: 12.5px;
          font-weight: 600;
        }
        .btn-refresh:hover { background: var(--rpk-berry); }

        .time-col { font-size: 12px; color: var(--hw-steel); white-space: nowrap; }
        .details-col { font-size: 12.5px; color: var(--hw-slate-dark); }
        .action-badge {
          display: inline-block;
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 999px;
          background: var(--hw-bg);
          color: var(--hw-steel);
          border: 1px solid var(--hw-border);
          white-space: nowrap;
        }
        .badge-login { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }
        .badge-create_product, .badge-create_user { background: var(--rpk-plum-soft); color: var(--rpk-accent-text); border-color: transparent; }
        .badge-stock_transfer, .badge-role_change { background: var(--rpk-berry-soft); color: var(--rpk-berry); border-color: #f4cad8; }
        .badge-delete_product, .badge-delete_user { background: #fef2f2; color: #b91c1c; border-color: #fecaca; }
        :global(.dark-theme) .badge-login { background: rgba(5, 150, 105, 0.2); color: #34d399; border-color: rgba(16, 185, 129, 0.35); }
        :global(.dark-theme) .badge-stock_transfer, :global(.dark-theme) .badge-role_change { color: #f48cb0; border-color: rgba(217, 76, 122, 0.35); }
        :global(.dark-theme) .badge-delete_product, :global(.dark-theme) .badge-delete_user { background: rgba(220, 38, 38, 0.2); color: #fca5a5; border-color: rgba(239, 68, 68, 0.35); }

        .state-note { padding: 28px 16px; text-align: center; color: var(--hw-steel); font-size: 13px; margin: 0; }

        /* Modal */
        .ua-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(21, 7, 26, 0.55);
          backdrop-filter: blur(5px);
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .ua-modal {
          width: 100%;
          max-width: 420px;
          background: var(--hw-panel-bg);
          border: 1px solid var(--hw-border);
          border-top: 3px solid #dc2626;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 24px 48px -12px rgba(0, 0, 0, 0.35);
        }
        .ua-modal-head {
          padding: 16px 20px;
          border-bottom: 1px solid var(--hw-border);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .ua-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: var(--hw-charcoal); }
        .modal-x { font-size: 22px; color: var(--hw-steel); line-height: 1; }
        .ua-modal-body { padding: 18px 20px; font-size: 13.5px; line-height: 1.5; color: var(--hw-steel); }
        .ua-modal-body p { margin: 0; }
        .ua-modal-foot {
          padding: 14px 20px;
          border-top: 1px solid var(--hw-border);
          background: var(--hw-bg-light);
          display: flex;
          justify-content: flex-end;
          gap: 10px;
        }
        .btn-modal-cancel {
          height: 38px;
          padding: 0 16px;
          border-radius: 8px;
          border: 1px solid var(--hw-border);
          background: var(--hw-panel-bg);
          color: var(--hw-charcoal);
          font-size: 13px;
          font-weight: 600;
        }
        .btn-modal-danger {
          height: 38px;
          padding: 0 16px;
          border-radius: 8px;
          background: #dc2626;
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
        }
        .btn-modal-danger:disabled { opacity: 0.6; cursor: not-allowed; }
      `}</style>
    </div>
  );
};

export default UserAdmin;
