"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Clipboard, Lightbulb, MessageCircle, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LiveSuggestion } from "@/types/call";

export function SuggestionPanel({
  alerts,
  focusMode,
  suggestion,
}: {
  alerts: string[];
  focusMode?: boolean;
  suggestion?: LiveSuggestion;
}) {
  const [copied, setCopied] = useState(false);

  async function copySuggestion() {
    if (!suggestion?.exactQuestion) return;
    await navigator.clipboard?.writeText(suggestion.exactQuestion);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }

  if (!suggestion) {
    return (
      <Card className="border-zinc-200 bg-white shadow-sm">
        <CardContent className="p-5 text-sm text-zinc-500">Sin sugerencia todavia.</CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-zinc-200 bg-white shadow-sm", focusMode && "border-[#0f2d5c]/20")}>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className={cn("flex items-center gap-2", focusMode ? "text-2xl" : "text-lg")}>
              <Target className="size-5 text-[#0f2d5c]" />
              Sugerencias en directo
            </CardTitle>
            <CardDescription>Una sola accion clara por momento.</CardDescription>
          </div>
          <Badge
            className={cn(
              "border-zinc-200 bg-zinc-50 text-zinc-700",
              suggestion.priority === "alto" && "border-emerald-200 bg-emerald-50 text-emerald-800",
              suggestion.priority === "medio" && "border-[#0f2d5c]/15 bg-[#f5f8fc] text-[#0f2d5c]"
            )}
            variant="outline"
          >
            {suggestion.priority}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        <motion.section
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-lg border border-[#0f2d5c]/15 bg-[#f5f8fc] p-4",
            focusMode && "p-6"
          )}
          initial={{ opacity: 0, y: 8 }}
          key={suggestion.id}
          transition={{ duration: 0.22 }}
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0f2d5c]">
              {suggestion.title}
            </div>
            <Badge className="border-[#0f2d5c]/15 bg-white text-[#0f2d5c]" variant="outline">
              {suggestion.type}
            </Badge>
          </div>
          <p className={cn("font-semibold leading-snug text-zinc-950", focusMode ? "text-3xl" : "text-xl")}>
            {suggestion.exactQuestion}
          </p>
          <Button
            className="mt-4 h-9 bg-[#0f2d5c] text-white hover:bg-[#173d78]"
            onClick={copySuggestion}
            type="button"
          >
            <Clipboard className="size-4" />
            {copied ? "Copiada" : "Copiar frase"}
          </Button>
        </motion.section>

        <section className="rounded-lg border border-zinc-200 bg-white p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-900">
            <Lightbulb className="size-4 text-[#0f2d5c]" />
            Idea detras de la pregunta
          </div>
          <p className="text-sm leading-6 text-zinc-600">{suggestion.reasoning}</p>
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-900">
            <MessageCircle className="size-4 text-[#0f2d5c]" />
            Frase lista para usar
          </div>
          <p className="text-sm font-medium leading-6 text-zinc-800">{suggestion.exactQuestion}</p>
        </section>

        <section className="grid gap-2">
          {alerts.slice(0, focusMode ? 3 : 5).map((alert) => (
            <div
              className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm leading-5 text-amber-950"
              key={alert}
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{alert}</span>
            </div>
          ))}
        </section>
      </CardContent>
    </Card>
  );
}
