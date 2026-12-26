// src/features/onboarding/config/welcomeTourSteps.ts
import { TourConfig } from "../types/tour.types";
import { FOR_ME_TOUR_ID } from "./forMeTourSteps";
import { SHORTS_TOUR_ID } from "./shortsTourSteps";
import { MASHUP_TOUR_ID } from "./mashupTourSteps";
import { ROOM_TOUR_ID } from "./roomTourSteps";
import { KARAOKE_TOUR_ID } from "./karaokeTourSteps";

export const WELCOME_TOUR_ID = "welcome-platform-tour";

export const welcomeTourConfig: TourConfig = {
  id: WELCOME_TOUR_ID,
  name: "Khám phá Hệ sinh thái TVP Music",
  description: "Dạo quanh các tính năng đặc sắc: Dành cho tôi, Shorts, Mashup, Phòng nhạc, Karaoke và Trợ lý AI.",
  iconName: "Sparkles",
  category: "core",
  steps: [
    {
      id: "nav-search",
      targetSelector: '[data-tour="nav-search"]',
      mobileTargetSelector: '[data-tour="nav-search-mobile"]',
      title: "Tìm kiếm thông minh & AI Hub",
      description: "Tìm bài hát, ca sĩ, album nhanh chóng hoặc sử dụng AI để đề xuất bài hát phù hợp với tâm trạng hiện tại của bạn.",
      mobileDescription: "Chạm vào kính lúp hoặc AI Hub để tìm kiếm bài hát hoặc nhờ trợ lý AI gợi ý nhạc theo tâm trạng của bạn.",
      badge: "Bước 1/6",
      placement: "bottom",
      padding: 6,
      actionRoute: "/search",
      actionLabel: "Mở Tìm kiếm",
    },
    {
      id: "nav-for-me",
      targetSelector: '[data-tour="nav-for-me"]',
      mobileTargetSelector: '[data-tour="bottom-nav-for-me"], [data-tour="nav-mobile-menu"]',
      title: "Dành cho tôi (Personalized Vibe)",
      description: "Không gian nghe nhạc cá nhân hoá độc bản, liên tục biến đổi theo gu âm nhạc và sở thích riêng của bạn.",
      mobileDescription: "Chạm vào biểu tượng 'Cho bạn' ở thanh điều hướng phía dưới để bước vào không gian nghe nhạc độc bản dành riêng cho bạn.",
      badge: "Bước 2/6",
      placement: "bottom",
      padding: 6,
      actionTourId: FOR_ME_TOUR_ID,
      actionLabel: "Đi tới & hướng dẫn",
    },
    {
      id: "nav-shorts",
      targetSelector: '[data-tour="nav-shorts"]',
      mobileTargetSelector: '[data-tour="bottom-nav-shorts"], [data-tour="nav-mobile-menu"]',
      title: "Shorts Âm nhạc Cuộn dọc",
      description: "Trải nghiệm nghe và xem các đoạn điệp khúc hay nhất dạng video ngắn cuộn dọc, thả tim và nghe ngay bản nhạc đầy đủ.",
      mobileDescription: "Chạm vào biểu tượng 'Shorts' ở thanh điều hướng dưới để lướt các video âm nhạc ngắn dạng cuộn dọc đầy cảm xúc.",
      badge: "Bước 3/6",
      placement: "bottom",
      padding: 6,
      actionTourId: SHORTS_TOUR_ID,
      actionLabel: "Đi tới & hướng dẫn",
    },
    {
      id: "nav-mashup",
      targetSelector: '[data-tour="nav-mashup"]',
      mobileTargetSelector: '[data-tour="bottom-nav-explore"], [data-tour="nav-mobile-menu"]',
      title: "Mashup & Sáng tạo Remix",
      description: "Nơi khám phá các bản phối lại độc đáo do cộng đồng và nghệ sĩ kết hợp, mang đến làn gió hoàn toàn mới.",
      mobileDescription: "Chạm vào 'Khám phá' ở thanh điều hướng dưới (hoặc Menu ☰) để vào 'Mashup' — Sáng tạo remix phối nhạc độc lạ.",
      badge: "Bước 4/6",
      placement: "bottom",
      padding: 6,
      actionTourId: MASHUP_TOUR_ID,
      actionLabel: "Đi tới & hướng dẫn",
    },
    {
      id: "nav-rooms",
      targetSelector: '[data-tour="nav-rooms"]',
      mobileTargetSelector: '[data-tour="bottom-nav-explore"], [data-tour="nav-mobile-menu"]',
      title: "Phòng nhạc (Nghe nhạc cùng bạn bè)",
      description: "Tạo phòng riêng, chia sẻ mã phòng để cùng bạn bè thưởng thức những giai điệu yêu thích đồng bộ thời gian thực.",
      mobileDescription: "Chạm vào 'Khám phá' (hoặc Menu ☰) để vào 'Phòng nhạc' — Tạo phòng nghe nhạc đồng bộ realtime cùng hội bạn thân.",
      badge: "Bước 5/6",
      placement: "bottom",
      padding: 6,
      actionTourId: ROOM_TOUR_ID,
      actionLabel: "Đi tới Phòng nhạc",
    },
    {
      id: "nav-karaoke",
      targetSelector: '[data-tour="nav-karaoke"]',
      mobileTargetSelector: '[data-tour="bottom-nav-explore"], [data-tour="nav-mobile-menu"]',
      title: "Karaoke Studio Đỉnh cao",
      description: "Thỏa sức đam mê ca hát với tính năng tách lời, chạy chữ đồng bộ theo cao độ và thu âm giọng hát trực tiếp.",
      mobileDescription: "Chạm vào 'Khám phá' (hoặc Menu ☰) để vào 'Karaoke' — Phòng thu tại gia với tách lời beat chuẩn, thu âm và chấm điểm.",
      badge: "Bước 6/6",
      placement: "bottom",
      padding: 6,
      actionTourId: KARAOKE_TOUR_ID,
      actionLabel: "Đi tới & hướng dẫn",
    },
  ],
};
