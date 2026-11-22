import React, { useState } from 'react';

const CompletionOtpModal = ({
    job,
    onClose,
    onSendOtp,
    onVerifyOtp,
    sending,
    verifying,
    otpSent,
    error,
}) => {
    const [otp, setOtp] = useState('');

    if (!job) return null;

    const handleVerify = async (e) => {
        e.preventDefault();

        if (!/^\d{6}$/.test(otp)) {
            return;
        }

        await onVerifyOtp(otp);
    };

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                <div
                    className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 animate-[slideUp_0.25s_ease]"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <h2 className="text-lg font-bold text-slate-800">
                                Complete Job
                            </h2>
                            <p className="text-xs text-slate-400 mt-1">
                                Customer OTP verification
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100"
                        >
                            <span className="material-symbols-outlined">
                                close
                            </span>
                        </button>
                    </div>

                    {/* Job Information */}
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 mb-5">
                        <p className="text-xs text-blue-500 font-medium">
                            Job ID
                        </p>
                        <p className="text-sm font-bold text-blue-800 break-all">
                            {job.id}
                        </p>
                        <p className="text-xs text-blue-600 mt-1">
                            {job.issue}
                        </p>
                    </div>

                    {!otpSent ? (
                        <>
                            <div className="text-center py-3">
                                <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                                    <span className="material-symbols-outlined text-3xl">
                                        mail
                                    </span>
                                </div>

                                <h3 className="font-bold text-slate-800 mt-3">
                                    Send verification OTP
                                </h3>

                                <p className="text-sm text-slate-500 mt-2">
                                    A six-digit OTP will be sent to the
                                    customer's registered email address.
                                </p>
                            </div>

                            {error && (
                                <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg mb-3">
                                    {error}
                                </p>
                            )}

                            <button
                                type="button"
                                onClick={onSendOtp}
                                disabled={sending}
                                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#004ac6] to-[#57dffe] text-white font-bold text-sm disabled:opacity-50"
                            >
                                {sending ? 'Sending OTP...' : 'Send OTP'}
                            </button>
                        </>
                    ) : (
                        <form onSubmit={handleVerify}>
                            <div className="text-center mb-5">
                                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                                    <span className="material-symbols-outlined text-3xl">
                                        mark_email_read
                                    </span>
                                </div>

                                <h3 className="font-bold text-slate-800 mt-3">
                                    Enter customer OTP
                                </h3>

                                <p className="text-sm text-slate-500 mt-2">
                                    Ask the customer for the OTP sent to
                                    their registered email.
                                </p>
                            </div>

                            <input
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                value={otp}
                                onChange={(e) =>
                                    setOtp(e.target.value.replace(/\D/g, ''))
                                }
                                placeholder="Enter 6-digit OTP"
                                className="w-full text-center tracking-[0.5em] text-xl font-bold border border-slate-200 rounded-xl py-4 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />

                            {error && (
                                <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg mt-3">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={verifying || otp.length !== 6}
                                className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-white font-bold text-sm disabled:opacity-50"
                            >
                                {verifying
                                    ? 'Verifying OTP...'
                                    : 'Verify & Complete Job'}
                            </button>

                            <button
                                type="button"
                                onClick={onSendOtp}
                                disabled={sending || verifying}
                                className="w-full mt-3 py-2 text-sm font-semibold text-blue-600 hover:underline disabled:opacity-50"
                            >
                                {sending ? 'Sending...' : 'Resend OTP'}
                            </button>
                        </form>
                    )}

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full mt-3 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </>
    );
};

export default CompletionOtpModal;