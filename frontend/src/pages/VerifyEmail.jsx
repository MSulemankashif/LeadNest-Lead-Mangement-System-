import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import api from "../api/axios";

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState("verifying"); // verifying | success | error
  const [message, setMessage] = useState("");

  useEffect(() => {
    const run = async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`);
        setStatus("success");
        setMessage(data.message);
      } catch (err) {
        setStatus("error");
        setMessage(err.message);
      }
    };
    run();
  }, [token]);

  return (
    <AuthLayout>
      {status === "verifying" && (
        <>
          <div className="w-8 h-8 border-2 border-clay border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-stone">Verifying your email…</p>
        </>
      )}
      {status === "success" && (
        <>
          <h1 className="text-2xl font-semibold mb-2 text-moss">Email verified ✓</h1>
          <p className="text-stone text-sm mb-8">{message}</p>
          <Link to="/dashboard" className="btn-primary inline-block">Go to dashboard</Link>
        </>
      )}
      {status === "error" && (
        <>
          <h1 className="text-2xl font-semibold mb-2 text-brick">Verification failed</h1>
          <p className="text-stone text-sm mb-8">{message}</p>
          <Link to="/login" className="btn-ghost inline-block">Back to login</Link>
        </>
      )}
    </AuthLayout>
  );
};

export default VerifyEmail;
