import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

export default function MobileMenu({
  open,
  setOpen,
}) {

  const links = [
    "Features",
    "How it Works",
    "Products",
    "About",
  ];

  return (

    <AnimatePresence>

      {open && (

        <motion.div

          initial={{x:"100%"}}

          animate={{x:0}}

          exit={{x:"100%"}}

          transition={{duration:0.35}}

          className="fixed inset-0 z-50 bg-white"

        >

          <div className="flex justify-between items-center p-8 border-b">

            <h2 className="text-2xl font-bold">
              Menu
            </h2>

            <button

              onClick={()=>setOpen(false)}

              className="text-4xl"

            >

              ×

            </button>

          </div>

          <div className="flex flex-col mt-12 px-8 gap-8">

            {links.map(link=>(

              <a

                key={link}

                href={`#${link.toLowerCase().replaceAll(" ","")}`}

                className="text-xl font-semibold"

                onClick={()=>setOpen(false)}

              >

                {link}

              </a>

            ))}

            <Link

              to="/login"

              className="bg-slate-900 text-white rounded-xl py-4 text-center font-semibold"

            >

              Login

            </Link>

          </div>

        </motion.div>

      )}

    </AnimatePresence>

  );

}