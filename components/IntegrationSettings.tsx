"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as Select from "@radix-ui/react-select";
import {
  AlertCircle,
  Check,
  ChevronsUpDown,
  Info,
  LoaderCircle,
  Save,
  X,
} from "lucide-react";
import type { TicketingIntegrationSettings } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface IntegrationSettingsProps {
  initialSettings: TicketingIntegrationSettings;
}

type IntegrationFormState = {
  enabled: boolean;
  provider: TicketingIntegrationSettings["provider"];
  apiBaseUrl: string;
  apiToken: string;
  projectKey: string;
  defaultAssigneeEmail: string;
};

export function IntegrationSettings({ initialSettings }: IntegrationSettingsProps) {
  const [formState, setFormState] = useState<IntegrationFormState>({
    enabled: initialSettings.enabled,
    provider: initialSettings.provider,
    apiBaseUrl: initialSettings.apiBaseUrl,
    apiToken: initialSettings.apiToken,
    projectKey: initialSettings.projectKey,
    defaultAssigneeEmail: initialSettings.defaultAssigneeEmail,
  });
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveSettings() {
    setSaving(true);
    setSavedMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/integrations/ticketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });

      const payload = (await response.json()) as {
        error?: string;
        settings?: TicketingIntegrationSettings;
      };

      if (!response.ok || !payload.settings) {
        throw new Error(payload.error ?? "Could not save integration settings.");
      }

      setFormState({
        enabled: payload.settings.enabled,
        provider: payload.settings.provider,
        apiBaseUrl: payload.settings.apiBaseUrl,
        apiToken: payload.settings.apiToken,
        projectKey: payload.settings.projectKey,
        defaultAssigneeEmail: payload.settings.defaultAssigneeEmail,
      });
      setSavedMessage("Ticketing integration saved. New recoveries will sync automatically.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unexpected settings save error.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-[#2f353d] bg-[#0f141b]">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Ticketing Integration</CardTitle>
          <CardDescription>
            Push escalations to Jira, Zendesk, Freshservice, or ServiceNow with a single
            API endpoint.
          </CardDescription>
        </div>

        <Dialog.Root>
          <Dialog.Trigger asChild>
            <Button variant="ghost" className="w-fit">
              <Info className="h-4 w-4" />
              Payload Preview
            </Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-2xl -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#30363d] bg-[#11161d] p-6 text-[#c9d1d9] shadow-xl">
              <div className="flex items-center justify-between">
                <Dialog.Title className="text-lg font-semibold text-[#f0f6fc]">
                  Outbound Ticket Payload
                </Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="rounded-md p-2 text-[#8b949e] hover:bg-[#161b22] hover:text-[#c9d1d9]"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </Dialog.Close>
              </div>
              <p className="mt-2 text-sm text-[#8b949e]">
                This is what Recovery Engine sends to your ITSM endpoint on new recovery
                tickets.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-xl border border-[#30363d] bg-[#0d1117] p-4 text-xs leading-relaxed text-[#9da7b3]">
{`{
  "summary": "Gmail recovery for employee@company.com",
  "description": "Employee lockout impacts productivity...",
  "priority": "high",
  "assignee": "it-oncall@company.com",
  "projectKey": "OPS"
}`}
              </pre>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </CardHeader>

      <CardContent className="space-y-4">
        <label className="flex items-center gap-3 rounded-lg border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#c9d1d9]">
          <input
            type="checkbox"
            checked={formState.enabled}
            onChange={(event) =>
              setFormState((current) => ({
                ...current,
                enabled: event.target.checked,
              }))
            }
            className="h-4 w-4 rounded border-[#30363d] bg-[#0d1117]"
          />
          Enable external ticket sync
        </label>

        <div className="space-y-2">
          <Label htmlFor="provider">Provider</Label>
          <Select.Root
            value={formState.provider}
            onValueChange={(value: TicketingIntegrationSettings["provider"]) =>
              setFormState((current) => ({ ...current, provider: value }))
            }
          >
            <Select.Trigger
              id="provider"
              className="flex h-10 w-full items-center justify-between rounded-lg border border-[#30363d] bg-[#0d1117] px-3 text-sm text-[#c9d1d9]"
            >
              <Select.Value placeholder="Select provider" />
              <Select.Icon>
                <ChevronsUpDown className="h-4 w-4 text-[#8b949e]" />
              </Select.Icon>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content className="z-50 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-[#30363d] bg-[#11161d] text-[#c9d1d9] shadow-xl">
                <Select.Viewport className="p-1">
                  {[
                    { value: "none", label: "No Provider" },
                    { value: "jira", label: "Jira" },
                    { value: "zendesk", label: "Zendesk" },
                    { value: "freshservice", label: "Freshservice" },
                    { value: "servicenow", label: "ServiceNow" },
                  ].map((option) => (
                    <Select.Item
                      key={option.value}
                      value={option.value}
                      className="relative flex cursor-pointer select-none items-center rounded-md py-2 pl-8 pr-2 text-sm outline-none hover:bg-[#1b2330]"
                    >
                      <Select.ItemIndicator className="absolute left-2 inline-flex items-center">
                        <Check className="h-4 w-4 text-[#58a6ff]" />
                      </Select.ItemIndicator>
                      <Select.ItemText>{option.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="apiBaseUrl">API Base URL</Label>
            <Input
              id="apiBaseUrl"
              value={formState.apiBaseUrl}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  apiBaseUrl: event.target.value,
                }))
              }
              placeholder="https://itsm.company.com/api/v1"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="apiToken">API Token</Label>
            <Input
              id="apiToken"
              type="password"
              value={formState.apiToken}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  apiToken: event.target.value,
                }))
              }
              placeholder="Paste token"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="projectKey">Project/Queue Key</Label>
            <Input
              id="projectKey"
              value={formState.projectKey}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  projectKey: event.target.value,
                }))
              }
              placeholder="OPS"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="defaultAssigneeEmail">Default Assignee Email</Label>
            <Input
              id="defaultAssigneeEmail"
              type="email"
              value={formState.defaultAssigneeEmail}
              onChange={(event) =>
                setFormState((current) => ({
                  ...current,
                  defaultAssigneeEmail: event.target.value,
                }))
              }
              placeholder="it-oncall@company.com"
            />
          </div>
        </div>

        <Button
          type="button"
          onClick={() => void saveSettings()}
          disabled={saving}
          className="min-w-52"
        >
          {saving ? (
            <>
              <LoaderCircle className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Integration Settings
            </>
          )}
        </Button>

        {savedMessage && (
          <div className="flex items-start gap-2 rounded-lg border border-[#1f6f3a] bg-[#0d2618] px-3 py-2 text-sm text-[#bff5cf]">
            <Check className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{savedMessage}</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[#6e2a2a] bg-[#2d1414] px-3 py-2 text-sm text-[#f6cccc]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
