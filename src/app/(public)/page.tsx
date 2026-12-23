import Link from "next/link";
import { DEMO_LINK, HERO_PHOTO } from "@/features/site/config";
import { HeroArt } from "@/features/site/hero-art";
import { ThemeToggle } from "@/features/theme/theme-toggle";

const steps = [
  { title: "The guest scans", text: "Each table has its own QR code. The menu opens in the phone's browser, with no app to install." },
  { title: "The kitchen sees it", text: "The order appears on the kitchen screen with a sound, and staff move it from new to ready." },
  { title: "You see the day", text: "Order history and daily totals are there when you close." },
];

// Invented example orders, shown to explain the screen. Labelled "Sample" on the page.
const tickets = [
  { stage: "New", table: "07", lines: ["2 × Paneer Pakoda", "1 × Masala Chai"], rule: "border-warm" },
  { stage: "Cooking", table: "03", lines: ["1 × Poha", "2 × Coffee"], rule: "border-muted" },
  { stage: "Ready", table: "11", lines: ["1 × Sabudana Vada"], rule: "border-accent" },
];

export default function HomePage() {
  return (
    <div className="room">
      <div className="mx-auto max-w-6xl px-5 sm:px-10">
        <header className="flex min-h-20 flex-wrap items-center gap-x-6 gap-y-2 py-3">
          <span className="mr-auto font-serif text-2xl">RestaurantOS</span>
          <a href="#how" className="hidden sm:block">How it works</a>
          <a href="#kitchen" className="hidden sm:block">Kitchen</a>
          <ThemeToggle />
          <Link href="/login" className="font-semibold">Log in</Link>
        </header>

        <main>
          <section className="grid items-end gap-10 py-8 md:grid-cols-2 md:py-14">
            <div className="space-y-7">
              <h1 className="enter font-serif text-6xl leading-none tracking-tight sm:text-7xl lg:text-8xl">
                A calmer <em>dinner service.</em>
              </h1>
              <p className="enter enter-2 max-w-md text-lg text-muted">
                Guests order from the table. The kitchen sees it at once. You see how the day went.
              </p>
              <div className="enter enter-3 flex flex-wrap gap-3">
                {DEMO_LINK && <a href={DEMO_LINK} className="pill">Book a demo</a>}
                <a href="#how" className="pill-quiet">See how it works</a>
              </div>
            </div>
            <div className="arch unveil relative h-80 overflow-hidden bg-line sm:h-[30rem]">
              {HERO_PHOTO ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={HERO_PHOTO} alt="" className="size-full object-cover" />
              ) : (
                <HeroArt />
              )}
            </div>
          </section>

          <section id="how" className="on-scroll grid gap-10 border-t border-line py-20 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.title}>
                <h2 className="font-serif text-4xl">{step.title}</h2>
                <p className="mt-3 text-muted">{step.text}</p>
              </div>
            ))}
          </section>

          <section id="kitchen" className="on-scroll border-t border-line py-20">
            <h2 className="max-w-2xl font-serif text-5xl">One glance tells the kitchen what comes next.</h2>
            <p className="mt-4 text-sm text-muted">Sample orders</p>
            <ul className="mt-6 grid gap-5 md:grid-cols-3">
              {tickets.map((ticket) => (
                <li key={ticket.table} className={`border-t-2 pt-3 ${ticket.rule}`}>
                  <p className="font-serif text-3xl">{ticket.stage}</p>
                  <div className="mt-3 rounded-lg border border-line bg-panel p-5">
                    <p className="text-3xl font-semibold">Table {ticket.table}</p>
                    <ul className="mt-3 text-lg">
                      {ticket.lines.map((line) => <li key={line}>{line}</li>)}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </main>

        <footer className="flex flex-wrap gap-6 border-t border-line py-10 text-sm text-muted">
          <span className="mr-auto">RestaurantOS</span>
          <Link href="/login">Staff and owner login</Link>
          <Link href="/kitchen">Kitchen screen</Link>
        </footer>
      </div>
    </div>
  );
}
