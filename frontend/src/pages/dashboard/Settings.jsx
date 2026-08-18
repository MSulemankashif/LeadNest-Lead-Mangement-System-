import { useState } from "react";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";

const Settings = () => {
  const { user, refresh } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.patch("/auth/update-profile", profile);
      await refresh();
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) {
      toast.error("New passwords don't match.");
      return;
    }
    setSavingPw(true);
    try {
      await api.patch("/auth/update-password", {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      toast.success("Password changed.");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile and security." />

      <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl">
        <div className="card p-6">
          <h2 className="font-semibold mb-4">Profile</h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="label">Name</label>
              <input
                className="input-field"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input-field"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input-field bg-parchment" value={user?.email || ""} disabled />
              <p className="text-xs text-stone mt-1">Email changes aren't available yet.</p>
            </div>
            <button type="submit" className="btn-primary" disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save profile"}
            </button>
          </form>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">Change password</h2>
          <form onSubmit={savePassword} className="space-y-4">
            <div>
              <label className="label">Current password</label>
              <input
                type="password"
                required
                className="input-field"
                value={pw.currentPassword}
                onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">New password</label>
              <input
                type="password"
                required
                className="input-field"
                value={pw.newPassword}
                onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Confirm new password</label>
              <input
                type="password"
                required
                className="input-field"
                value={pw.confirm}
                onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
              />
            </div>
            <button type="submit" className="btn-primary" disabled={savingPw}>
              {savingPw ? "Updating…" : "Update password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Settings;
