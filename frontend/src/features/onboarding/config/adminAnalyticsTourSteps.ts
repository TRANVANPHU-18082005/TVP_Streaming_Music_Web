// src/features/onboarding/config/adminAnalyticsTourSteps.ts
import { TourConfig } from "../types/tour.types";

export const ANALYTICS_TOUR_ID = "admin-analytics-tour";

export const adminAnalyticsTourConfig: TourConfig = {
  id: ANALYTICS_TOUR_ID,
  name: "Khám phá Bảng Phân Tích Quản Trị",
  description: "Theo dõi số liệu người dùng trực tuyến, lượt nghe bài hát thời gian thực và bản đồ phân bố địa lý thính giả.",
  iconName: "BarChart3",
  category: "admin",
  requiresRoute: "/admin/analytics",
  version: 1,
  steps: [
    {
      id: "analytics-live-status",
      targetSelector: '[data-tour="analytics-live-status"]',
      title: "Chỉ Báo Realtime & Thời Gian Snapshot",
      description: "Hệ thống kết nối trực tiếp qua Socket.io. Huy hiệu 'TRỰC TIẾP' nhấp nháy cho biết dữ liệu đang được truyền tải theo thời gian thực.",
      badge: "Bước 1/4",
      placement: "bottom",
      padding: 6,
    },
    {
      id: "analytics-active-cards",
      targetSelector: '[data-tour="analytics-active-cards"]',
      title: "Bộ Tứ Chỉ Số Hoạt Động (Live KPIs)",
      description: "Xem nhanh số người dùng đã đăng nhập, khách vãng lai, số người đang nghe nhạc đồng thời và tổng số lượt nghe tích lũy trong giờ này.",
      badge: "Bước 2/4",
      placement: "bottom",
      padding: 8,
    },
    {
      id: "analytics-geo-section",
      targetSelector: '[data-tour="analytics-geo-section"]',
      title: "Bản Đồ Phân Bố Địa Lý Thính Giả",
      description: "Bản đồ nhiệt tương tác (Leaflet) hiển thị các tỉnh thành hoặc quốc gia có lượng người nghe nhạc đông đảo nhất vào thời điểm hiện tại.",
      badge: "Bước 3/4",
      placement: "top",
      padding: 8,
    },
    {
      id: "analytics-trending-tracks",
      targetSelector: '[data-tour="analytics-trending-tracks"]',
      title: "Bảng Xếp Hạng Bài Hát & Lượt Nghe 24h",
      description: "Theo dõi biểu đồ lượt phát theo từng khung giờ trong ngày và danh sách các ca khúc đang tạo nên cơn sốt trên hệ thống.",
      badge: "Bước 4/4",
      placement: "top",
      padding: 8,
    },
  ],
};
