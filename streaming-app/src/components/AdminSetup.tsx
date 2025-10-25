/**
 * Admin Setup Component
 * First-time setup wizard for admin account
 */

import React, { useState } from 'react';
import { adminAuthService } from '../services/adminAuthService';

interface AdminSetupProps {
  onSetupComplete: () => void;
}

const AdminSetup: React.FC<AdminSetupProps> = ({ onSetupComplete }) => {
  const [step, setStep] = useState(0); // Start at step 0 for setup key
  const [setupKey, setSetupKey] = useState('');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Get setup key from environment variable
  const REQUIRED_SETUP_KEY = process.env.REACT_APP_ADMIN_SETUP_KEY || 'CHANGE_THIS_SECRET_KEY_12345';

  const validatePassword = (pass: string): { valid: boolean; messages: string[] } => {
    const messages: string[] = [];
    
    if (pass.length < 8) {
      messages.push('At least 8 characters');
    }
    if (!/[A-Z]/.test(pass)) {
      messages.push('One uppercase letter');
    }
    if (!/[a-z]/.test(pass)) {
      messages.push('One lowercase letter');
    }
    if (!/[0-9]/.test(pass)) {
      messages.push('One number');
    }

    return {
      valid: messages.length === 0,
      messages
    };
  };

  const passwordValidation = validatePassword(password);

  const handleSetup = async () => {
    setError('');

    // Validation
    if (!username || username.length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }

    if (!passwordValidation.valid) {
      setError('Password does not meet requirements');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      await adminAuthService.initializeCredentials(username, password);
      
      // Auto-login after setup
      await adminAuthService.authenticate(username, password);
      
      setTimeout(() => {
        onSetupComplete();
      }, 1500);
    } catch (err) {
      setError('Setup failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark via-dark-secondary to-dark flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-block p-4 bg-primary/20 rounded-2xl mb-4">
            <svg className="w-16 h-16 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">
            🎬 Admin Setup
          </h1>
          <p className="text-gray-400 text-lg">
            Set up your admin account for MonsterMunchers
          </p>
        </div>

        {/* Setup Card */}
        <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-8 shadow-2xl">
          {/* Step Indicator */}
          <div className="flex items-center justify-between mb-8 overflow-x-auto">
            {/* Step 0: Setup Key */}
            <div className={`flex items-center gap-2 flex-shrink-0 ${step >= 0 ? 'text-primary' : 'text-gray-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold border-2 ${step >= 0 ? 'bg-primary border-primary text-white' : 'border-gray-600'}`}>
                🔑
              </div>
              <span className="font-medium text-sm hidden sm:inline">Setup Key</span>
            </div>
            <div className="flex-1 h-1 bg-white/10 mx-1 sm:mx-3 min-w-[20px]"></div>
            
            {/* Step 1: Account */}
            <div className={`flex items-center gap-2 flex-shrink-0 ${step >= 1 ? 'text-primary' : 'text-gray-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 ${step >= 1 ? 'bg-primary border-primary text-white' : 'border-gray-600'}`}>
                1
              </div>
              <span className="font-medium text-sm hidden sm:inline">Account</span>
            </div>
            <div className="flex-1 h-1 bg-white/10 mx-1 sm:mx-3 min-w-[20px]"></div>
            
            {/* Step 2: Password */}
            <div className={`flex items-center gap-2 flex-shrink-0 ${step >= 2 ? 'text-primary' : 'text-gray-600'}`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold border-2 ${step >= 2 ? 'bg-primary border-primary text-white' : 'border-gray-600'}`}>
                2
              </div>
              <span className="font-medium text-sm hidden sm:inline">Password</span>
            </div>
          </div>

          {/* Step 0: Setup Key */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">
                  Enter Setup Key
                </label>
                <input
                  type="password"
                  value={setupKey}
                  onChange={(e) => {
                    setSetupKey(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your secret setup key"
                  className="w-full px-4 py-3 bg-dark border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all font-mono"
                  autoFocus
                />
                <p className="text-gray-400 text-sm mt-2">
                  This key was set during deployment and prevents unauthorized admin account creation
                </p>
              </div>

              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-yellow-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-yellow-400 font-medium text-sm mb-1">Security Notice</p>
                    <p className="text-yellow-300 text-xs">
                      Don't have the setup key? You'll need to contact the site administrator or check your deployment configuration (.env file).
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-red-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <p className="text-red-400 text-sm">{error}</p>
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  if (!setupKey) {
                    setError('Please enter the setup key');
                    return;
                  }
                  if (setupKey !== REQUIRED_SETUP_KEY) {
                    setError('Invalid setup key. Access denied.');
                    return;
                  }
                  setError('');
                  setStep(1);
                }}
                className="w-full py-3 bg-primary hover:bg-primary/80 text-white font-semibold rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                Verify & Continue →
              </button>

              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-blue-400 font-medium text-sm mb-1">For Developers</p>
                    <p className="text-blue-300 text-xs mb-2">
                      The setup key is stored in your .env file as <code className="bg-blue-900/30 px-1 py-0.5 rounded">REACT_APP_ADMIN_SETUP_KEY</code>
                    </p>
                    <p className="text-blue-300 text-xs">
                      Default key: <code className="bg-blue-900/30 px-1 py-0.5 rounded text-xs">CHANGE_THIS_SECRET_KEY_12345</code>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Username */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">
                  Choose Admin Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError('');
                  }}
                  placeholder="admin"
                  className="w-full px-4 py-3 bg-dark border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  autoFocus
                />
                <p className="text-gray-400 text-sm mt-2">
                  This will be your username for logging into the admin panel
                </p>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <p className="text-blue-400 font-medium text-sm mb-1">Tip</p>
                    <p className="text-blue-300 text-xs">
                      Choose a unique username that you'll remember. The default "admin" works fine but a custom username adds extra security.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  if (!username || username.length < 3) {
                    setError('Username must be at least 3 characters');
                    return;
                  }
                  setStep(2);
                }}
                className="w-full py-3 bg-primary hover:bg-primary/80 text-white font-semibold rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                Continue to Security →
              </button>
            </div>
          )}

          {/* Step 2: Password */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <label className="block text-white font-medium mb-2">
                  Create Strong Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 bg-dark border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-white font-medium mb-2">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Re-enter your password"
                  className="w-full px-4 py-3 bg-dark border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>

              {/* Password Requirements */}
              <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                <p className="text-white font-medium text-sm mb-3">Password Requirements:</p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {password.length >= 8 ? (
                      <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={password.length >= 8 ? 'text-green-400 text-sm' : 'text-gray-400 text-sm'}>
                      At least 8 characters
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/[A-Z]/.test(password) ? (
                      <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={/[A-Z]/.test(password) ? 'text-green-400 text-sm' : 'text-gray-400 text-sm'}>
                      One uppercase letter
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/[a-z]/.test(password) ? (
                      <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={/[a-z]/.test(password) ? 'text-green-400 text-sm' : 'text-gray-400 text-sm'}>
                      One lowercase letter
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {/[0-9]/.test(password) ? (
                      <svg className="w-4 h-4 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={/[0-9]/.test(password) ? 'text-green-400 text-sm' : 'text-gray-400 text-sm'}>
                      One number
                    </span>
                  </div>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-red-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <p className="text-red-400 text-sm">{error}</p>
                  </div>
                </div>
              )}

              {/* Success Animation */}
              {loading && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-green-400 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-green-400 text-sm font-medium">Setting up your admin account...</p>
                  </div>
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  disabled={loading}
                  className="flex-1 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ← Back
                </button>
                <button
                  onClick={handleSetup}
                  disabled={loading || !passwordValidation.valid || password !== confirmPassword}
                  className="flex-1 py-3 bg-primary hover:bg-primary/80 text-white font-semibold rounded-xl transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {loading ? 'Setting Up...' : 'Complete Setup ✓'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Security Notice */}
        <div className="mt-6 bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-yellow-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="text-yellow-400 font-medium text-sm mb-1">Important Security Notice</p>
              <p className="text-yellow-300 text-xs">
                Your password is encrypted and stored securely in your browser's local storage. For production deployment, consider implementing server-side authentication with a database.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSetup;


