import type { Metadata } from "next";
import { HistoryList } from "./history-list";

export const metadata: Metadata = { title: "Histórico" };

export default function HistoryPage() {
  return <HistoryList />;
}
