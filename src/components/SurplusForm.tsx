import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Save, Send } from "lucide-react";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { CategorySelect } from "@/components/CategorySelect";
import { Button } from "@/components/Button";
import { FileUpload } from "@/components/FileUpload";
import { LocationPicker } from "@/components/LocationPicker";
import { ShelfLifeAssistant } from "@/components/AIAssistantCard";
import { useSurplusStore } from "@/store/surplusStore";
import { api, resolveMockPhoto } from "@/lib/api";
import { toast } from "@/components/Toast";
import type { Surplus, SurplusRequest } from "@/types";

interface SurplusFormProps {
  initial?: Surplus;
  /** Called after a successful save (with the saved surplus). */
  onSaved: (surplus: Surplus) => void;
  /** Submit-button labels. */
  saveLabel?: string;
  publishLabel?: string;
}

interface FormState {
  title: string;
  description: string;
  photoUrl: string;
  quantity: string;
  conservationDuration: string;
  expirationDateTime: string; // value for <input type="datetime-local">
  pickupAddress: string;
  latitude: number;
  longitude: number;
  instructions: string;
  categoryId: number | "";
}

function emptyForm(): FormState {
  const tomorrow = new Date(Date.now() + 1000 * 60 * 60 * 24);
  const isoLocal = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  return {
    title: "",
    description: "",
    photoUrl: "",
    quantity: "",
    conservationDuration: "",
    expirationDateTime: isoLocal,
    pickupAddress: "",
    latitude: 0,
    longitude: 0,
    instructions: "",
    categoryId: "",
  };
}

function fromSurplus(s: Surplus): FormState {
  return {
    title: s.title,
    description: s.description ?? "",
    photoUrl: s.photoUrl ?? "",
    quantity: s.quantity,
    conservationDuration: s.conservationDuration ?? "",
    expirationDateTime: s.expirationDateTime.slice(0, 16),
    pickupAddress: s.pickupAddress,
    latitude: s.latitude,
    longitude: s.longitude,
    instructions: s.instructions ?? "",
    categoryId: s.categoryId,
  };
}

export function SurplusForm({
  initial,
  onSaved,
  saveLabel = "Save as draft",
  publishLabel = "Publish now",
}: SurplusFormProps) {
  const { categories, loadCategories, create, update, isLoading } = useSurplusStore();
  const [form, setForm] = useState<FormState>(initial ? fromSurplus(initial) : emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (categories.length === 0) loadCategories();
  }, [categories.length, loadCategories]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((s) => ({ ...s, [k]: v }));

  const validate = (publishing: boolean): boolean => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = "Title is required";
    else if (form.title.length > 200) e.title = "Title is too long";
    if (!form.quantity.trim()) e.quantity = "Quantity is required";
    if (!form.categoryId) e.categoryId = "Please pick a category";
    if (!form.expirationDateTime) e.expirationDateTime = "Expiration date is required";
    if (publishing) {
      if (!form.pickupAddress.trim()) e.pickupAddress = "Pickup address is required";
      if (form.latitude === 0 && form.longitude === 0) e.pickupAddress = "Please set a location";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const buildPayload = (publish: boolean): SurplusRequest => ({
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    photoUrl: form.photoUrl || undefined,
    quantity: form.quantity.trim(),
    conservationDuration: form.conservationDuration.trim() || undefined,
    expirationDateTime: new Date(form.expirationDateTime).toISOString(),
    pickupAddress: form.pickupAddress.trim() || "(draft)",
    latitude: form.latitude || 0,
    longitude: form.longitude || 0,
    instructions: form.instructions.trim() || undefined,
    categoryId: Number(form.categoryId),
    publish,
  });

  const submit = async (e: FormEvent, publish: boolean) => {
    e.preventDefault();
    if (!validate(publish)) return;
    try {
      const payload = buildPayload(publish);
      const saved = initial
        ? await update(initial.id, payload)
        : await create(payload);
      toast.success(publish ? "Surplus published" : "Draft saved");
      onSaved(saved);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    }
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const res = await api.upload(file);
      set("photoUrl", res.url);
      toast.success("Photo uploaded");
      return res.url;
    } finally {
      setUploading(false);
    }
  };

  return (
    <form className="space-y-6" onSubmit={(e) => submit(e, false)}>
      {/* Photo */}
      <FileUpload
        label="Photo"
        hint="A nice photo increases trust and reservations."
        value={form.photoUrl}
        onChange={(url) => set("photoUrl", url ?? "")}
        onUpload={handleUpload}
        resolvePreview={resolveMockPhoto}
      />
      {uploading && (
        <p className="-mt-3 flex items-center gap-1.5 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
        </p>
      )}

      {/* Basic info */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input
            label="Title"
            placeholder="e.g. 20 fresh bread loaves"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            error={errors.title}
            maxLength={200}
          />
        </div>
        <div className="sm:col-span-2">
          <Textarea
            label="Description"
            placeholder="Tell people about the food, packaging, allergens…"
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            maxLength={2000}
          />
        </div>
        <CategorySelect
          label="Category"
          value={form.categoryId}
          onChange={(val) => set("categoryId", val)}
          options={categories}
          error={errors.categoryId}
        />
        <Input
          label="Quantity"
          placeholder="e.g. 5 kg, 20 portions"
          value={form.quantity}
          onChange={(e) => set("quantity", e.target.value)}
          error={errors.quantity}
          maxLength={80}
        />
        <Input
          label="Conservation duration (optional)"
          placeholder="e.g. 3 days, 1 week"
          value={form.conservationDuration}
          onChange={(e) => set("conservationDuration", e.target.value)}
        />
        <Input
          label="Expiration date & time"
          type="datetime-local"
          value={form.expirationDateTime}
          onChange={(e) => set("expirationDateTime", e.target.value)}
          error={errors.expirationDateTime}
        />
        <div className="sm:col-span-2">
          <ShelfLifeAssistant
            foodTitle={form.title}
            category={categories.find((c) => c.id === form.categoryId)?.name}
            description={form.description}
            onApply={(est) => {
              const future = new Date(Date.now() + est.estimatedHours * 3600 * 1000);
              const iso = new Date(future.getTime() - future.getTimezoneOffset() * 60000)
                .toISOString()
                .slice(0, 16);
              setForm((s) => ({
                ...s,
                expirationDateTime: iso,
                conservationDuration: est.displayEstimate,
              }));
              toast.success("Expiration pre-filled with the AI estimate");
            }}
          />
        </div>
      </div>

      {/* Location */}
      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Pickup location</h3>
        <LocationPicker
          address={form.pickupAddress}
          latitude={form.latitude}
          longitude={form.longitude}
          error={errors.pickupAddress}
          onChange={(loc) =>
            setForm((s) => ({ ...s, pickupAddress: loc.address, latitude: loc.latitude, longitude: loc.longitude }))
          }
        />
      </div>

      {/* Instructions */}
      <Textarea
        label="Pickup instructions (optional)"
        placeholder="Doorbell, code, best time of day…"
        rows={3}
        value={form.instructions}
        onChange={(e) => set("instructions", e.target.value)}
      />

      <div className="flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
        <Button type="submit" variant="secondary" isLoading={isLoading}>
          <Save className="h-4 w-4" /> {saveLabel}
        </Button>
        <Button
          type="button"
          isLoading={isLoading}
          onClick={(e) => submit(e as unknown as FormEvent, true)}
        >
          <Send className="h-4 w-4" /> {publishLabel}
        </Button>
      </div>
    </form>
  );
}
