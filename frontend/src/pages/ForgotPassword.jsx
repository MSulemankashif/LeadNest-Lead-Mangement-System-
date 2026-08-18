import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import AuthLayout from "../components/AuthLayout";
import api from "../api/axios";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout>
        <h1 className="text-2xl font-semibold mb-2">Check your inbox</h1>
        <p className="text-stone text-sm mb-8">
          If <span className="text-ink font-medium">{email}</span> is registered, we've sent a link to reset the password. It expires in 1 hour.
        </p>
        <Link to="/login" className="btn-ghost inline-block">Back to login</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold mb-1">Reset your password</h1>
      <p className="text-stone text-sm mb-8">Enter the email on your account and we'll send a reset link.</p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="email">Work email</label>
          <input
            id="email"
            type="email"
            required
            className="input-field"
            placeholder="you@youragency.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Sending…" : "Send reset link"}
        </button>
      </form>

      <p className="mt-8 text-sm text-stone text-center">
        <Link to="/login" className="text-clay font-medium hover:underline">Back to login</Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPassword;
