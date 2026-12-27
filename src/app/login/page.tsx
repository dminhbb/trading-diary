import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { AppLogo } from "@/components/ui/AppLogo";
import styles from "./login.module.css";
import { TradingBackdrop } from "./TradingBackdrop";

export const metadata: Metadata = { title: "Đăng nhập · Trading Diary" };

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <div className={styles.scene}>
        <TradingBackdrop />
      </div>
      <div className={styles.card}>
        <AppLogo size={52} className={styles.logo} />
        <h1 className={styles.title}>Trading Diary</h1>
        <LoginForm />
      </div>
    </main>
  );
}
