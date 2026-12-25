import Link from "next/link";

/** Link to the other auth page (login or registration), at the bottom of the auth panel. */
export function AuthSwitchLink({
  text,
  href,
  label,
}: {
  text: string;
  href: string;
  label: string;
}) {
  return (
    <p className="flex flex-wrap gap-x-2 text-sm whitespace-nowrap text-black">
      {text}
      <Link href={href} className="text-brand-strong underline underline-offset-2 hover:text-ink">
        {label}
      </Link>
    </p>
  );
}
