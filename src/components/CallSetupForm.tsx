"use client";

import { FormEvent, useMemo, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  MapPin,
  PhoneCall,
  Play,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useCallStore } from "@/lib/callStore";
import {
  CONTACT_TYPES,
  DEFAULT_CALL_OBJECTIVE,
  type CallMode,
  type CallSetupData,
  type ContactType,
} from "@/types/call";

const contactLabels: Record<ContactType, string> = {
  Recepcion: "Recepcion",
  "Duena / responsable": "Duena / responsable",
  "Directora del centro": "Directora del centro",
  "Medico estetico": "Medico estetico",
  "No se quien respondera": "No se quien respondera",
};

const openingByContact: Record<ContactType, string> = {
  Recepcion:
    "Te llamaba porque trabajamos con clinicas esteticas revisando que ocurre con las consultas que llegan por WhatsApp y agenda. Quien suele encargarse de eso en la clinica?",
  "Duena / responsable":
    "Te llamaba porque ayudamos a clinicas esteticas a revisar que ocurre desde que alguien pregunta por un tratamiento hasta que acaba viniendo a valoracion. Ahora mismo, como gestionais ese proceso?",
  "Directora del centro":
    "Te llamaba porque estamos revisando con clinicas como gestionan consultas, agenda y seguimiento. Donde dirias que se pierden mas oportunidades ahora mismo?",
  "Medico estetico":
    "Te llamaba porque trabajamos con clinicas esteticas para mejorar el paso de consulta a cita y primera visita. Quien suele llevar ese seguimiento en vuestro caso?",
  "No se quien respondera":
    "Te llamaba porque trabajamos con clinicas esteticas revisando que ocurre desde que alguien pregunta por un tratamiento hasta que acaba viniendo a la clinica. Ahora mismo, como gestionais esas consultas?",
};

const inputClass =
  "h-11 border-zinc-200 bg-white text-[15px] shadow-none focus-visible:ring-[#0f2d5c]/15";

export function CallSetupForm() {
  const startSession = useCallStore((state) => state.startSession);
  const [scriptEdited, setScriptEdited] = useState(false);
  const [form, setForm] = useState<CallSetupData>({
    clinicName: "",
    city: "",
    contactType: "No se quien respondera",
    contactName: "",
    phone: "",
    source: "",
    openingQuestion: openingByContact["No se quien respondera"],
    objective: DEFAULT_CALL_OBJECTIVE,
    notes: "",
    consentConfirmed: false,
    mode: "recorded",
  });
  const [error, setError] = useState("");

  const ready = useMemo(
    () => form.clinicName.trim().length > 1 && form.phone.trim().length > 5,
    [form.clinicName, form.phone]
  );

  function updateField<K extends keyof CallSetupData>(key: K, value: CallSetupData[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateContactType(contactType: ContactType) {
    setForm((current) => ({
      ...current,
      contactType,
      openingQuestion: scriptEdited ? current.openingQuestion : openingByContact[contactType],
    }));
  }

  function submit(event: FormEvent, mode: CallMode) {
    event.preventDefault();
    setError("");

    if (!ready) {
      setError("Anade al menos clinica y telefono para preparar la llamada.");
      return;
    }

    if (mode === "recorded" && !form.consentConfirmed) {
      setError("Para grabar, debes confirmar el consentimiento operativo.");
      return;
    }

    startSession({ ...form, mode });
  }

  return (
    <section className="mx-auto flex min-h-[100dvh] w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
      <header className="grid gap-5 border-b border-zinc-200 pb-5 lg:grid-cols-[1fr_0.72fr] lg:items-end">
        <div>
          <div className="mb-4 flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg border border-[#0f2d5c]/15 bg-[#0f2d5c] text-white">
              <PhoneCall className="size-4" />
            </div>
            <Badge className="border-[#0f2d5c]/15 bg-[#0f2d5c]/8 text-[#0f2d5c]" variant="outline">
              Aurea Systems
            </Badge>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 md:text-4xl">
            Lead listo para llamar
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600">
            Anade solo lo necesario, confirma privacidad y entra en la llamada con el coach preparado para escuchar, detectar dolor y llevar la conversacion a una reunion corta.
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-zinc-900">
            <ClipboardList className="size-4 text-[#0f2d5c]" />
            Objetivo de la llamada
          </div>
          <p className="text-sm leading-6 text-zinc-600">{form.objective}</p>
        </div>
      </header>

      <form className="grid flex-1 gap-5 py-6 lg:grid-cols-[1.1fr_0.9fr]" onSubmit={(event) => submit(event, "recorded")}>
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="grid content-start gap-5"
          initial={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.24 }}
        >
          <Card className="border-zinc-200 bg-white shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <Building2 className="size-5 text-[#0f2d5c]" />
                    Datos del lead
                  </CardTitle>
                  <CardDescription>
                    Ficha corta para poder llamar sin preparar una ficha comercial completa.
                  </CardDescription>
                </div>
                <Badge className="border-zinc-200 bg-zinc-50 text-zinc-600" variant="outline">
                  {ready ? "Listo" : "Faltan datos"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-4 md:grid-cols-[1fr_0.8fr]">
                <Field icon={<Building2 className="size-4" />} label="Clinica" required>
                  <Input
                    className={inputClass}
                    onChange={(event) => updateField("clinicName", event.target.value)}
                    placeholder="Clinica Nova Derm"
                    value={form.clinicName}
                  />
                </Field>
                <Field icon={<PhoneCall className="size-4" />} label="Telefono" required>
                  <Input
                    className={inputClass}
                    onChange={(event) => updateField("phone", event.target.value)}
                    placeholder="+34 600 000 000"
                    value={form.phone}
                  />
                </Field>
              </div>

              <div className="grid gap-4 md:grid-cols-[0.85fr_1fr]">
                <Field icon={<UserRound className="size-4" />} label="Persona">
                  <Input
                    className={inputClass}
                    onChange={(event) => updateField("contactName", event.target.value)}
                    placeholder="Nombre si se sabe"
                    value={form.contactName}
                  />
                </Field>
                <Field label="Quien puede responder">
                  <Select
                    onValueChange={(value) => updateContactType(value as ContactType)}
                    value={form.contactType}
                  >
                    <SelectTrigger className={inputClass}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CONTACT_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {contactLabels[type]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <Field label="Contexto rapido para el coach">
                <Textarea
                  className="min-h-28 resize-none border-zinc-200 bg-white text-[15px] shadow-none focus-visible:ring-[#0f2d5c]/15"
                  onChange={(event) => updateField("notes", event.target.value)}
                  placeholder="Ej: Viene de Google Maps. Tiene muchos tratamientos faciales en web. Parece que usa WhatsApp para reservas."
                  value={form.notes}
                />
              </Field>

              <details className="group rounded-lg border border-zinc-200 bg-zinc-50">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-zinc-800">
                  Mas datos opcionales
                  <ChevronDown className="size-4 transition group-open:rotate-180" />
                </summary>
                <div className="grid gap-4 border-t border-zinc-200 bg-white p-4 md:grid-cols-2">
                  <Field icon={<MapPin className="size-4" />} label="Ciudad">
                    <Input
                      className={inputClass}
                      onChange={(event) => updateField("city", event.target.value)}
                      placeholder="Madrid"
                      value={form.city}
                    />
                  </Field>
                  <Field label="Fuente">
                    <Input
                      className={inputClass}
                      onChange={(event) => updateField("source", event.target.value)}
                      placeholder="Google Maps, Instagram, referido..."
                      value={form.source}
                    />
                  </Field>
                </div>
              </details>
            </CardContent>
          </Card>
        </motion.div>

        <aside className="grid content-start gap-5">
          <Card className="border-zinc-200 bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Guion inicial sugerido</CardTitle>
              <CardDescription>
                El coach lo usa como primera accion. Editalo solo si la situacion lo requiere.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="rounded-lg border border-[#0f2d5c]/15 bg-[#f5f8fc] p-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#0f2d5c]">
                  Pregunta de apertura
                </div>
                <p className="text-lg font-semibold leading-7 text-zinc-950">
                  {form.openingQuestion}
                </p>
              </div>

              <details className="group rounded-lg border border-zinc-200 bg-zinc-50">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-zinc-800">
                  Editar guion
                  <ChevronDown className="size-4 transition group-open:rotate-180" />
                </summary>
                <div className="border-t border-zinc-200 bg-white p-4">
                  <Textarea
                    className="min-h-28 resize-none border-zinc-200 bg-white text-sm shadow-none focus-visible:ring-[#0f2d5c]/15"
                    onChange={(event) => {
                      setScriptEdited(true);
                      updateField("openingQuestion", event.target.value);
                    }}
                    value={form.openingQuestion}
                  />
                </div>
              </details>
            </CardContent>
          </Card>

          <Card className="border-[#0f2d5c]/15 bg-white shadow-sm">
            <CardHeader>
              <div className="mb-1 flex items-center gap-2 text-[#0f2d5c]">
                <ShieldCheck className="size-4" />
                <span className="text-sm font-medium">Consentimiento operativo</span>
              </div>
              <CardTitle className="text-lg">Antes de grabar</CardTitle>
              <CardDescription>
                La grabacion solo debe iniciarse si has informado a la persona y tienes permiso.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <Alert className="border-[#0f2d5c]/15 bg-[#f5f8fc] text-zinc-800">
                <AlertCircle className="size-4 text-[#0f2d5c]" />
                <AlertTitle>Frase recomendada</AlertTitle>
                <AlertDescription className="leading-6">
                  Antes de seguir, te aviso de que esta llamada puede grabarse solo para analisis interno y mejora comercial. Te parece bien?
                </AlertDescription>
              </Alert>

              <label className="flex cursor-pointer gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm leading-6">
                <Checkbox
                  checked={form.consentConfirmed}
                  className="mt-1"
                  onCheckedChange={(checked) => updateField("consentConfirmed", checked === true)}
                />
                <span>
                  He informado a la persona de que la llamada puede grabarse y analizarse para uso interno.
                </span>
              </label>
            </CardContent>
          </Card>

          <Card className="border-zinc-200 bg-white shadow-sm">
            <CardContent className="grid gap-3 p-5">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </div>
              )}
              <Button
                className="h-11 bg-[#0f2d5c] text-white hover:bg-[#173d78]"
                disabled={!form.consentConfirmed || !ready}
                onClick={(event) => submit(event, "recorded")}
                type="submit"
              >
                <Play className="size-4" />
                Pasar a llamada
              </Button>
              <Button
                className="h-11"
                disabled={!ready}
                onClick={(event) => submit(event, "practice")}
                type="button"
                variant="outline"
              >
                <CheckCircle2 className="size-4" />
                Probar sin grabar
              </Button>
              <Separator />
              <p className="text-xs leading-5 text-zinc-500">
                En llamada veras etapa, score, ratio habla/escucha, checklist del playbook y riesgos detectados.
              </p>
            </CardContent>
          </Card>
        </aside>
      </form>
    </section>
  );
}

function Field({
  children,
  icon,
  label,
  required,
}: {
  children: ReactNode;
  icon?: ReactNode;
  label: string;
  required?: boolean;
}) {
  return (
    <div className="grid gap-2">
      <Label className="flex items-center gap-2 text-sm font-medium text-zinc-800">
        {icon && <span className="text-[#0f2d5c]">{icon}</span>}
        {label}
        {required && <span className="text-[#0f2d5c]">*</span>}
      </Label>
      {children}
    </div>
  );
}
