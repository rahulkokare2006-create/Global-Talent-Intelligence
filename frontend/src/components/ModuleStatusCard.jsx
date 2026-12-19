import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";

/**
 * Shared starter panel rendered by each of the 4 module workspaces.
 * Verifies live FastAPI router connectivity and displays the active `user_id`.
 */
export default function ModuleStatusCard({
  title,
  owner,
  apiPrefix,
  backendFolder,
  frontendFile,
  activeUser,
  description,
}) {
  const [statusData, setStatusData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiRequest(`${apiPrefix}/status`)
      .then((res) => {
        if (!cancelled) {
          setStatusData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiPrefix]);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
            {owner}
          </span>
          <h2 className="mt-3 text-2xl font-semibold text-white">{title}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-xs">
          <div className="text-slate-400">API Connection</div>
          {error ? (
            <div className="mt-1 font-medium text-rose-400">Offline: {error}</div>
          ) : statusData ? (
            <div className="mt-1 font-medium text-emerald-400">
              Connected ({statusData.data?.prefix})
            </div>
          ) : (
            <div className="mt-1 text-slate-300">Checking...</div>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="text-xs uppercase tracking-wider text-slate-500">
            Backend Folder
          </div>
          <code className="mt-1 block text-sm text-sky-300">{backendFolder}</code>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="text-xs uppercase tracking-wider text-slate-500">
            Frontend Entry
          </div>
          <code className="mt-1 block text-sm text-sky-300">{frontendFile}</code>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="text-xs uppercase tracking-wider text-slate-500">
            Active Shared user_id
          </div>
          <code className="mt-1 block truncate text-xs text-amber-300">
            {activeUser?.user_id || "Loading users..."}
          </code>
        </div>
      </div>
    </section>
  );
}
