import Logo from "../common/Logo";
import Skyline from "../desi/Skyline";

export default function Footer() {
  return (
    <footer className="relative border-t border-gold/15 bg-base-2/80">
      <Skyline moving={false} className="absolute inset-x-0 bottom-full h-32 w-full opacity-80" />
      <div className="jaali pointer-events-none absolute inset-0 opacity-[0.04]" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <Logo />
        <p className="text-sm text-zinc-500">
          Made in India with chai and GenAI. Your resume is embedded locally; it never trains anyone's model.
        </p>
        <p className="text-sm text-zinc-600">© {new Date().getFullYear()} Naukri Lagwa Do</p>
      </div>
    </footer>
  );
}
