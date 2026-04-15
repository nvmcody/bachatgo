import { useEffect, useState } from "react";
import { Sidebar } from "../components/Sidebar";
import { apiFetch, clearApiBaseUrlOverride, getApiBaseUrl, getStoredUser, setApiBaseUrlOverride } from "../lib/api";
import { isNativeAndroid } from "../lib/mobileSms";

type UserProfile = {
  name: string;
  email: string;
  occupationType: string;
  monthlyIncome: number;
  annualIncome: number;
  budgetPreference: string;
  savingsGoalRate: number;
};

export function Profile() {
  const [profile, setProfile] = useState<UserProfile>({
    name: "",
    email: "",
    occupationType: "student",
    monthlyIncome: 0,
    annualIncome: 0,
    budgetPreference: "monthly",
    savingsGoalRate: 20,
  });
  const [mobileApiBaseUrl, setMobileApiBaseUrl] = useState("");
  const user = getStoredUser();
  const nativeAndroid = isNativeAndroid();

  useEffect(() => {
    apiFetch<UserProfile>("/auth/me")
      .then((data) => setProfile(data))
      .catch((error) => console.error(error));
    setMobileApiBaseUrl(getApiBaseUrl());
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const updated = await apiFetch<UserProfile>("/auth/me", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...profile,
        annualIncome: Number(profile.monthlyIncome || 0) * 12,
      }),
    });

    localStorage.setItem(
      "user",
      JSON.stringify({
        ...user,
        ...updated,
        id: user.id,
      })
    );

    setProfile(updated);
    alert("Profile updated");
  };

  const handleSaveMobileApiUrl = () => {
    setApiBaseUrlOverride(mobileApiBaseUrl);
    alert("Mobile API URL saved");
  };

  const handleResetMobileApiUrl = () => {
    clearApiBaseUrlOverride();
    setMobileApiBaseUrl(getApiBaseUrl());
    alert("Mobile API URL reset");
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="flex-1 p-4 pt-24 sm:p-6 sm:pt-24 lg:p-8 lg:pt-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="mb-8 text-3xl font-bold">Profile</h1>

          <form onSubmit={handleSave} className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Email</label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full rounded-lg border border-border bg-accent/50 px-4 py-3 text-muted-foreground outline-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Occupation Type</label>
                <select
                  value={profile.occupationType}
                  onChange={(e) => setProfile({ ...profile, occupationType: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="student">Student</option>
                  <option value="salaried">Salaried worker</option>
                  <option value="self-employed">Self-employed</option>
                  <option value="freelancer">Freelancer</option>
                  <option value="unemployed">Not earning right now</option>
                  <option value="unspecified">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Monthly Income</label>
                <input
                  type="number"
                  min="0"
                  value={profile.monthlyIncome}
                  onChange={(e) => setProfile({ ...profile, monthlyIncome: Number(e.target.value) })}
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Default Budget Timeline</label>
                <select
                  value={profile.budgetPreference}
                  onChange={(e) => setProfile({ ...profile, budgetPreference: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Savings Goal %</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={profile.savingsGoalRate}
                  onChange={(e) => setProfile({ ...profile, savingsGoalRate: Number(e.target.value) })}
                  className="w-full rounded-lg border border-border bg-background px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {nativeAndroid && (
              <div className="rounded-xl border border-primary/20 bg-primary/10 p-4">
                <p className="mb-3 text-sm text-foreground">
                  Mobile app server URL. Use `http://10.0.2.2:5000/api` on the Android emulator, or your computer's LAN IP like `http://192.168.1.20:5000/api` on a real phone.
                </p>
                <input
                  type="text"
                  value={mobileApiBaseUrl}
                  onChange={(e) => setMobileApiBaseUrl(e.target.value)}
                  className="w-full rounded-lg border border-border bg-card px-4 py-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleSaveMobileApiUrl}
                    className="rounded-lg border border-primary/30 bg-card px-4 py-2 text-sm transition-colors hover:bg-accent"
                  >
                    Save Mobile API URL
                  </button>
                  <button
                    type="button"
                    onClick={handleResetMobileApiUrl}
                    className="rounded-lg border border-border px-4 py-2 text-sm transition-colors hover:bg-accent"
                  >
                    Reset to Default
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="rounded-lg bg-primary px-6 py-3 text-white transition-colors hover:opacity-90"
            >
              Save Profile
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
