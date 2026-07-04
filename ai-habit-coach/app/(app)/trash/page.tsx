import { TrashList } from "@/components/habits/trash-list";

export default function TrashPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Trash</h1>
        <p className="text-sm text-muted-foreground">
          Deleted habits stay here until you restore or permanently remove them.
        </p>
      </div>
      <TrashList />
    </div>
  );
}
