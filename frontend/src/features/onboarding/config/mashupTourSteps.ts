// src/features/onboarding/config/mashupTourSteps.ts
import { TourConfig } from "../types/tour.types";

export const MASHUP_TOUR_ID = "mashup-tour";

export const mashupTourConfig: TourConfig = {
  id: MASHUP_TOUR_ID,
  name: "Khám phá Không gian Mashup & Remix",
  description: "Trải nghiệm những bản mashup phối ghép đỉnh cao từ nhiều bài hát quen thuộc, điều chỉnh BPM và tạo tác phẩm của riêng bạn.",
  iconName: "Wand2",
  category: "studio",
  requiresRoute: "/mashups/feed",
  version: 1,
  steps: [
    {
      id: "mashup-feed-header",
      targetSelector: '[data-tour="mashup-feed-header"]',
      title: "Kho Nhạc Mashup Độc Quyền",
      description: "Nơi quy tụ những bản phối lại độc đáo nhất. Lắng nghe sự hòa quyện bất ngờ giữa hai giai điệu tưởng chừng không liên quan.",
      badge: "Bước 1/4",
      placement: "bottom",
      padding: 8,
    },
    {
      id: "mashup-track-card",
      targetSelector: '[data-tour="mashup-track-card"]',
      title: "Thông số BPM & Hai Bản Nhạc Gốc",
      description: "Mỗi bản mashup đều hiển thị tốc độ nhịp (BPM), cao độ âm thanh và thông tin chi tiết của 2 ca khúc gốc được đem phối.",
      badge: "Bước 2/4",
      placement: "top",
      padding: 8,
    },
    {
      id: "mashup-create-btn",
      targetSelector: '[data-tour="mashup-create-btn"]',
      mobileTargetSelector: '[data-tour="mashup-create-btn-mobile"], [data-tour="mashup-create-btn"]',
      title: "Trình Tạo Mashup Tự Động",
      description: "Thử tài làm DJ bằng cách chọn 2 bài hát bạn yêu thích. Hệ thống AI sẽ hỗ trợ căn chỉnh tempo và tạo ra bản phối liền mạch.",
      mobileDescription: "Chạm vào biểu tượng phối ghép để tự tạo những bản mashup độc bản từ 2 ca khúc bạn yêu thích.",
      badge: "Bước 3/4",
      placement: "bottom",
      padding: 6,
    },
    {
      id: "mashup-filter-tabs",
      targetSelector: '[data-tour="mashup-filter-tabs"]',
      mobileTargetSelector: '[data-tour="mashup-track-card"]',
      title: "Lướt & Chuyển Đổi Mashup Mượt Mà",
      description: "Dễ dàng tìm kiếm các bản remix sôi động, mashup ballad nhẹ nhàng hoặc những bản phối thịnh hành nhất trong tuần.",
      mobileDescription: "Trên điện thoại, bạn chỉ cần vuốt dọc ngón tay lên hoặc xuống để lướt liên tục qua các bản mashup độc lạ.",
      badge: "Bước 4/4",
      placement: "bottom",
      padding: 6,
    },
  ],
};
