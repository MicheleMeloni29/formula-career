"use client";

import Image from "next/image";
import { getTeamLogoPath } from "@/app/_lib/game/data";

type TeamLogoProps = {
  teamName: string;
  className?: string;
  size?: "sm" | "md" | "lg";
};

const sizeClasses = {
  sm: "h-6 w-6",
  md: "h-11 w-11",
  lg: "h-14 w-14",
} as const;

const imageSizes = {
  sm: 24,
  md: 44,
  lg: 56,
} as const;

export function TeamLogo({
  teamName,
  className = "",
  size = "md",
}: TeamLogoProps) {
  const logoPath = getTeamLogoPath(teamName);

  if (!logoPath) {
    return <FallbackLogo className={className} size={size} teamName={teamName} />;
  }

  return (
    <span
      aria-label={`Logo ${teamName}`}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-white/10 bg-white p-1 ${sizeClasses[size]} ${className}`}
      role="img"
      title={teamName}
    >
      <Image
        alt=""
        className="object-contain"
        height={imageSizes[size]}
        src={logoPath}
        width={imageSizes[size]}
      />
    </span>
  );
}

function FallbackLogo({
  className,
  size,
  teamName,
}: {
  className: string;
  size: NonNullable<TeamLogoProps["size"]>;
  teamName: string;
}) {
  const initials = getInitials(teamName);

  return (
    <span
      aria-label={`Team ${teamName}`}
      className={`inline-flex shrink-0 items-center justify-center border border-cyan-300/50 bg-cyan-300/10 font-mono text-[0.48rem] font-bold text-cyan-100 ${sizeClasses[size]} ${className}`}
      role="img"
      title={teamName}
    >
      {initials}
    </span>
  );
}

function getInitials(teamName: string) {
  const words = teamName
    .replace(/\b(racing|motorsport|formula|team)\b/gi, "")
    .trim()
    .split(/\s+/);

  return (
    words.length === 1
      ? words[0].slice(0, 3)
      : words
          .slice(0, 3)
          .map((word) => word[0])
          .join("")
  ).toUpperCase();
}
