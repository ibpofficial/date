import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onValue, ref } from 'firebase/database';
import {
  ShieldAlert,
  Users,
  Trash2,
  Search,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { auth, db } from '../firebase';
import { useApp } from '../context/AppContext';
import AppShell from '../components/AppShell';

export default function AdminPage() {
  const { user, publicProfiles, adminRemoveUser, adminCleanOrphanProfile } = useApp();
  const isAdmin = Boolean(user.isAdmin);
  const [usersMap, setUsersMap] = useState({});
  const [reportsList, setReportsList] = useState([]);
  const [expandedReportId, setExpandedReportId] = useState('');
  const [actionBusy, setActionBusy] = useState('');
  const [actionStatus, setActionStatus] = useState('');
  const [feedbackList, setFeedbackList] = useState([]);
  const [dbErr, setDbErr] = useState('');
  const [query, setQuery] = useState('');
  const [busyUid, setBusyUid] = useState('');
  const [confirmUid, setConfirmUid] = useState('');

  useEffect(() => {
    if (!db || !isAdmin) return undefined;
    setDbErr('');

    const unsubUsers = onValue(
      ref(db, 'users'),
      (snap) => {
        setUsersMap(snap.val() || {});
      },
      (err) => {
        setDbErr(err?.message || 'Unable to read users from Firebase RTDB. Publish database.rules.json first.');
      }
    );

    const unsubReports = onValue(
      ref(db, 'reports'),
      (snap) => {
        const val = snap.val() || {};
        const list = Object.entries(val)
          .map(([id, item]) => ({ id, ...item }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setReportsList(list);
      },
      () => {}
    );

    const unsubFeedback = onValue(
      ref(db, 'deletionFeedback'),
      (snap) => {
        const val = snap.val() || {};
        const list = Object.entries(val)
          .map(([id, item]) => ({ id, ...item }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setFeedbackList(list);
      },
      () => {}
    );

    return () => {
      unsubUsers();
      unsubReports();
      unsubFeedback();
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto card-elevated rounded-xl p-8 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-red-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Admin Access Only</h1>
          <p className="text-sm text-[#475569]">
            This panel is restricted to administrators with a verified admin claim.
          </p>
          <Link to="/dashboard" className="inline-block text-sm font-medium text-[#1D4ED8] underline">
            Back to Home
          </Link>
        </div>
      </AppShell>
    );
  }

  const allUsers = Object.entries(usersMap).map(([uid, data]) => ({
    uid,
    ...data,
    hasPublicProfile: publicProfiles.some((p) => p.uid === uid),
  }));

  const orphanPublicProfiles = publicProfiles.filter((p) => !usersMap[p.uid]);

  const q = query.trim().toLowerCase();
  const filteredUsers = allUsers.filter((u) => {
    if (!q) return true;
    return (
      (u.email || '').toLowerCase().includes(q) ||
      (u.name || '').toLowerCase().includes(q) ||
      (u.city || '').toLowerCase().includes(q) ||
      (u.uid || '').toLowerCase().includes(q)
    );
  });

  const handleRemove = async (targetUid) => {
    setBusyUid(targetUid);
    try {
      await adminRemoveUser(targetUid);
      setConfirmUid('');
    } finally {
      setBusyUid('');
    }
  };

  const handleAdminAction = async (action, targetUid, reportId = '') => {
    if (!auth?.currentUser) return;
    setActionBusy(`${action}:${reportId || targetUid}`);
    setActionStatus('');
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/admin/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, targetUid, reportId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Action failed.');
      setActionStatus(`Action "${action}" completed.`);
    } catch (err) {
      setActionStatus(err?.message || 'Action failed.');
    } finally {
      setActionBusy('');
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] pb-5">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-xs font-semibold">
              Admin Panel · {user.email || 'Admin'}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] mt-1">
              Users &amp; Database Audit
            </h1>
            <p className="text-sm text-[#475569]">
              Inspect registered emails, verify deleted profiles are removed, and remove any user.
            </p>
          </div>
          <Link
            to="/onboarding"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#0F172A] hover:bg-[#1E293B] text-white text-[11px] font-semibold leading-tight min-h-[30px]"
          >
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
            <span>Open Onboarding</span>
          </Link>
        </div>

        {dbErr && (
          <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            {dbErr}
          </div>
        )}

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="card-elevated rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#64748B]">Registered Accounts (users)</p>
            <p className="font-display text-3xl font-semibold text-[#0F172A]">{allUsers.length}</p>
          </div>
          <div className="card-elevated rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#64748B]">Live Public Profiles</p>
            <p className="font-display text-3xl font-semibold text-[#0F172A]">{publicProfiles.length}</p>
          </div>
          <div className="card-elevated rounded-xl p-4 space-y-1">
            <p className="text-xs text-[#64748B]">Deleted Profile Cleanup Status</p>
            {orphanPublicProfiles.length === 0 ? (
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] pt-1">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                All deleted profiles removed
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 pt-1">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                {orphanPublicProfiles.length} orphaned public profile(s)
              </p>
            )}
          </div>
        </div>

        {/* Orphaned Public Profiles (if any remained from older bug) */}
        {orphanPublicProfiles.length > 0 && (
          <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-amber-950">
              Orphaned Public Profiles (User Deleted, Public Card Remained)
            </h2>
            <div className="space-y-2">
              {orphanPublicProfiles.map((p) => (
                <div key={p.uid} className="flex flex-wrap items-center justify-between gap-3 bg-white border border-amber-200 rounded-lg p-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{p.codename || 'Member'} ({p.age || '—'})</p>
                    <p className="text-xs font-mono text-[#64748B]">{p.uid}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => adminCleanOrphanProfile(p.uid)}
                    className="px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                  >
                    Clean Orphan Profile
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Users List */}
        <section className="card-elevated rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F172A]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                All Registered Users ({filteredUsers.length})
              </h2>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search email, name, city, UID..."
                className="w-full pl-10 pr-3 py-2 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs"
              />
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <p className="text-sm text-[#64748B] py-6 text-center">No matching users found.</p>
          ) : (
            <div className="space-y-3">
              {filteredUsers.map((u) => {
                const isSelf = u.uid === user.id;
                return (
                  <div
                    key={u.uid}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#0F172A]">
                          {u.name || 'Unnamed'}
                        </span>
                        {u.age && <span className="text-xs text-[#64748B]">· {u.age}</span>}
                        {u.gender && <span className="text-xs text-[#64748B]">· {u.gender}</span>}
                        {u.city && <span className="text-xs text-[#64748B]">· {u.city}</span>}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            u.onboardingComplete
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {u.onboardingComplete ? 'Onboarded' : 'Incomplete'}
                        </span>
                        {u.hasPublicProfile && (
                          <span className="px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#1D4ED8] text-[11px] font-medium">
                            Public on Home
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#0F172A] inline-flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                        <span>{u.email || 'No email recorded'}</span>
                      </p>
                      <p className="text-[11px] font-mono text-[#64748B] truncate">UID: {u.uid}</p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {isSelf ? (
                        <span className="px-3 py-1.5 rounded-full bg-[#0F172A] text-white text-xs font-semibold">
                          Admin (You)
                        </span>
                      ) : confirmUid === u.uid ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyUid === u.uid}
                            onClick={() => handleRemove(u.uid)}
                            className="px-3.5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                          >
                            {busyUid === u.uid ? 'Removing...' : 'Confirm Remove'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmUid('')}
                            className="px-3 py-2 rounded-full border border-[#E2E8F0] bg-white text-xs text-[#475569]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmUid(u.uid)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove User</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Safety Report Queue */}
        <section className="card-elevated rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-red-600" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                Safety Report Queue ({reportsList.length})
              </h2>
            </div>
            {actionStatus && (
              <span role="status" className="text-xs font-semibold text-[#166534] bg-[#DCFCE7] px-3 py-1 rounded-full">
                {actionStatus}
              </span>
            )}
          </div>

          {reportsList.length === 0 ? (
            <p className="text-xs text-[#64748B]">No safety reports submitted.</p>
          ) : (
            <div className="space-y-3">
              {reportsList.map((rep) => {
                const isExpanded = expandedReportId === rep.id;
                const evidence = Array.isArray(rep.evidence) ? rep.evidence : [];
                return (
                  <div key={rep.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[#0F172A]">{rep.reason}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              rep.status === 'resolved'
                                ? 'bg-[#DCFCE7] text-[#166534]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {rep.status || 'open'}
                          </span>
                        </div>
                        <p className="text-xs text-[#475569]">
                          Reported UID: <span className="font-mono">{rep.reportedUid || '—'}</span> · Reporter:{' '}
                          <span className="font-mono">{rep.reporterUid}</span>
                        </p>
                        {rep.details && <p className="text-xs text-[#0F172A]">&ldquo;{rep.details}&rdquo;</p>}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {evidence.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedReportId(isExpanded ? '' : rep.id)}
                            className="px-3 py-1.5 rounded-full border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F172A]"
                          >
                            {isExpanded ? 'Hide Evidence' : `View Evidence (${evidence.length})`}
                          </button>
                        )}
                        {rep.reportedUid && (
                          <>
                            <button
                              type="button"
                              disabled={Boolean(actionBusy)}
                              onClick={() => handleAdminAction('warn', rep.reportedUid, rep.id)}
                              className="px-3 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold"
                            >
                              Warn
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(actionBusy)}
                              onClick={() => handleAdminAction('pause', rep.reportedUid, rep.id)}
                              className="px-3 py-1.5 rounded-full bg-orange-100 hover:bg-orange-200 text-orange-900 text-xs font-semibold"
                            >
                              Pause
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(actionBusy)}
                              onClick={() => handleAdminAction('ban', rep.reportedUid, rep.id)}
                              className="px-3 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                            >
                              Ban
                            </button>
                          </>
                        )}
                        {rep.status !== 'resolved' && (
                          <button
                            type="button"
                            disabled={Boolean(actionBusy)}
                            onClick={() => handleAdminAction('resolve_report', '', rep.id)}
                            className="px-3 py-1.5 rounded-full border border-[#E2E8F0] bg-white hover:bg-[#F1F5F9] text-xs font-medium text-[#475569]"
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && evidence.length > 0 && (
                      <div className="rounded-lg bg-white border border-[#E2E8F0] p-3 space-y-1.5 max-h-60 overflow-y-auto">
                        {evidence.map((m, idx) => (
                          <div key={m.id || idx} className="text-xs flex items-baseline gap-2">
                            <span className="font-mono text-[10px] text-[#64748B] flex-shrink-0">
                              {m.senderUid === rep.reportedUid ? 'REPORTED' : 'REPORTER'} ({m.timestamp || '—'}):
                            </span>
                            <span className="text-[#0F172A]">{m.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Deletion Feedback Audit */}
        <section className="card-elevated rounded-xl p-6 space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#0F172A]">
            Deleted Account Feedback ({feedbackList.length})
          </h2>
          {feedbackList.length === 0 ? (
            <p className="text-xs text-[#64748B]">No account deletion feedback recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {feedbackList.map((f) => (
                <div key={f.id} className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0F172A]">{f.reason}</span>
                    <span className="text-[#64748B]">{f.safetyRating}</span>
                  </div>
                  {f.improvement && <p className="text-xs text-[#475569]">&ldquo;{f.improvement}&rdquo;</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
