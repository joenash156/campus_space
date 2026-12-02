import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <span aria-hidden className="block h-16 w-2 rounded-full bg-unknown" />
      <h1 className="mt-6 text-3xl font-extrabold tracking-[-0.02em]">We can&apos;t find that room</h1>
      <p className="mt-2 text-ink-soft">The link may be out of date, or the room was removed from the directory.</p>
      <Link
        href="/"
        className="mt-6 inline-flex h-10 items-center rounded-[var(--radius-control)] bg-sign px-4 font-semibold text-white hover:bg-sign-hover"
      >
        Browse all spaces
      </Link>
    </div>
  );
}
