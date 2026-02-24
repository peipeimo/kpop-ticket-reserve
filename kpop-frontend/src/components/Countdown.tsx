import { useState, useEffect } from "react";

interface CountdownProps {
  targetDate: string;
  onComplete?: () => void;
  size?: "sm" | "md" | "lg";
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

function calcTimeLeft(target: string): TimeLeft {
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    total: diff,
  };
}

export function Countdown({ targetDate, onComplete, size = "md" }: CountdownProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calcTimeLeft(targetDate));

  useEffect(() => {
    const timer = setInterval(() => {
      const tl = calcTimeLeft(targetDate);
      setTimeLeft(tl);
      if (tl.total <= 0 && onComplete) {
        onComplete();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate, onComplete]);

  if (timeLeft.total <= 0) {
    return (
      <span className="text-green-400 font-bold animate-pulse">
        TICKETS LIVE!
      </span>
    );
  }

  const sizeClasses = {
    sm: "text-xs gap-1",
    md: "text-sm gap-2",
    lg: "text-2xl gap-3",
  };

  const boxClasses = {
    sm: "w-10 h-10 text-xs",
    md: "w-14 h-14 text-sm",
    lg: "w-20 h-20 text-lg",
  };

  const labelClasses = {
    sm: "text-[10px]",
    md: "text-xs",
    lg: "text-sm",
  };

  const units = [
    { value: timeLeft.days, label: "Days" },
    { value: timeLeft.hours, label: "Hrs" },
    { value: timeLeft.minutes, label: "Min" },
    { value: timeLeft.seconds, label: "Sec" },
  ];

  return (
    <div className={`flex items-center ${sizeClasses[size]}`}>
      {units.map((unit) => (
        <div key={unit.label} className="flex flex-col items-center">
          <div
            className={`${boxClasses[size]} rounded-lg bg-gradient-to-b from-purple-900/50 to-black/50 border border-purple-500/30 flex items-center justify-center font-mono font-bold text-purple-300`}
          >
            {String(unit.value).padStart(2, "0")}
          </div>
          <span className={`${labelClasses[size]} text-muted-foreground mt-1`}>
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
}
