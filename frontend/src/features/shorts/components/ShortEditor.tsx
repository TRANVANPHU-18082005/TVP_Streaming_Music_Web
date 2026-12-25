import { ITrackShort } from "../types";
import { ShortStudio } from "./ShortStudio";

interface ShortEditorProps {
  initialData?: Partial<ITrackShort>;
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel: () => void;
  isLoading: boolean;
}

export const ShortEditor = ({
  initialData,
  onSubmit,
  onCancel,
  isLoading,
}: ShortEditorProps) => {
  return (
    <ShortStudio
      mode="admin"
      initialData={initialData}
      onSubmit={(payload) => onSubmit(payload as unknown as Record<string, unknown>)}
      onCancel={onCancel}
      isSubmitting={isLoading}
    />
  );
};
