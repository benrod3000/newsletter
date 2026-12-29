import { signupDestination, takeSetup } from "../lib/signup-setup";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

export default function OAuthCallbackPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);

  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const setup = takeSetup();
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    // Only consume a complete, unambiguous workspace response. Never infer a role.
    const field = (name) => {
      const values = params.getAll(name);
      return values.length === 1 && values[0].trim() ? values[0] : null;
    };
    const token = field("token");
    const workspaceId = field("workspaceId");
    const email = field("email");
    const role = field("role");

    if (token && workspaceId && email && ["owner", "editor", "viewer"].includes(role)) {
      setAuth({ token, workspaceId, email, role });
      navigate(signupDestination(setup, role), { replace: true });
    } else {
      navigate("/login?oauth_error=missing_params", { replace: true });
    }
  }, [navigate, setAuth]);

  return (
    <main className="min-h-screen bg-brutal-bg flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="h-4 w-4 bg-brutal-fg animate-pulse mx-auto" />
        <p className="text-xs font-bold uppercase tracking-wider text-brutal-muted">Completing sign in...</p>
      </div>
    </main>
  );
}
