import { Menu, X } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Logo from "../common/Logo";
import { useAuth } from "../../context/AuthContext";
import { HOME_BY_ROLE } from "../../constants/routes";

const links = [
  { label: "Portals", href: "#portals" },
  { label: "How It Works", href: "#how" },
  { label: "Features", href: "#features" },
  { label: "Tech", href: "#tech" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();

  return (
    <header className="fixed top-0 left-0 w-full z-50 border-b border-gold/15 backdrop-blur-xl bg-base/75">
      <div className="max-w-7xl mx-auto h-20 px-4 sm:px-8 flex items-center justify-between">
        <Logo />

        {/* Desktop Menu */}
        <nav className="hidden lg:flex items-center gap-10">
          {links.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="relative text-gray-300 hover:text-orange-400 transition duration-300 group"
            >
              {item.label}

              <span className="absolute left-1/2 -bottom-2 h-[2px] w-0 -translate-x-1/2 bg-linear-to-r from-yellow-400 via-orange-500 to-purple-500 transition-all duration-300 group-hover:w-full"></span>
            </a>
          ))}
        </nav>

        {/* Desktop Buttons */}
        <div className="hidden lg:flex items-center gap-4">
          {user ? (
            <Link
              to={HOME_BY_ROLE[user.role]}
              className="px-6 py-3 rounded-xl shimmer bg-linear-to-r from-orange-500 to-orange-600 ring-1 ring-gold/40 text-paper font-semibold shadow-lg shadow-orange-500/30"
            >
              Open dashboard →
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-gray-300 hover:text-white transition">
                Login
              </Link>

              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.96 }}>
                <Link
                  to="/register"
                  className="block px-6 py-3 rounded-xl shimmer bg-linear-to-r from-orange-500 to-orange-600 ring-1 ring-gold/40 text-paper font-semibold shadow-lg shadow-orange-500/30"
                >
                  Get Started
                </Link>
              </motion.div>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          className="lg:hidden text-white"
        >
          {menuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:hidden border-t border-gold/15 bg-surface"
        >
          <div className="flex flex-col px-8 py-6 gap-5">
            {links.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="text-gray-300 hover:text-orange-500 transition"
              >
                {item.label}
              </a>
            ))}

            <Link
              to={user ? HOME_BY_ROLE[user.role] : "/register"}
              className="mt-4 bg-orange-500 rounded-xl py-3 text-center text-paper font-semibold"
            >
              {user ? "Dashboard" : "Get Started"}
            </Link>
            {!user && (
              <Link to="/login" className="text-center text-gray-300">
                Login
              </Link>
            )}
          </div>
        </motion.div>
      )}
    </header>
  );
}
