import { Inbox } from "lucide-react";

export default function EmptyState({ message = "No data found", action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 py-16 text-gray-400">
      <Inbox className="mb-3 h-12 w-12" />
      <p className="text-sm">{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
