// src/features/onboarding/config/shortsTourSteps.ts
import { TourConfig } from "../types/tour.types";

export const SHORTS_TOUR_ID = "shorts-tour";

export const shortsTourConfig: TourConfig = {
  id: SHORTS_TOUR_ID,
  name: "Khám phá Shorts Âm nhạc Cuộn Dọc",
  description: "Trải nghiệm nghe và xem các đoạn điệp khúc hay nhất dạng video ngắn cuộn dọc, tương tác thả tim và nghe audio gốc.",
  iconName: "TvMinimalPlay",
  category: "discovery",
  requiresRoute: "/shorts",
  version: 1,
  steps: [
    {
      id: "shorts-viewport",
      targetSelector: '[data-tour="shorts-viewport"]',
      title: "Video Âm nhạc Cuộn Dọc Đắm Chìm",
      description: "Thưởng thức các video âm nhạc ngắn toàn màn hình. Dùng cử chỉ vuốt lên/xuống trên điện thoại hoặc phím mũi tên ↑ ↓ trên máy tính để chuyển video tiếp theo.",
      badge: "Bước 1/4",
      placement: "center",
      padding: 0,
    },
    {
      id: "shorts-actions",
      targetSelector: '[data-tour="shorts-actions"]',
      title: "Thả Tim & Tương Tác Nhanh",
      description: "Nhấn thả tim cho video bạn yêu thích, xem số lượt thích và chia sẻ khoảnh khắc âm nhạc ấn tượng này với bạn bè.",
      mobileDescription: "Thả tim yêu thích video hoặc chia sẻ với bạn bè ngay trên cụm phím tắt nổi bên phải màn hình.",
      badge: "Bước 2/4",
      placement: "left",
      padding: 8,
    },
    {
      id: "shorts-disc",
      targetSelector: '[data-tour="shorts-disc"]',
      title: "Đĩa Than Âm Thanh Gốc",
      description: "Đĩa than xoay theo nhịp điệu của bài hát. Bấm vào đĩa than để xem thông tin chi tiết bài hát gốc và đưa ngay vào Trình phát nhạc chính.",
      mobileDescription: "Chạm vào đĩa than xoay ở góc trái bên dưới để xem thông tin ca khúc gốc và phát toàn màn hình.",
      badge: "Bước 3/4",
      placement: "top",
      padding: 6,
    },
    {
      id: "shorts-create-btn",
      targetSelector: '[data-tour="shorts-create-btn"]',
      mobileTargetSelector: '[data-tour="shorts-create-btn-mobile"], [data-tour="shorts-create-btn"]',
      title: "Tạo Video Ngắn Của Riêng Bạn",
      description: "Tự do sáng tạo video âm nhạc ngắn bằng cách kết hợp bài hát yêu thích với các thước phim nghệ thuật Canvas độc đáo.",
      mobileDescription: "Chạm vào nút máy quay để tự do sáng tạo video âm nhạc ngắn từ bài hát bạn yêu thích.",
      badge: "Bước 4/4",
      placement: "bottom",
      padding: 6,
    },
  ],
};
