import { LoginForm } from "@/features/auth/login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <h1 className="mb-2 text-3xl font-bold">Log in</h1>
      <p className="mb-8">For restaurant owners and managers.</p>
      <LoginForm />
    </main>
  );
}
