"use server";

import Image from "next/image";

type Variant = {
  title?: string;
  sku?: number;
  inStock?: boolean;
  price?: {
    price?: { amount?: number; currency?: string; displayValue?: string };
    rrp?: { displayValue?: string };
  };
};

async function fetchVariants(sku = 11654605) {
  const url = "https://www.myprotein.co.in/api/operation/ProductVariants/";
  const body = {
    operationName: "ProductVariants",
    variables: {
      sku,
      currency: "INR",
      shippingDestination: "IN",
      buyNowPayLater: false,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify(body),
    // always fetch fresh on server render while developing
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Failed to fetch variants: ${res.status} ${res.statusText} ${text}`);
  }

  const json = await res.json().catch(() => ({}));
  const variants: Variant[] = json?.data?.product?.variants ?? [];
  return variants;
}

function formatPrice(v: Variant) {
  return v?.price?.price?.displayValue ?? v?.price?.price?.amount?.toString() ?? "—";
}

function numericAmount(v: Variant) {
  return v?.price?.price?.amount ?? Number.POSITIVE_INFINITY;
}

export default async function Home() {
  let variants: Variant[] = [];
  let error: string | null = null;

  try {
    variants = await fetchVariants();
  } catch (err: any) {
    error = err?.message ?? String(err);
  }

  const cheapest = variants.length
    ? variants.reduce((best, cur) => (numericAmount(cur) < numericAmount(best) ? cur : best), variants[0])
    : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-start py-16 px-6 bg-white dark:bg-black sm:items-start">
        <header className="flex w-full items-center justify-between">
          <div className="flex items-center gap-4">
            <Image className="dark:invert" src="/next.svg" alt="logo" width={80} height={18} priority />
            <h1 className="text-xl font-semibold text-black dark:text-zinc-50">Product Variant Prices</h1>
          </div>
        </header>

        <section className="mt-8 w-full max-w-3xl">
          {error ? (
            <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">Error: {error}</div>
          ) : (
            <>
              <div className="mb-4 rounded-md bg-zinc-100 p-4 text-sm text-zinc-800 dark:bg-zinc-900">
                Showing {variants.length} variant{variants.length !== 1 ? "s" : ""} fetched from ProductVariants API.
              </div>

              {cheapest ? (
                <div className="mb-6 w-full rounded-md border border-dashed border-green-300 p-4">
                  <strong>Cheapest variant:</strong>
                  <div className="mt-2 text-sm">
                    <div>{cheapest?.title}</div>
                    <div className="text-lg font-semibold">{formatPrice(cheapest)}</div>
                    <div className="text-xs text-zinc-600">SKU: {cheapest?.sku}</div>
                  </div>
                </div>
              ) : null}

              <ul className="grid w-full gap-3 sm:grid-cols-2">
                {variants.map((v, i) => (
                  <li key={v.sku ?? i} className="rounded-md border p-4">
                    <div className="text-sm text-zinc-700 dark:text-zinc-300">{v.title ?? "Untitled"}</div>
                    <div className="mt-2 text-lg font-medium">{formatPrice(v)}</div>
                    <div className="mt-1 text-xs text-zinc-500">RRP: {v.price?.rrp?.displayValue ?? "—"}</div>
                    <div className="mt-1 text-xs text-zinc-500">SKU: {v.sku ?? "—"}</div>
                    <div className="mt-2 text-xs">{v.inStock ? "In stock" : "Out of stock"}</div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
