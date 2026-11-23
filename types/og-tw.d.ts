// next/og (Satori) görsellerinde Tailwind sınıfları `tw` niteliğiyle verilir.
import "react";

declare module "react" {
  interface HTMLAttributes<T> {
    tw?: string;
  }
}
