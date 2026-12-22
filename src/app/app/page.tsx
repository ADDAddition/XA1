"use client";

import { WorkspaceApp } from "@/components/workspace/workspace-app";
import { WorkspaceProvider } from "@/lib/store";

export default function AppPage() {
  return (
    <WorkspaceProvider>
      <WorkspaceApp />
    </WorkspaceProvider>
  );
}
