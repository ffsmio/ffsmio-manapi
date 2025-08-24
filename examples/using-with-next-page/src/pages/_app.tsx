import { AuthProvider } from "@/components/auth/provider";
import "@/styles/globals.css";
import { ApiManageProvider } from "@ffsm/manapi/react";
import type { AppProps } from "next/app";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <ApiManageProvider>
      <AuthProvider>
        <Component {...pageProps} />
      </AuthProvider>
    </ApiManageProvider>
  );
}
