import React, { useState } from 'react';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const csrfToken = document.querySelector('meta[name="csrf-token"]').getAttribute('content');
    const action = window.LOGIN_ROUTE || '/login';

    const onSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const payload = new URLSearchParams();
        payload.append('username', username);
        payload.append('password', password);
        try {
            const res = await fetch(action, {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': csrfToken },
                body: payload,
                credentials: 'same-origin',
                redirect: 'follow'
            });
            if (res.redirected) {
                window.location.assign(res.url);
                return;
            }
            if (res.ok) {
                window.location.assign('/dashboard');
                return;
            }
            const data = await res.json().catch(() => ({}));
            const msg = (data && (data.message || (data.errors && Object.values(data.errors)[0]?.[0]))) || 'Login failed';
            setError(msg);
        } catch (err) {
            setError('Network error, please try again.');
        }
    };

    return (
        <div className="login-container">
            <div className="logo">AcadLink</div>
            <div className="subtitle">Father Saturnino Urios University</div>
            <form className="login-form" onSubmit={onSubmit}>
                <div className="field">
                    <input type="text" name="username" placeholder="username" autoComplete="username" value={username} onChange={(e)=>setUsername(e.target.value)} />
                </div>
                <div className="field">
                    <input type="password" name="password" placeholder="password" autoComplete="current-password" value={password} onChange={(e)=>setPassword(e.target.value)} />
                </div>
                <button className="btn" type="submit">Log In</button>
                {error ? <div className="error">{error}</div> : null}
            </form>
            <div className="footer">© {new Date().getFullYear()} AcadLink – Academic Management Portal</div>
        </div>
    );
}


