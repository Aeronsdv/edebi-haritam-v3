"use client";

import { CircleArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

type BackButtonProps = {
  fallbackUrl?: string; // Opsiyonel olarak, geçmiş yoksa yönlendirilecek URL
};

const BackButton = ({ fallbackUrl = "/" }: BackButtonProps) => {
  const router = useRouter();

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackUrl);
    }
  };

  return (
    <button
      onClick={handleBack}
      className="p-3 flex items-center gap-2 bg-blue-500/10 text-white rounded-xl hover:bg-blue-600 transition"
    >
      <CircleArrowLeft />
    </button>
  );
};

export default BackButton;
