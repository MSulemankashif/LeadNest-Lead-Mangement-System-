import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const [form, setForm] = useState({
    agencyName: "",
    name: "",
    email: "",
    phone: "",
    city: "Karachi",
    password: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      toast.success("Workspace created — check your email to verify.");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold mb-1">Create your workspace</h1>
      <p className="text-stone text-sm mb-8">Set up your agency on LeadNest in under a minute.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label" htmlFor="agencyName">Agency name</label>
          <input
            id="agencyName"
            required
            className="input-field"
            placeholder="e.g. Al-Habib Estates"
            value={form.agencyName}
            onChange={update("agencyName")}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="name">Your name</label>
            <input
              id="name"
              required
              className="input-field"
              placeholder="Full name"
              value={form.name}
              onChange={update("name")}
            />
          </div>
          <div>
            <label className="label" htmlFor="city">City</label>
            <input
              id="city"
              className="input-field"
              placeholder="Karachi"
              value={form.city}
              onChange={update("city")}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="email">Work email</label>
          <input
            id="email"
            type="email"
            required
            className="input-field"
            placeholder="you@youragency.com"
            value={form.email}
            onChange={update("email")}
          />
        </div>

        <div>
          <label className="label" htmlFor="phone">Phone (optional)</label>
          <input
            id="phone"
            className="input-field"
            placeholder="03xx-xxxxxxx"
            value={form.phone}
            onChange={update("phone")}
          />
        </div>

        <div>
          <label className="label" htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            required
            className="input-field"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={update("password")}
          />
        </div>

        <button type="submit" className="btn-primary w-full !mt-6" disabled={submitting}>
          {submitting ? "Creating workspace…" : "Create workspace"}
        </button>
      </form>

      <p className="mt-8 text-sm text-stone text-center">
        Already have a workspace?{" "}
        <Link to="/login" className="text-clay font-medium hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
