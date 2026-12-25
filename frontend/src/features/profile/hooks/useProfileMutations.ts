import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import profileApi from "../api/profileApi";
import userApi from "@/features/user/api/userApi";
import type { ChangePasswordDTO } from "@/features/user/types";
import { profileKeys } from "../utils/profileKeys";
import { handleError } from "@/utils/handleError";
import { useAppDispatch } from "@/store/hooks";
import { fetchCurrentUser } from "@/features/auth/slice/authSlice";

export const useProfileMutations = () => {
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();

  const updateProfileMutation = useMutation({
    mutationFn: (data: FormData) => profileApi.updateProfile(data),
    onSuccess: () => {
      toast.success("Cập nhật hồ sơ thành công");
      queryClient.invalidateQueries({ queryKey: profileKeys.all });
      void dispatch(fetchCurrentUser());
    },
    onError: (err) => handleError(err, "Không thể cập nhật hồ sơ"),
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: ChangePasswordDTO) => userApi.changePassword(data),
    onSuccess: () => {
      toast.success("Đổi mật khẩu thành công");
    },
    onError: (err) => handleError(err, "Không thể đổi mật khẩu"),
  });

  return {
    updateProfile: updateProfileMutation.mutate,
    updateProfileAsync: updateProfileMutation.mutateAsync,
    isUpdating: updateProfileMutation.isPending,
    changePassword: changePasswordMutation.mutate,
    changePasswordAsync: changePasswordMutation.mutateAsync,
    isChangingPassword: changePasswordMutation.isPending,
  };
};
