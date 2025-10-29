import React, { useEffect, useState } from 'react';

export default function Profile() {
  const [user, setUser] = useState({ name: 'Admin User', first_name: '', last_name: '', email: '', address: '', photo_url: '', joined_at: '', position: '', department: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [showPwdHelp, setShowPwdHelp] = useState(false);

  const csrf = () => document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');

  const fetchUser = async () => {
    setLoading(true);
    const tryEndpoints = async (endpoints) => {
      for (const ep of endpoints) {
        try {
          const res = await fetch(ep, { credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) } });
          if (!res.ok) continue;
          const data = await res.json().catch(()=>null);
          if (data) return data;
        } catch(_) {}
      }
      return null;
    };
    const data = await tryEndpoints(['/api/user', '/api/me', '/user/me']);
  // prefer any locally-saved profile fields so edits survive even when backend isn't available
  let name = data?.name || data?.user?.name || 'Admin User';
  let email = data?.email || data?.user?.email || '';
  let photo = data?.photo_url || data?.avatar || '';
  let first_name = data?.first_name || data?.user?.first_name || (name ? String(name).split(' ')[0] : '');
  let last_name = data?.last_name || data?.user?.last_name || (name ? String(name).split(' ').slice(1).join(' ') : '');
    const baseAddress = data?.address || data?.user?.address || data?.profile?.address || '';
    const joined_at = data?.created_at || data?.user?.created_at || data?.joined_at || data?.user?.joined_at || '';
    const basePosition = data?.position || data?.user?.position || '';
    const baseDepartment = data?.department?.name || data?.department_name || data?.user?.department_name || '';
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('profile_local') || 'null'); } catch(_) {}
    // allow saved local first/last/name/email to override fetched values so UI reflects local edits
    const address = saved?.address ?? baseAddress;
    const position = saved?.position ?? basePosition;
    const department = saved?.department ?? baseDepartment;
    const photo_url = saved?.photo_url ?? photo;
    first_name = saved?.first_name ?? saved?.firstName ?? first_name;
    last_name = saved?.last_name ?? saved?.lastName ?? last_name;
    name = saved?.name ?? saved?.full_name ?? name;
    email = saved?.email ?? email;
    setUser({ name, first_name, last_name, email, address, photo_url, joined_at, position, department });
    setLoading(false);
  };

  useEffect(() => { fetchUser(); }, []);

  const doLogout = async () => {
    try {
      await fetch('/logout', { method: 'POST', credentials: 'include', headers: { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) } });
    } catch(_) {}
    window.location.href = '/login';
  };

  const saveProfile = async () => {
    setSaving(true);
    const name = (String(user.first_name || '') + ' ' + String(user.last_name || '')).trim() || user.name;
    const basePayload = { name, email: user.email, first_name: user.first_name, last_name: user.last_name, address: user.address, position: user.position, department: user.department, department_name: user.department };
    const json = JSON.stringify(basePayload);
    const headers = { 'Content-Type': 'application/json', ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) };
    const candidates = [
      // Jetstream/Fortify
      { url: '/user/profile-information', method: 'PUT' },
      { url: '/user/profile-information', method: 'PATCH' },
      { url: '/user', method: 'PUT' },
      // Custom API fallbacks
      { url: '/api/profile', method: 'PUT' },
      { url: '/api/user', method: 'PUT' },
      { url: '/profile', method: 'PUT' },
    ];
    let ok = false;
    for (const c of candidates) {
      try {
        const r = await fetch(c.url, { method: c.method, credentials: 'include', headers, body: json });
        if (r.ok) { ok = true; break; }
      } catch(_) {}
    }
    setSaving(false);
    setToast(ok ? 'Profile updated' : 'Failed to update profile');
    setTimeout(()=>setToast(''), 1600);
    if (ok) {
      // Persist extended fields locally since backend doesn't have these columns
      try { localStorage.setItem('profile_local', JSON.stringify({ address: user.address || '', position: user.position || '', department: user.department || '', photo_url: user.photo_url || '' })); } catch(_) {}
      setIsEditing(false);
      fetchUser();
    }

    // Always persist local first/last/email so UI reflects the user's edit immediately even if API failed
    try {
      const prev = JSON.parse(localStorage.getItem('profile_local') || '{}');
      const merged = { ...prev, first_name: user.first_name || '', last_name: user.last_name || '', email: user.email || '', address: user.address || prev.address || '', position: user.position || prev.position || '', department: user.department || prev.department || '', photo_url: user.photo_url || prev.photo_url || '' };
      localStorage.setItem('profile_local', JSON.stringify(merged));
    } catch(_) {}
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const current_password = form.get('current_password');
    const password = form.get('password');
    const password_confirmation = form.get('password_confirmation');
    if (!password || password !== password_confirmation) {
      setToast('Passwords do not match');
      setTimeout(()=>setToast(''), 1500);
      return;
    }
    setPwdSaving(true);
    const payload = JSON.stringify({ current_password, password, password_confirmation });
    const headers = { 'Content-Type': 'application/json', ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) };
    const candidates = [
      // Jetstream/Fortify standard
      { url: '/user/password', method: 'PUT' },
      { url: '/user/password', method: 'POST' },
      // Custom API fallbacks
      { url: '/api/profile/password', method: 'POST' },
      { url: '/api/user/password', method: 'POST' },
      { url: '/password', method: 'POST' },
    ];
    let ok = false;
    for (const c of candidates) {
      try {
        const r = await fetch(c.url, { method: c.method, credentials: 'include', headers, body: payload });
        if (r.ok) { ok = true; break; }
      } catch(_) {}
    }
    setPwdSaving(false);
    setToast(ok ? 'Password changed' : 'Failed to change password');
    setTimeout(()=>setToast(''), 1500);
    if (ok) { try { e.target.reset(); } catch(_) {} }
  };

  const uploadPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('photo', file);
    const headers = { ...(csrf() ? { 'X-CSRF-TOKEN': csrf() } : {}) };
    const candidates = [
      // Jetstream
      { url: '/user/profile-photo', method: 'POST' },
      // Custom API fallbacks
      { url: '/api/profile/photo', method: 'POST' },
      { url: '/api/user/photo', method: 'POST' },
      { url: '/profile/photo', method: 'POST' },
    ];
    let updatedUrl = '';
    for (const c of candidates) {
      try {
        const r = await fetch(c.url, { method: c.method, credentials: 'include', headers, body: fd });
        if (r.ok) {
          try { const d = await r.json(); updatedUrl = d?.photo_url || d?.avatar || ''; } catch { updatedUrl = '';
          }
          break;
        }
      } catch(_) {}
    }
    if (!updatedUrl) {
      try { updatedUrl = URL.createObjectURL(file); } catch(_) { updatedUrl = ''; }
    }
    if (updatedUrl) {
      setUser(u => ({ ...u, photo_url: updatedUrl }));
      try {
        // Persist photo to localStorage so sidebar/profile cards can use same avatar
        localStorage.setItem('profile_local', JSON.stringify({ ...(JSON.parse(localStorage.getItem('profile_local')||'{}')), photo_url: updatedUrl, address: user.address || '', position: user.position || '', department: user.department || '' }));
        try { localStorage.setItem('profile_avatar', updatedUrl); } catch(_) {}
      } catch(_) {}
    }
    setToast(updatedUrl ? 'Photo updated' : 'Failed to update photo');
    setTimeout(()=>setToast(''), 1500);
  };

  const removeAvatar = () => {
    try {
      // remove persisted avatar from localStorage and reset in-state
      const prev = JSON.parse(localStorage.getItem('profile_local') || '{}');
      const next = { ...prev, photo_url: '' };
      localStorage.setItem('profile_local', JSON.stringify(next));
    } catch(_) {}
    try { localStorage.removeItem('profile_avatar'); } catch(_) {}
    setUser(u => ({ ...u, photo_url: '' }));
    setToast('Photo removed');
    setTimeout(()=>setToast(''), 1200);
  };

  // Prefer sidebar/local avatar if present
  useEffect(() => {
    try {
      const localAvatar = localStorage.getItem('profile_avatar');
      if (localAvatar) setUser(u => ({ ...u, photo_url: localAvatar }));
    } catch(_) {}
  }, []);

  if (loading) return <div style={{ padding: 24 }}>Loading profile...</div>;

  // Colors from your UI
  const purple = '#3b2aa3';
  const pill = '#4f2dbd';
  const border = '#d5d0ea';
  const muted = '#777197';

  return (
    <div style={{ padding: '32px 40px', background: '#FFFFFF' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom: 16 }}>
        <div>
          <div style={{ color: purple, fontSize: 28, fontWeight: 700, marginBottom: 4 }}>My Profile</div>
          <div style={{ color: muted, fontSize: 13 }}>Manage your profile information and system settings</div>
        </div>
        <button onClick={doLogout} style={{ background: pill, color:'#fff', border:'none', padding:'10px 18px', borderRadius: 999, cursor:'pointer', fontWeight:600 }}>Log Out</button>
      </div>

      {/* Two-column */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Left card */}
        <div style={{ background:'#fff', border:`1px solid ${border}`, borderRadius:8, padding:24 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', marginBottom:16 }}>
            <div style={{ width:120, height:120, borderRadius:'50%', border:`6px solid ${purple}`, display:'flex', alignItems:'center', justifyContent:'center', color: purple, fontSize:56, background:'#f7f5ff', overflow:'hidden' }}>
              {user.photo_url ? (
                <img src={user.photo_url} alt="Avatar" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              ) : (
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke={purple} strokeWidth="1.5">
                  <circle cx="12" cy="8.5" r="3.25" />
                  <path d="M4.5 19c1.2-3 3.8-4.5 7.5-4.5S18.3 16 19.5 19" />
                </svg>
              )}
            </div>
          </div>
          <div style={{ textAlign:'center', fontWeight:700, marginBottom:8, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{(user.first_name || user.last_name) ? `${user.first_name} ${user.last_name}` : (user.name || 'Admin User')}</div>
          {user.position ? (
            <div style={{ display:'flex', justifyContent:'center', marginBottom:12 }}>
              <span style={{ background:'#EFEAFD', color: purple, border:`1px solid ${border}`, borderRadius:999, padding:'4px 10px', fontSize:12, fontWeight:600 }}>{user.position}</span>
            </div>
          ) : null}
          <div style={{ display:'grid', gap:8 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10, color:'#1E1E1E' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/></svg>
              <span style={{ color:'#1E1E1E' }}>{user.email || '—'}</span>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:10, color:'#1E1E1E' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 21s-6-5.2-6-10a6 6 0 1112 0c0 4.8-6 10-6 10z"/><circle cx="12" cy="11" r="2.5"/></svg>
              <span style={{ color:'#1E1E1E' }}>{user.address || '—'}</span>
            </div>
          </div>
          <div style={{ marginTop:16 }}>
            <div className="muted" style={{ marginBottom: 6, color: muted }}>Profile Photo</div>
            <div style={{ display:'flex', gap:8, alignItems:'center' }}>
              <input type="file" accept="image/*" onChange={uploadPhoto} />
              <button onClick={removeAvatar} style={{ padding:'8px 10px', borderRadius:6, border:'1px solid #E5E7EB', background:'#fff', cursor:'pointer' }}>Remove photo</button>
            </div>
          </div>
        </div>

        {/* Right card */}
        <div style={{ background:'#fff', border:`1px solid ${border}`, borderRadius:8, padding:24 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:8 }}>
            <div>
              <div style={{ fontWeight:700, color:'#1E1E1E' }}>Profile Information</div>
              <div style={{ color: muted, fontSize:12 }}>Update your personal information & contact details</div>
            </div>
            <button
              onClick={() => { if (isEditing) { if (!saving) saveProfile(); } else { setIsEditing(true); } }}
              disabled={saving}
              style={{ background: pill, color:'#fff', border:'none', padding:'8px 16px', borderRadius:999, cursor:'pointer', fontWeight:600 }}
            >{isEditing ? (saving ? 'Saving...' : 'Save') : 'Edit'}</button>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginTop:8 }}>
            <div>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>First Name:</div>
              <input disabled={!isEditing} value={user.first_name || ''} onChange={e=>setUser({ ...user, first_name: e.target.value })} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6, background: isEditing ? '#fff' : '#f5f5f8' }} />
            </div>
            <div>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>Last Name:</div>
              <input disabled={!isEditing} value={user.last_name || ''} onChange={e=>setUser({ ...user, last_name: e.target.value })} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6, background: isEditing ? '#fff' : '#f5f5f8' }} />
            </div>
            <div style={{ gridColumn:'1 / span 2' }}>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>Email Address:</div>
              <input type="email" disabled={!isEditing} value={user.email} onChange={e=>setUser({ ...user, email: e.target.value })} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6, background: isEditing ? '#fff' : '#f5f5f8' }} />
            </div>
            <div>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>Position:</div>
              <input disabled={!isEditing} value={user.position || ''} onChange={e=>setUser({ ...user, position: e.target.value })} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6, background: isEditing ? '#fff' : '#f5f5f8' }} />
            </div>
            <div>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>Department:</div>
              <input disabled={!isEditing} value={user.department || ''} onChange={e=>setUser({ ...user, department: e.target.value })} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6, background: isEditing ? '#fff' : '#f5f5f8' }} />
            </div>
            <div style={{ gridColumn:'1 / span 2' }}>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>Address:</div>
              <input disabled={!isEditing} value={user.address || ''} onChange={e=>setUser({ ...user, address: e.target.value })} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6, background: isEditing ? '#fff' : '#f5f5f8' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Security Settings */}
      <div style={{ background:'#fff', border:`1px solid ${border}`, borderRadius:8, padding:24 }}>
        <div style={{ color:'#1E1E1E', fontWeight:700, marginBottom:6 }}>Security Settings</div>
        <div style={{ color:muted, fontSize:12, marginBottom:12 }}>Manage your account security</div>
        <form onSubmit={changePassword}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:16, alignItems:'start' }}>
            <div>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>Current Password:</div>
              <input name="current_password" type="password" onFocus={()=>setShowPwdHelp(true)} onBlur={(e)=>{ if(!e.target.value) setShowPwdHelp(false); }} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6 }} />
            </div>
            <div>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>New Password:</div>
              <input name="password" type="password" onFocus={()=>setShowPwdHelp(true)} onBlur={(e)=>{ if(!e.target.value) setShowPwdHelp(false); }} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6 }} />
            </div>
            <div>
              <div style={{ color:'#1E1E1E', fontSize:13, marginBottom:6 }}>Confirm New Pass:</div>
              <input name="password_confirmation" type="password" onFocus={()=>setShowPwdHelp(true)} onBlur={(e)=>{ if(!e.target.value) setShowPwdHelp(false); }} style={{ width:'100%', padding:10, border:`1px solid ${border}`, borderRadius:6 }} />
            </div>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:16 }}>
            {showPwdHelp && (
              <div style={{ color:'#1E1E1E', fontSize:12 }}>
                <div>Password requirements:</div>
                <div style={{ color:muted }}>
                  <div>• At least 6 characters long</div>
                  <div>• Should contain letters and numbers</div>
                </div>
              </div>
            )}
            <button className="btn" type="submit" disabled={pwdSaving} style={{ background: pill, color:'#fff', border:'none', padding:'10px 20px', borderRadius:999, fontWeight:600, cursor:'pointer', opacity: pwdSaving ? .7 : 1 }}>{pwdSaving ? 'Changing...' : 'Change Password'}</button>
          </div>
        </form>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, background: '#333', color: '#fff', padding: '10px 16px', borderRadius: 6 }}>{toast}</div>
      )}
    </div>
  );
}
