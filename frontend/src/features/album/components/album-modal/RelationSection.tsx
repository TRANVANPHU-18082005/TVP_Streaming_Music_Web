import React from "react";
import { Controller, type UseFormReturn } from "react-hook-form";
import type { AlbumFormValues } from "@/features/album/schemas/album.schema";
import { ArtistSelector } from "@/features/artist/components/ArtistSelector";

interface RelationSectionProps {
  form: UseFormReturn<AlbumFormValues>;
}

const RelationSection: React.FC<RelationSectionProps> = ({ form }) => {
  return (
    <div className="space-y-3">
      <Controller
        name="artist"
        control={form.control}
        render={({ field, fieldState }) => (
          <ArtistSelector
            label="Nghệ sĩ trình bày"
            required
            singleSelect
            value={field.value ? [field.value] : []}
            onChange={(ids) => {
              form.setValue("artist", ids[0] || "", {
                shouldDirty: true,
                shouldValidate: true,
              });
            }}
            error={fieldState.error?.message}
          />
        )}
      />
    </div>
  );
};

export default RelationSection;
