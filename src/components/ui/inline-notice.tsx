"use client";

import type { ReactNode } from "react";
import styles from "./inline-notice.module.css";

export type NoticeTone = "error" | "success" | "warning" | "info";

type InlineNoticeProps = Readonly<{
  tone: NoticeTone;
  children: ReactNode;
  className?: string;
}>;

export function InlineNotice({ tone, children, className }: InlineNoticeProps) {
  const role = tone === "error" ? "alert" : "status";
  const classes = [styles.notice, styles[tone], className].filter(Boolean).join(" ");

  return <div className={classes} role={role}>{children}</div>;
}
