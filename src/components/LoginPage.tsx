import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api } from "../api";
import { Brand } from "./AppShell";

const loginSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { userId: "", password: "" },
  });

  async function onSubmit(values: LoginValues) {
    setServerError("");
    try {
      await api.login(values.userId, values.password);
      navigate("/dashboard");
    } catch (error) {
      setServerError(
        error instanceof Error ? error.message : "Unable to sign in",
      );
    }
  }

  return (
    <div className="login-page">
      <div className="login-art" aria-hidden="true">
        <div className="art-spark s1">+</div>
        <div className="art-spark s2">○</div>
        <div className="art-person">
          <div className="cap" />
          <div className="head">••</div>
          <div className="body" />
        </div>
        <div className="desk" />
        <div className="laptop" />
      </div>
      <section className="login-panel">
        <form className="login-card" onSubmit={handleSubmit(onSubmit)}>
          <Brand />
          <h1>Login</h1>
          <p>Use your company provided Login credentials</p>
          <label>
            User ID
            <input
              placeholder="Enter User ID"
              autoComplete="username"
              {...register("userId")}
            />
          </label>
          {errors.userId && (
            <span className="error">{errors.userId.message}</span>
          )}
          <label>
            Password
            <input
              type="password"
              placeholder="Enter Password"
              autoComplete="current-password"
              {...register("password")}
            />
          </label>
          {errors.password && (
            <span className="error">{errors.password.message}</span>
          )}
          <button type="button" className="text-link">
            Forgot password?
          </button>
          {serverError && (
            <div className="alert">
              <AlertCircle />
              {serverError}
            </div>
          )}
          <button className="primary wide" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Login"}
          </button>
          <div className="demo-hint">
            Test credentials: vedant-admin / vedant123
          </div>
        </form>
      </section>
    </div>
  );
}
