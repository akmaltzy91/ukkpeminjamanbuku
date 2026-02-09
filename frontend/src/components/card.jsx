import { motion } from "framer-motion";

export default function Card({
  children,
  className = "",
  whileHover = true,
  ...props
}) {
  return (
    <motion.div
      className={`bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl shadow-lg overflow-hidden border border-gray-700 ${className}`}
      whileHover={
        whileHover
          ? {
              y: -5,
              boxShadow:
                "0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.2)",
            }
          : {}
      }
      transition={{ duration: 0.3 }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function CardHeader({ children, className = "" }) {
  return (
    <div className={`px-6 py-5 border-b border-gray-700 ${className}`}>
      {children}
    </div>
  );
}

export function CardBody({ children, className = "" }) {
  return <div className={`px-6 py-5 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = "" }) {
  return (
    <div
      className={`px-6 py-4 bg-gray-700/50 border-t border-gray-700 ${className}`}
    >
      {children}
    </div>
  );
}
