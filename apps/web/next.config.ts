import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_LOCAL_ONLY: process.env.NEXT_PUBLIC_LOCAL_ONLY ??
      (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_API_URL ? "1" : "0"),
  },
  reactStrictMode: true,
  output: process.env.NEXT_OUTPUT_STANDALONE === "1" ? "standalone" : undefined,
};

export default withNextIntl(nextConfig);
