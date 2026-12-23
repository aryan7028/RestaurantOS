import Link from "next/link";
import { LoginForm } from "@/features/auth/login-form";
import { ThemeToggle } from "@/features/theme/theme-toggle";

export default function LoginPage() {
  return (
    <div className="room flex flex-col">
      <header className="flex min-h-20 items-center justify-between px-5 sm:px-10">
        <Link href="/" className="font-serif text-2xl">RestaurantOS</Link>
        <ThemeToggle />
      </header>
      <main className="enter mx-auto my-auto w-full max-w-sm px-5 py-12">
        <h1 className="font-serif text-6xl">Welcome back.</h1>
        <p className="mt-3 mb-8 text-muted">Log in to your restaurant.</p>
        <LoginForm />
      </main>
    </div>
  );
}
