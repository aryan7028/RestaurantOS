import Link from "next/link";

type PlaceholderPageProps = {
  title: string;
  description: string;
  milestone: number;
};

// A temporary screen. Each one is replaced when its milestone is built.
export function PlaceholderPage({ title, description, milestone }: PlaceholderPageProps) {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <p className="text-sm font-semibold text-brand">Not built yet: milestone {milestone}</p>
      <h1 className="mt-2 text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-lg">{description}</p>
      <Link href="/" className="mt-8 inline-block underline">
        Back to home
      </Link>
    </main>
  );
}
