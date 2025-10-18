import React, { useMemo, useState } from 'react';
import SuccessNotification from '../SuccessNotification';

export default function Profile() {
  // Seed profile from localStorage or sensible defaults
  const initialProfile = useMemo(() => {
    try {
      const raw = localStorage.getItem('admin_profile');
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@urios.edu.ph',
      position: 'System Administrator',
      department: 'N/A',
      address: 'Butuan City, Agusan del Norte',
      phone: '+63 912 345 6789',
      joined: '1/15/2020',
    };
  }, []);

  const [profile, setProfile] = useState(initialProfile);
  const [editable, setEditable] = useState(false);
  const [form, setForm] = useState(initialProfile);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showSuccess, setShowSuccess] = useState(false);
  const [successTitle, setSuccessTitle] = useState('Successfully');
  const [successMsg, setSuccessMsg] = useState('Your information has been updated!');

  const handleEditToggle = () => {
    setForm(profile);
    setEditable(true);
  };

  const handleCancel = () => {
    setEditable(false);
    setForm(profile);
  };

  const handleSave = () => {
    // Basic email validation and empty checks
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      alert('Please fill in First Name, Last Name and Email.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      alert('Please enter a valid email address.');
      return;
    }
    setProfile(form);
    try { localStorage.setItem('admin_profile', JSON.stringify(form)); } catch(_) {}
    setEditable(false);
    setSuccessTitle('Successfully');
    setSuccessMsg('Your information has been updated!');
    setShowSuccess(true);
  };

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      alert('Please complete all password fields.');
      return;
    }
    if (newPassword !== confirmPassword) {
      alert('New password and confirm password do not match.');
      return;
    }
    const strongEnough = newPassword.length >= 6 && /[a-zA-Z]/.test(newPassword) && /\d/.test(newPassword);
    if (!strongEnough) {
      alert('Password should be at least 6 characters and contain letters and numbers.');
      return;
    }
    // In a real app we would POST to an API. For now, just show success.
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSuccessTitle('Successfully');
    setSuccessMsg('Your password has been updated!');
    setShowSuccess(true);
  };

  const Input = ({ label, value, onChange, disabled = false }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label className="muted" style={{ fontSize: 12 }}>{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={{
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: '10px 12px',
          background: disabled ? '#fafafa' : 'white',
          outline: 'none',
        }}
      />
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>My Profile</div>
          <div className="muted" style={{ marginTop: 4 }}>Manage your profile information and system settings</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '1rem', marginTop: '1rem' }}>
        {/* Left: Avatar card */}
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '1.25rem' }}>
            <div style={{
              height: 220,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid #eee',
              borderRadius: 8,
              marginBottom: 12,
            }}>
              <div style={{
                width: 160,
                height: 160,
                borderRadius: '50%',
                border: '10px solid #6d48b5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#6d48b5',
                fontSize: 64,
                fontWeight: 700,
              }}>👤</div>
            </div>

            <div style={{ textAlign: 'center', fontWeight: 600, marginBottom: 16 }}>{profile.firstName} {profile.lastName}</div>

            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>✉️</span>
                <span style={{ fontSize: 14, color: '#555' }}>{profile.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>📞</span>
                <span style={{ fontSize: 14, color: '#555' }}>{profile.phone}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>📍</span>
                <span style={{ fontSize: 14, color: '#555' }}>{profile.address}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>📅</span>
                <span style={{ fontSize: 14, color: '#555' }}>Joined {profile.joined}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Profile information */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <div style={{ fontWeight: 600 }}>Profile Information</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>Update your personal information & contact details</div>
            </div>
            {!editable ? (
              <button className="btn" style={{ width: 100, background: '#3b2a6b' }} onClick={handleEditToggle}>Edit</button>
            ) : (
              <button className="logout" style={{ width: 100 }} onClick={handleCancel}>Cancel</button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Input label="First Name:" value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} disabled={!editable} />
            <Input label="Last Name:" value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} disabled={!editable} />
            <div style={{ gridColumn: '1 / -1' }}>
              <Input label="Email Address:" value={form.email} onChange={(v) => setForm({ ...form, email: v })} disabled={!editable} />
            </div>
            <Input label="Position:" value={form.position} onChange={(v) => setForm({ ...form, position: v })} disabled={!editable} />
            <Input label="Department:" value={form.department} onChange={(v) => setForm({ ...form, department: v })} disabled={!editable} />
            <div style={{ gridColumn: '1 / -1' }}>
              <Input label="Address:" value={form.address} onChange={(v) => setForm({ ...form, address: v })} disabled={!editable} />
            </div>
          </div>

          {editable && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn" style={{ width: 120, background: '#3b2a6b' }} onClick={handleSave}>Save</button>
            </div>
          )}
        </div>
      </div>

      {/* Security Settings */}
      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ fontWeight: 600, marginBottom: 10 }}>Security Settings</div>
        <div className="muted" style={{ fontSize: 12, marginBottom: 14 }}>Manage your account security</div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
          <Input label="Current Password:" value={currentPassword} onChange={setCurrentPassword} />
          <Input label="New Password:" value={newPassword} onChange={setNewPassword} />
          <Input label="Confirm New Pass:" value={confirmPassword} onChange={setConfirmPassword} />
        </div>

        <div className="muted" style={{ marginTop: 10, fontSize: 12 }}>
          <div>Password requirements:</div>
          <ul style={{ margin: '6px 0 0 18px' }}>
            <li>At least 6 characters long</li>
            <li>Should contain letters and numbers</li>
          </ul>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="btn" style={{ width: 180, background: '#3b2a6b' }} onClick={handleChangePassword}>Change Password</button>
        </div>
      </div>

      <SuccessNotification
        show={showSuccess}
        onClose={() => setShowSuccess(false)}
        title={successTitle}
        message={successMsg}
      />
    </div>
  );
}
