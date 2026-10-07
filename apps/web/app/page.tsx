import { productName } from '@/lib/product-name';

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <h1 className="text-3xl font-semibold tracking-tight">{productName}</h1>
    </main>
  );
}
