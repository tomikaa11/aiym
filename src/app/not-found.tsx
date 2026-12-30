import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="text-lg">Nincs ilyen oldal.</p>
      <Link href="/" className="mt-4 inline-block text-aqua-300">
        Vissza az áttekintéshez
      </Link>
    </div>
  );
}
