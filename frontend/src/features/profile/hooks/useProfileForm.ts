import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAppSelector } from "@/store/hooks";
import { profileSchema, type ProfileFormValues } from "../schemas/profile.schema";
import { applyServerErrors } from "@/utils/applyServerErrors";

export const useProfileForm = (onSubmit: (data: FormData) => Promise<void>) => {
  const { user } = useAppSelector((state) => state.auth);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema) as any,
    defaultValues: {
      name: user?.fullName || "",
      bio: user?.bio || "",
      avatar: user?.avatar || "",
    },
  });

  useEffect(() => {
    form.reset({
      name: user?.fullName || "",
      bio: user?.bio || "",
      avatar: user?.avatar || "",
    });
  }, [user?.fullName, user?.bio, user?.avatar, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    const formData = new FormData();
    if (values.name) formData.append("fullName", values.name);
    formData.append("bio", values.bio ?? "");

    const avatar = values.avatar as unknown;
    if (avatar instanceof File) {
      formData.append("avatar", avatar);
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      applyServerErrors(error, form.setError, {
        fieldMap: { fullName: "name" },
        knownFields: ["name", "bio", "avatar"],
      });
    }
  });

  return { form, handleSubmit };
};
