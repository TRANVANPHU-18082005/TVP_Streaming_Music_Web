// src/features/onboarding/config/forMeTourSteps.ts
import { TourConfig } from "../types/tour.types";

export const FOR_ME_TOUR_ID = "for-me-tour";

export const forMeTourConfig: TourConfig = {
  id: FOR_ME_TOUR_ID,
  name: "Khám phá Không gian 'Dành cho tôi'",
  description: "Dòng chảy âm nhạc cá nhân hóa độc bản, phân tích gu âm nhạc qua biểu đồ Radar và biến đổi linh hoạt theo tâm trạng.",
  iconName: "Compass",
  category: "discovery",
  requiresRoute: "/for-me",
  version: 1,
  steps: [
    {
      id: "for-me-radar",
      targetSelector: '[data-tour="for-me-radar"]',
      title: "Khám Phá Dòng Chảy 'Dành Cho Tôi'",
      description: "Không gian nghe nhạc thông minh độc bản. Hệ thống tự động phân tích và kết nối các giai điệu liền mạch phù hợp nhất với bạn.",
      mobileDescription: "Không gian nghe nhạc thông minh độc bản, liên tục biến đổi theo sở thích và thói quen nghe nhạc của riêng bạn.",
      badge: "Bước 1/4",
      placement: "bottom",
      padding: 6,
    },
    {
      id: "for-me-vibes",
      targetSelector: '[data-tour="for-me-vibes"]',
      title: "Chọn Tâm Trạng & Cảm Xúc (Vibe)",
      description: "Chạm để chọn cảm xúc hiện tại của bạn: Tập trung làm việc, Thư giãn cuối ngày, Nạp năng lượng thể thao hoặc Lãng mạn nhẹ nhàng.",
      mobileDescription: "Thanh chọn vibe phía trên cho phép bạn chọn tâm trạng: Tập trung, Thư giãn, Năng lượng hay Lãng mạn chỉ với 1 chạm.",
      badge: "Bước 2/4",
      placement: "bottom",
      padding: 6,
    },
    {
      id: "for-me-flow-btn",
      targetSelector: '[data-tour="for-me-flow-btn"]',
      mobileTargetSelector: '[data-tour="for-me-flow-btn"]',
      title: "Phát & Tạm Dừng Nhanh",
      description: "Chạm trực tiếp vào ảnh đĩa nhạc trung tâm để phát hoặc tạm dừng bài hát ngay lập tức.",
      mobileDescription: "Chạm trực tiếp vào ảnh đĩa nhạc trung tâm để phát hoặc tạm dừng, vuốt lên/xuống để chuyển sang bài tiếp theo.",
      badge: "Bước 3/4",
      placement: "top",
      padding: 8,
    },
    {
      id: "for-me-tracks-list",
      targetSelector: '[data-tour="for-me-tracks-list"]',
      mobileTargetSelector: '[data-tour="for-me-more-btn"], [data-tour="for-me-flow-btn"]',
      title: "Danh Sách Gợi Ý & Tiện Ích Mở Rộng",
      description: "Kho bài hát được liên tục cập nhật theo thời gian thực. Hãy thả tim các bài hát tâm đắc để thuật toán AI thấu hiểu bạn sâu sắc hơn.",
      mobileDescription: "Chạm vào nút ⋯ để mở bảng danh sách bài hát tiếp theo, lời bài hát chạy chữ hoặc bật chế độ Thư giãn (Relax Mode).",
      badge: "Bước 4/4",
      placement: "top",
      padding: 8,
    },
  ],
};
