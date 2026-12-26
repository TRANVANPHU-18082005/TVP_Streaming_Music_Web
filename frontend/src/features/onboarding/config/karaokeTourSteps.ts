// src/features/onboarding/config/karaokeTourSteps.ts
import { TourConfig } from "../types/tour.types";

export const KARAOKE_TOUR_ID = "karaoke-tour";

const switchToKaraokeTab = (tabId: string): Promise<void> => {
  return new Promise((resolve) => {
    const btn = document.querySelector(`[data-tour="karaoke-tab-${tabId}"]`) as HTMLButtonElement | null;
    if (btn) {
      btn.click();
      setTimeout(resolve, 200);
    } else {
      resolve();
    }
  });
};

export const karaokeTourConfig: TourConfig = {
  id: KARAOKE_TOUR_ID,
  name: "Khám phá Phòng thu Karaoke Studio",
  description: "Trải nghiệm hát karaoke trực tiếp, tìm kiếm beat nhạc bất kỳ, căn chỉnh micro chuyên nghiệp và lưu bản thu âm.",
  iconName: "Mic2",
  category: "studio",
  requiresAuth: true,
  requiresRoute: "/karaoke",
  version: 1,
  steps: [
    {
      id: "karaoke-tabs",
      targetSelector: '[data-tour="karaoke-tabs"]',
      title: "Khu vực Phòng thu & Bản thu",
      description: "Dễ dàng chuyển đổi giữa Phòng thu cá nhân, Danh sách bản thu của tôi và Khám phá các giọng ca nổi bật trong Cộng đồng.",
      badge: "Bước 1/6",
      placement: "bottom",
      padding: 6,
      actionBefore: () => switchToKaraokeTab("studio"),
    },
    {
      id: "karaoke-search-beat",
      targetSelector: '[data-tour="karaoke-search-beat"]',
      mobileTargetSelector: '[data-tour="karaoke-search-beat"], [data-tour="karaoke-studio-card"]',
      title: "Tìm kiếm Beat Nhạc Karaoke",
      description: "Nhập tên bài hát hoặc ca sĩ bạn muốn thể hiện. Hệ thống hỗ trợ tìm kiếm mọi video beat karaoke chất lượng cao trực tiếp từ YouTube.",
      badge: "Bước 2/6",
      placement: "bottom",
      padding: 8,
      actionBefore: () => switchToKaraokeTab("studio"),
    },
    {
      id: "karaoke-mix-sliders",
      targetSelector: '[data-tour="karaoke-mix-sliders"]',
      mobileTargetSelector: '[data-tour="karaoke-mix-sliders"], [data-tour="karaoke-studio-card"]',
      title: "Cân bằng Âm lượng Nhạc & Giọng hát",
      description: "Điều chỉnh tỷ lệ âm lượng nhạc nền và âm lượng micro thu vào để giọng hát của bạn luôn vang sáng, hòa quyện với giai điệu.",
      badge: "Bước 3/6",
      placement: "top",
      padding: 8,
      actionBefore: () => switchToKaraokeTab("studio"),
    },
    {
      id: "karaoke-offset-slider",
      targetSelector: '[data-tour="karaoke-offset-slider"]',
      mobileTargetSelector: '[data-tour="karaoke-offset-slider"], [data-tour="karaoke-studio-card"]',
      title: "Căn chỉnh Độ trễ Nhịp (Beat Aligner)",
      description: "Khắc phục triệt để độ trễ âm thanh của tai nghe bluetooth hoặc micro. Kéo thanh trượt để khớp phách từng mili-giây.",
      badge: "Bước 4/6",
      placement: "top",
      padding: 8,
      actionBefore: () => switchToKaraokeTab("studio"),
    },
    {
      id: "karaoke-record-btn",
      targetSelector: '[data-tour="karaoke-record-btn"]',
      mobileTargetSelector: '[data-tour="karaoke-record-btn"], [data-tour="karaoke-studio-card"]',
      title: "Bắt đầu Thu âm Karaoke",
      description: "Bấm 'Bắt đầu thu' với hiệu ứng đếm ngược 3-2-1 để sẵn sàng thăng hoa cùng giai điệu và tự tin tỏa sáng.",
      badge: "Bước 5/6",
      placement: "top",
      padding: 10,
      actionBefore: () => switchToKaraokeTab("studio"),
    },
    {
      id: "karaoke-community-feed",
      targetSelector: '[data-tour="karaoke-community-card"]',
      mobileTargetSelector: '[data-tour="karaoke-community-card"], [data-tour="karaoke-tab-community"]',
      title: "Lưu trữ, Chấm điểm & Chia sẻ",
      description: "Sau khi hoàn thành bản thu, bạn có thể nghe lại, chấm điểm chất giọng và chia sẻ tác phẩm của mình lên bảng xếp hạng cộng đồng.",
      badge: "Bước 6/6",
      placement: "bottom",
      padding: 8,
      actionBefore: () => switchToKaraokeTab("community"),
      actionAfter: () => switchToKaraokeTab("studio"),
    },
  ],
};
