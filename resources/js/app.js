/**
 * First we will load all of this project's JavaScript dependencies which
 * includes React and other helpers. It's a great starting point while
 * building robust, powerful web applications using React + Laravel.
 */

import React from 'react';
import ReactDOM from 'react-dom';
import Login from './components/Login';
import Dashboard from './components/Dashboard';

document.addEventListener('DOMContentLoaded', () => {
    const mount = document.getElementById('login-root');
    if (mount) {
        ReactDOM.render(React.createElement(Login), mount);
    }

    const dash = document.getElementById('dashboard-root');
    if (dash) {
        ReactDOM.render(React.createElement(Dashboard), dash);
    }
});
