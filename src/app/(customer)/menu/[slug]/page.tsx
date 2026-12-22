import { Suspense } from "react";
import { PlaceholderPage } from "@/components/placeholder-page";

// [slug] is the changing part of the address, e.g. /menu/demo-cafe
export default function MenuPage({ params }: PageProps<"/menu/[slug]">) {
  // Suspense shows the fallback while the address-dependent part loads.
  return (
    <Suspense fallback={<p className="p-6">Loading menu...</p>}>
      <MenuContent params={params} />
    </Suspense>
  );
}

async function MenuContent({ params }: Pick<PageProps<"/menu/[slug]">, "params">) {
  const { slug } = await params;

  return (
    <PlaceholderPage
      title="Customer menu"
      description={`The menu for "${slug}" will appear here.`}
      milestone={7}
    />
  );
}
