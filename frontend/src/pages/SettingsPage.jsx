import { useState } from "react";
import { Lock, Settings as SettingsIcon, Shield, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function SettingsPage() {
  const { currentUser, settingsState, updateSettings } = useAuth();
  const [savedMsg, setSavedMsg] = useState("");

  function handleSave(e) {
    e.preventDefault();
    setSavedMsg("Settings saved locally (demo mode).");
    setTimeout(() => setSavedMsg(""), 2500);
  }

  return (
    <div className="mx-auto max-w-[820px] px-4 py-6 space-y-5">
      <div className="rounded-lg border border-[#D9DDE3] bg-white p-5">
        <h1 className="flex items-center gap-2 text-xl font-semibold text-[#191919]">
          <SettingsIcon className="h-5 w-5 text-[#0A66C2]" />
          Account, Profile & Privacy Settings
        </h1>
        <p className="mt-1 text-xs text-[#666666]">
          Manage account preferences for {currentUser.name} ({currentUser.role}).
        </p>
      </div>

      {savedMsg && (
        <div className="rounded border border-[#188038]/30 bg-[#E6F4EA] px-4 py-2 text-xs font-medium text-[#188038]">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#191919]">
            <User className="h-4 w-4 text-[#0A66C2]" />
            Account Information
          </h2>
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="block text-[#666666]">Name</label>
              <input
                readOnly
                value={currentUser.name}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2 text-[#191919]"
              />
            </div>
            <div>
              <label className="block text-[#666666]">Email</label>
              <input
                readOnly
                value={currentUser.email}
                className="mt-1 w-full rounded border border-[#D9DDE3] bg-[#F8F9FA] px-3 py-2 text-[#191919]"
              />
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#191919]">
            <Lock className="h-4 w-4 text-[#0A66C2]" />
            Privacy & Discovery Controls
          </h2>
          <label className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
            <span>Allow recruiters to discover my profile via verified skills</span>
            <input
              type="checkbox"
              checked={settingsState.recruiterDiscoveryEnabled}
              onChange={(e) => updateSettings({ recruiterDiscoveryEnabled: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
            <span>Show public profile on leaderboard and search</span>
            <input
              type="checkbox"
              checked={settingsState.publicProfileVisible}
              onChange={(e) => updateSettings({ publicProfileVisible: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
            <span>Display Total Points & Overall Rank alongside profile</span>
            <input
              type="checkbox"
              checked={settingsState.showTotalPointsPublicly}
              onChange={(e) => updateSettings({ showTotalPointsPublicly: e.target.checked })}
            />
          </label>
        </section>

        <section className="rounded-lg border border-[#D9DDE3] bg-white p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#191919]">
            <Shield className="h-4 w-4 text-[#0A66C2]" />
            Notification Preferences
          </h2>
          <label className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
            <span>Verification & points awarded updates</span>
            <input
              type="checkbox"
              checked={settingsState.emailNotifications}
              onChange={(e) => updateSettings({ emailNotifications: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between rounded border border-[#D9DDE3] bg-[#F8F9FA] p-3 text-xs">
            <span>Assessment & ranking change alerts</span>
            <input
              type="checkbox"
              checked={settingsState.assessmentReminders}
              onChange={(e) => updateSettings({ assessmentReminders: e.target.checked })}
            />
          </label>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded bg-[#0A66C2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#004182]"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
