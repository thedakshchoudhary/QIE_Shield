"use client";

import { motion } from "framer-motion";
import { FiLoader } from "react-icons/fi";

interface ButtonProps {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit" | "reset";
}

export default function Button({
  children,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled = false,
  onClick,
  className = "",
  type = "button",
}: ButtonProps) {
  const baseStyles = "font-semibold rounded-xl transition-all duration-300 flex items-center justify-center space-x-2";
  
  const variantStyles = {
    primary: "bg-gradient-to-r from-qie-primary to-qie-secondary text-white hover:shadow-qie hover:scale-105 active:scale-95",
    secondary: "bg-transparent border border-qie-primary text-qie-primary hover:bg-qie-primary/20",
    ghost: "bg-transparent text-gray-400 hover:text-white hover:bg-white/5",
  };

  const sizeStyles = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg",
  };

  const isDisabled = disabled || isLoading;

  return (
    <motion.button
      whileHover={isDisabled ? {} : { scale: 1.02 }}
      whileTap={isDisabled ? {} : { scale: 0.98 }}
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`
        ${baseStyles}
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${isDisabled ? "opacity-50 cursor-not-allowed" : ""}
        ${className}
      `}
    >
      {isLoading && <FiLoader className="w-5 h-5 animate-spin" />}
      <span>{children}</span>
    </motion.button>
  );
}
