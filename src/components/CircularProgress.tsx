import { motion } from "framer-motion";
import { Star } from "lucide-react";
import logoAppSnf from "@/assets/logo-app-snf.webp";

interface CircularProgressProps {
  progress: number;
  avatarUrl?: string;
  size?: number;
}

export function CircularProgress({ 
  progress, 
  avatarUrl = logoAppSnf,
  size = 120 
}: CircularProgressProps) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  // Posições das 6 estrelas
  const starPositions = [
    { top: "10%", left: "50%" },
    { top: "25%", left: "15%" },
    { top: "25%", left: "85%" },
    { top: "75%", left: "15%" },
    { top: "75%", left: "85%" },
    { top: "90%", left: "50%" }
  ];

  return (
    <div 
      className="relative flex justify-center items-center group"
      style={{ width: size, height: size }}
    >
      {/* SVG - Círculos de Progresso */}
      <svg 
        width={size} 
        height={size} 
        className="transform -rotate-90"
      >
        {/* Gradiente */}
        <defs>
          <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>

        {/* Círculo de Fundo (Cinza) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
        />

        {/* Círculo de Progresso (Gradiente Azul) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="url(#progressGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: strokeDashoffset,
            filter: "drop-shadow(0 0 6px rgba(59, 130, 246, 0.5))",
            transition: "stroke-dashoffset 0.5s ease-in-out"
          }}
        />
      </svg>

      {/* Conteúdo Central (Avatar + Estrelas) */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        {/* Estrelas Animadas (visíveis no hover) */}
        {starPositions.map((pos, index) => (
          <motion.div
            key={index}
            className="absolute pointer-events-none opacity-0 group-hover:opacity-100"
            style={{ 
              top: pos.top,
              left: pos.left,
              transform: "translate(-50%, -50%)"
            }}
            initial={{ scale: 0, rotate: 0 }}
            whileHover={{ scale: 1, rotate: 360 }}
            transition={{ 
              duration: 0.6, 
              delay: index * 0.1,
              ease: "easeOut"
            }}
          >
            <Star className="w-2.5 h-2.5 text-yellow-400 fill-yellow-400 drop-shadow-[0_0_2px_rgba(250,204,21,0.4)]" />
          </motion.div>
        ))}

        {/* Avatar Central */}
        <div className="relative w-20 h-20 rounded-full overflow-hidden shadow-lg border-2 border-white transition-transform duration-300 group-hover:scale-105">
          <img
            src={avatarUrl}
            alt="Avatar"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
