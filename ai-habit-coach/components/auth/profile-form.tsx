"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfileAction } from "@/lib/actions/profile";

export function ProfileForm({ displayName, timezone }: { displayName: string; timezone: string }) {
  const [isPending, startTransition] = React.useTransition();

  return (
    <form
      className="space-y-4"
      action={(formData) => {
        startTransition(async () => {
          const result = await updateProfileAction(formData);
          if (result?.error) toast.error(result.error);
          else toast.success("Profile updated");
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="displayName">Display name</Label>
        <Input id="displayName" name="displayName" defaultValue={displayName} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="timezone">Timezone</Label>
        <Input id="timezone" name="timezone" defaultValue={timezone} placeholder="e.g. Asia/Kolkata" />
      </div>
      <Button type="submit" loading={isPending}>
        Save changes
      </Button>
    </form>
  );
}
